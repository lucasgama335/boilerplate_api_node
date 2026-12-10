import { IRefreshTokensRepository } from '@/modules/authentication/repositories/refresh-tokens.repository';
import { IUsersRepository } from '@/modules/users/repositories/users.repository';

export interface IRedisCache {
    get(key: string): Promise<string | null>;
    set(key: string, value: string, mode: 'EX', seconds: number): Promise<'OK' | null>;
    del(key: string): Promise<number>;
}

export interface IUserSessionsRevocationProvider {
    getRevokedAt(userId: string): Promise<Date | null>;
    revokeAllTokens(userId: string): Promise<void>;
    revokeSession(sessionId: string): Promise<void>;
    isSessionRevoked(sessionId: string): Promise<boolean>;
}

export class UserSessionsRevocationProvider implements IUserSessionsRevocationProvider {
    constructor(
        private readonly userRepository: IUsersRepository,
        private readonly cache: IRedisCache,
        private readonly refreshTokenRepository?: IRefreshTokensRepository,
    ) {}

    async getRevokedAt(userId: string): Promise<Date | null> {
        const cacheKey = `tokens-revoked-at:${userId}`;
        try {
            const cached = await this.cache.get(cacheKey);
            if (cached !== null) {
                return cached === 'null' ? null : new Date(Number(cached));
            }
        } catch {
            // Redis fora do ar: segue direto pro banco, não bloqueia nem ignora a checagem
        }

        const value = await this.userRepository.getTokensRevokedAt(userId);
        try {
            await this.cache.set(cacheKey, value ? value.getTime().toString() : 'null', 'EX', 300); // cache 5min
        } catch {
            // cache indisponível não deveria travar o fluxo
        }

        return value;
    }

    async revokeAllTokens(userId: string): Promise<void> {
        const now = new Date();
        await this.userRepository.setTokensRevokedAt(userId, now);

        try {
            await this.cache.del(`tokens-revoked-at:${userId}`); // invalida cache pra refletir imediatamente
        } catch {
            // se o del falhar, o pior caso é o cache antigo durar até 5min a mais - aceitável
        }
    }

    async revokeSession(sessionId: string): Promise<void> {
        try {
            // Marca a sessão específica como revogada por 1h (cobre todo o tempo de vida de qualquer accessToken emitido para ela)
            await this.cache.set(`session-revoked:${sessionId}`, '1', 'EX', 3600);
        } catch {
            // Se o Redis estiver indisponível, o fallback no banco em isSessionRevoked cobrirá
        }
    }

    async isSessionRevoked(sessionId: string): Promise<boolean> {
        const cacheKey = `session-revoked:${sessionId}`;
        try {
            const cached = await this.cache.get(cacheKey);
            if (cached !== null) {
                return cached === '1';
            }
        } catch {
            // Redis fora do ar: segue pro fallback no banco
        }

        if (!this.refreshTokenRepository) {
            return false;
        }

        const session = await this.refreshTokenRepository.findById(sessionId);
        // Sessão explicitamente encerrada tem expiresAt vencido (enquanto rotação mantém expiresAt no futuro para o grace period)
        const revoked = !session || (session.revokedAt !== null && new Date() > new Date(session.expiresAt));

        try {
            await this.cache.set(cacheKey, revoked ? '1' : '0', 'EX', 300);
        } catch {
            // falha de cache não bloqueia autenticação
        }

        return revoked;
    }
}
