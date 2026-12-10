import { DatabaseType, TransactionClient } from '@/database';
import { refreshTokens } from '@/database/schema';
import { and, desc, eq, gt, isNull, lt, not, or } from 'drizzle-orm';
import { RefreshToken } from '../types/authentication.types';

export interface IRefreshTokensRepository {
    create(
        userId: string,
        hashedToken: string,
        expiresAt: Date,
        ipAddress: string,
        city: string | null,
        region: string | null,
        country: string | null,
        os: string | null,
        deviceType: string | null,
        db?: TransactionClient,
        isPersistent?: boolean,
    ): Promise<string>;
    findById(id: string): Promise<RefreshToken | null>;
    findByTokenHash(hashedToken: string): Promise<RefreshToken | null>;
    findActiveByUserId(userId: string): Promise<RefreshToken[]>;
    revokeToken(id: string, db?: TransactionClient, expireImmediately?: boolean): Promise<boolean>;
    revokeAllTokensByUser(userId: string, exceptHashedToken?: string, db?: TransactionClient): Promise<void>;
    deleteExpiredOrOldRevoked(revokedBeforeDate: Date): Promise<number>;
    transaction<T>(fn: (db: TransactionClient) => Promise<T>): Promise<T>;
    findByTokenHashForUpdate(hashedToken: string, db: TransactionClient): Promise<RefreshToken | null>;
}

export class DrizzleRefreshsTokenRepository implements IRefreshTokensRepository {
    constructor(private readonly db: DatabaseType) {}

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
        db?: TransactionClient,
        isPersistent = true,
    ): Promise<string> {
        const executor = db || this.db;
        const [tokenRecord] = await executor
            .insert(refreshTokens)
            .values({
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
            })
            .returning();

        return tokenRecord.id;
    }

    async findById(id: string): Promise<RefreshToken | null> {
        const [tokenRecord] = await this.db.select().from(refreshTokens).where(eq(refreshTokens.id, id));

        return tokenRecord || null;
    }

    async findByTokenHash(hashedToken: string): Promise<RefreshToken | null> {
        const [tokenRecord] = await this.db.select().from(refreshTokens).where(eq(refreshTokens.hashedToken, hashedToken));

        return tokenRecord || null;
    }

    async findActiveByUserId(userId: string): Promise<RefreshToken[]> {
        return this.db
            .select()
            .from(refreshTokens)
            .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt), gt(refreshTokens.expiresAt, new Date())))
            .orderBy(desc(refreshTokens.createdAt));
    }

    async revokeToken(id: string, db?: TransactionClient, expireImmediately = false): Promise<boolean> {
        const executor = db || this.db;
        const now = new Date();
        const updatePayload: { revokedAt: Date; updatedAt: Date; expiresAt?: Date } = {
            revokedAt: now,
            updatedAt: now,
        };
        if (expireImmediately) {
            updatePayload.expiresAt = new Date(now.getTime() - 1);
        }

        const result = await executor
            .update(refreshTokens)
            .set(updatePayload)
            .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.revokedAt)))
            .returning({ id: refreshTokens.id });

        return result.length > 0;
    }

    async revokeAllTokensByUser(userId: string, exceptHashedToken?: string, db?: TransactionClient): Promise<void> {
        const executor = db || this.db;

        // Alvo: apenas tokens ATIVOS (revokedAt IS NULL) do usuário.
        // Antes filtrava isNotNull(revokedAt) — o inverso do pretendido — e por isso
        // "logout global" e a mitigação de reuso não revogavam nada de fato.
        const conditions = [eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)];

        if (exceptHashedToken) {
            conditions.push(not(eq(refreshTokens.hashedToken, exceptHashedToken)));
        }

        await executor
            .update(refreshTokens)
            .set({ revokedAt: new Date() })
            .where(and(...conditions));
    }

    async deleteExpiredOrOldRevoked(revokedBeforeDate: Date): Promise<number> {
        const deleted = await this.db
            .delete(refreshTokens)
            .where(or(lt(refreshTokens.expiresAt, new Date()), lt(refreshTokens.revokedAt, revokedBeforeDate)))
            .returning({ id: refreshTokens.id });

        return deleted.length;
    }

    async transaction<T>(fn: (db: TransactionClient) => Promise<T>): Promise<T> {
        return await this.db.transaction(fn);
    }

    async findByTokenHashForUpdate(hashedToken: string, db: TransactionClient): Promise<RefreshToken | null> {
        const [tokenRecord] = await db.select().from(refreshTokens).where(eq(refreshTokens.hashedToken, hashedToken)).for('update');

        return tokenRecord || null;
    }
}
