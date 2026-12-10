import { TransactionClient } from '@/database';
import { IRefreshTokensRepository } from '../../repositories/refresh-tokens.repository';
import { RefreshToken } from '../../types/authentication.types';

export class InMemoryRefreshTokensRepository implements IRefreshTokensRepository {
    // ---------------------------------------------------------
    // Estrutura auxiliar pública para popular os dados nos testes
    // ---------------------------------------------------------
    public items: RefreshToken[] = [];
    private txQueue: Promise<unknown> = Promise.resolve();

    // ---------------------------------------------------------
    // Implementação da Interface
    // ---------------------------------------------------------

    async create(
        userId: string,
        hashedToken: string,
        expiresAt: Date,
        ipAddress: string,
        city: string | null,
        region: string | null,
        country: string | null,
        os: string | null,
        deviceType: string | null,
        _db?: TransactionClient,
        isPersistent = true,
    ): Promise<string> {
        const newToken: RefreshToken = {
            id: `rt-${Math.random().toString(36).substring(2, 9)}`,
            userId,
            hashedToken,
            expiresAt,
            isPersistent,
            revokedAt: null,
            ipAddress,
            city,
            region,
            country,
            os,
            deviceType,
            browser: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        this.items.push(newToken);
        return newToken.id;
    }

    async findById(id: string): Promise<RefreshToken | null> {
        return this.items.find((token) => token.id === id) || null;
    }

    async findByTokenHash(hashedToken: string): Promise<RefreshToken | null> {
        return this.items.find((token) => token.hashedToken === hashedToken) || null;
    }

    async findActiveByUserId(userId: string): Promise<RefreshToken[]> {
        const now = new Date();
        return this.items
            .filter((token) => token.userId === userId && token.revokedAt === null && token.expiresAt > now)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }

    async revokeToken(id: string, _db?: TransactionClient, expireImmediately = false): Promise<boolean> {
        const tokenIndex = this.items.findIndex((token) => token.id === id && token.revokedAt === null);

        if (tokenIndex === -1) {
            return false;
        }

        const now = new Date();
        this.items[tokenIndex].revokedAt = now;
        this.items[tokenIndex].updatedAt = now;
        if (expireImmediately) {
            this.items[tokenIndex].expiresAt = new Date(now.getTime() - 1);
        }
        return true;
    }

    async revokeAllTokensByUser(userId: string, exceptHashedToken?: string, _db?: TransactionClient): Promise<void> {
        const now = new Date();

        for (let i = 0; i < this.items.length; i++) {
            const token = this.items[i];

            // Aplica exatamente a mesma regra: Pertence ao usuário e ainda não foi revogado (revokedAt IS NULL)
            if (token.userId === userId && token.revokedAt === null) {
                // Se o token for a exceção, pula a iteração
                if (exceptHashedToken && token.hashedToken === exceptHashedToken) {
                    continue;
                }

                this.items[i].revokedAt = now;
                this.items[i].updatedAt = now;
            }
        }
    }

    async deleteExpiredOrOldRevoked(revokedBeforeDate: Date): Promise<number> {
        const now = new Date();
        const beforeCount = this.items.length;
        this.items = this.items.filter((token) => {
            const isExpired = token.expiresAt < now;
            const isOldRevoked = token.revokedAt !== null && token.revokedAt < revokedBeforeDate;
            return !isExpired && !isOldRevoked;
        });
        return beforeCount - this.items.length;
    }

    async findByTokenHashForUpdate(hashedToken: string, _db: TransactionClient): Promise<RefreshToken | null> {
        return this.findByTokenHash(hashedToken);
    }

    async transaction<T>(fn: (db: TransactionClient) => Promise<T>): Promise<T> {
        // Serializa transações em memória para espelhar o lock FOR UPDATE do PostgreSQL nos testes de concorrência
        const run = this.txQueue.then(() => fn({} as TransactionClient));
        this.txQueue = run.catch(() => undefined);
        return run;
    }
}
