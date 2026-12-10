import { DatabaseType, TransactionClient } from '@/database';
import { trustedDevices } from '@/database/schema';
import { and, desc, eq, gt, isNull, lt, not, or } from 'drizzle-orm';
import { TrustedDevice } from '../types/authentication.types';

export interface CreateTrustedDeviceInput {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    ipAddress: string;
    browser: string | null;
    os: string | null;
    deviceType: string | null;
}

export interface ITrustedDevicesRepository {
    create(data: CreateTrustedDeviceInput): Promise<TrustedDevice>;
    findValidByTokenHash(userId: string, tokenHash: string): Promise<TrustedDevice | null>;
    touchLastUsed(id: string): Promise<void>;
    findActiveByUserId(userId: string): Promise<TrustedDevice[]>;
    revokeById(userId: string, deviceId: string): Promise<TrustedDevice | null>;
    revokeAllByUser(userId: string, exceptTokenHash?: string, db?: TransactionClient): Promise<void>;
    deleteExpiredOrOldRevoked(revokedBeforeDate: Date): Promise<number>;
}

export class DrizzleTrustedDevicesRepository implements ITrustedDevicesRepository {
    constructor(private readonly db: DatabaseType) {}

    async create(data: CreateTrustedDeviceInput): Promise<TrustedDevice> {
        const [device] = await this.db
            .insert(trustedDevices)
            .values({
                userId: data.userId,
                tokenHash: data.tokenHash,
                expiresAt: data.expiresAt,
                revokedAt: null,
                lastUsedAt: new Date(),
                ipAddress: data.ipAddress,
                browser: data.browser,
                os: data.os,
                deviceType: data.deviceType,
            })
            .returning();

        return device;
    }

    async findValidByTokenHash(userId: string, tokenHash: string): Promise<TrustedDevice | null> {
        const [device] = await this.db
            .select()
            .from(trustedDevices)
            .where(and(eq(trustedDevices.userId, userId), eq(trustedDevices.tokenHash, tokenHash), isNull(trustedDevices.revokedAt), gt(trustedDevices.expiresAt, new Date())));

        return device || null;
    }

    async touchLastUsed(id: string): Promise<void> {
        await this.db.update(trustedDevices).set({ lastUsedAt: new Date() }).where(eq(trustedDevices.id, id));
    }

    async findActiveByUserId(userId: string): Promise<TrustedDevice[]> {
        return this.db
            .select()
            .from(trustedDevices)
            .where(and(eq(trustedDevices.userId, userId), isNull(trustedDevices.revokedAt), gt(trustedDevices.expiresAt, new Date())))
            .orderBy(desc(trustedDevices.createdAt));
    }

    async revokeById(userId: string, deviceId: string): Promise<TrustedDevice | null> {
        const [revoked] = await this.db
            .update(trustedDevices)
            .set({ revokedAt: new Date() })
            .where(and(eq(trustedDevices.id, deviceId), eq(trustedDevices.userId, userId), isNull(trustedDevices.revokedAt)))
            .returning();

        return revoked || null;
    }

    async revokeAllByUser(userId: string, exceptTokenHash?: string, db?: TransactionClient): Promise<void> {
        const executor = db || this.db;
        const conditions = [eq(trustedDevices.userId, userId), isNull(trustedDevices.revokedAt)];
        if (exceptTokenHash) {
            conditions.push(not(eq(trustedDevices.tokenHash, exceptTokenHash)));
        }

        await executor
            .update(trustedDevices)
            .set({ revokedAt: new Date() })
            .where(and(...conditions));
    }

    async deleteExpiredOrOldRevoked(revokedBeforeDate: Date): Promise<number> {
        const deleted = await this.db
            .delete(trustedDevices)
            .where(or(lt(trustedDevices.expiresAt, new Date()), lt(trustedDevices.revokedAt, revokedBeforeDate)))
            .returning({ id: trustedDevices.id });

        return deleted.length;
    }
}
