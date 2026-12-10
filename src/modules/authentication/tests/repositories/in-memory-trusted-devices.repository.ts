import { randomUUID } from 'node:crypto';
import { CreateTrustedDeviceInput, ITrustedDevicesRepository } from '../../repositories/trusted-devices.repository';
import { TrustedDevice } from '../../types/authentication.types';

export class InMemoryTrustedDevicesRepository implements ITrustedDevicesRepository {
    public items: TrustedDevice[] = [];

    async create(data: CreateTrustedDeviceInput): Promise<TrustedDevice> {
        const now = new Date();
        const device: TrustedDevice = {
            id: randomUUID(),
            userId: data.userId,
            tokenHash: data.tokenHash,
            expiresAt: data.expiresAt,
            revokedAt: null,
            lastUsedAt: now,
            ipAddress: data.ipAddress,
            browser: data.browser,
            os: data.os,
            deviceType: data.deviceType,
            createdAt: now,
        };
        this.items.push(device);
        return device;
    }

    async findValidByTokenHash(userId: string, tokenHash: string): Promise<TrustedDevice | null> {
        const now = new Date();
        return this.items.find((item) => item.userId === userId && item.tokenHash === tokenHash && item.revokedAt === null && item.expiresAt > now) || null;
    }

    async touchLastUsed(id: string): Promise<void> {
        const item = this.items.find((d) => d.id === id);
        if (item) item.lastUsedAt = new Date();
    }

    async findActiveByUserId(userId: string): Promise<TrustedDevice[]> {
        const now = new Date();
        return this.items.filter((item) => item.userId === userId && item.revokedAt === null && item.expiresAt > now).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }

    async revokeById(userId: string, deviceId: string): Promise<TrustedDevice | null> {
        const item = this.items.find((d) => d.id === deviceId && d.userId === userId && d.revokedAt === null);
        if (!item) return null;
        item.revokedAt = new Date();
        return item;
    }

    async revokeAllByUser(userId: string, exceptTokenHash?: string): Promise<void> {
        const now = new Date();
        for (const item of this.items) {
            if (item.userId === userId && item.revokedAt === null && item.tokenHash !== exceptTokenHash) {
                item.revokedAt = now;
            }
        }
    }

    async deleteExpiredOrOldRevoked(revokedBeforeDate: Date): Promise<number> {
        const now = new Date();
        const before = this.items.length;
        this.items = this.items.filter((item) => {
            const isExpired = item.expiresAt < now;
            const isOldRevoked = item.revokedAt !== null && item.revokedAt < revokedBeforeDate;
            return !isExpired && !isOldRevoked;
        });
        return before - this.items.length;
    }
}
