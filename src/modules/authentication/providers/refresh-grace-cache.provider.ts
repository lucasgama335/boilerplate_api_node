// src/modules/authentication/providers/refresh-grace-cache.provider.ts
import { logger } from '@/common/utils/logger';
import { env } from '@/env';
import crypto from 'node:crypto';
import { IRedisCache } from './authentication.provider';

export interface GraceRotationEntry {
    sessionId: string;
    accessToken: string;
    refreshToken: string;
    expiresAt: string;
    isPersistent: boolean;
}

export interface IRefreshGraceCacheProvider {
    get(previousTokenHash: string): Promise<GraceRotationEntry | null>;
    set(previousTokenHash: string, entry: GraceRotationEntry, ttlSeconds: number): Promise<void>;
    del(previousTokenHash: string): Promise<void>;
}

const ENCRYPTION_KEY = Buffer.from(crypto.hkdfSync('sha256', env.JWT_SECRET, 'auth-refresh-grace-salt', 'refresh-grace-cache-v1', 32));

function encryptEntry(entry: GraceRotationEntry): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
    const encrypted = Buffer.concat([cipher.update(JSON.stringify(entry), 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return `${iv.toString('base64')}.${authTag.toString('base64')}.${encrypted.toString('base64')}`;
}

function decryptEntry(raw: string): GraceRotationEntry | null {
    try {
        const [ivB64, tagB64, dataB64] = raw.split('.');
        if (!ivB64 || !tagB64 || !dataB64) return null;

        const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, Buffer.from(ivB64, 'base64'));
        decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
        const decrypted = Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]);

        return JSON.parse(decrypted.toString('utf8')) as GraceRotationEntry;
    } catch {
        return null;
    }
}

export class RefreshGraceCacheProvider implements IRefreshGraceCacheProvider {
    private buildKey(previousTokenHash: string): string {
        return `refresh-grace:${previousTokenHash}`;
    }

    constructor(private readonly cache: IRedisCache) {}

    async get(previousTokenHash: string): Promise<GraceRotationEntry | null> {
        try {
            const raw = await this.cache.get(this.buildKey(previousTokenHash));
            if (!raw) return null;
            return decryptEntry(raw);
        } catch (error) {
            logger.warn({ err: error }, '[RefreshGraceCache] Falha ao ler grace cache no Redis (fail-open)');
            return null;
        }
    }

    async set(previousTokenHash: string, entry: GraceRotationEntry, ttlSeconds: number): Promise<void> {
        try {
            await this.cache.set(this.buildKey(previousTokenHash), encryptEntry(entry), 'EX', ttlSeconds);
        } catch (error) {
            logger.warn({ err: error }, '[RefreshGraceCache] Falha ao gravar grace cache no Redis (fail-open)');
        }
    }

    async del(previousTokenHash: string): Promise<void> {
        try {
            await this.cache.del(this.buildKey(previousTokenHash));
        } catch (error) {
            logger.warn({ err: error }, '[RefreshGraceCache] Falha ao remover grace cache no Redis (fail-open)');
        }
    }
}
