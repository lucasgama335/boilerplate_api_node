import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ITwoFactorRedisClient, TwoFactorStateProvider } from '../providers/two-factor-state.provider';

vi.mock('@/common/utils/logger', () => ({
    logger: {
        error: vi.fn(),
        warn: vi.fn(),
    },
}));

class FakeTwoFactorRedis implements ITwoFactorRedisClient {
    public store = new Map<string, string>();
    public ttls = new Map<string, number>();
    public failAll = false;

    async get(key: string): Promise<string | null> {
        if (this.failAll) throw new Error('Redis down');
        return this.store.get(key) ?? null;
    }

    async set(key: string, value: string, _mode: 'EX', seconds: number, nx?: 'NX'): Promise<'OK' | null> {
        if (this.failAll) throw new Error('Redis down');
        if (nx === 'NX' && this.store.has(key)) {
            return null;
        }
        this.store.set(key, value);
        this.ttls.set(key, seconds);
        return 'OK';
    }

    async del(key: string): Promise<number> {
        if (this.failAll) throw new Error('Redis down');
        const had = this.store.delete(key);
        this.ttls.delete(key);
        return had ? 1 : 0;
    }

    async incr(key: string): Promise<number> {
        if (this.failAll) throw new Error('Redis down');
        const next = Number(this.store.get(key) ?? '0') + 1;
        this.store.set(key, String(next));
        return next;
    }

    async expire(key: string, seconds: number): Promise<number> {
        if (this.failAll) throw new Error('Redis down');
        if (!this.store.has(key)) return 0;
        this.ttls.set(key, seconds);
        return 1;
    }
}

describe('[UNIT TEST]: TwoFactorStateProvider', () => {
    let redis: FakeTwoFactorRedis;
    let provider: TwoFactorStateProvider;

    beforeEach(() => {
        redis = new FakeTwoFactorRedis();
        provider = new TwoFactorStateProvider(redis);
    });

    it('deve incrementar tentativas atomicamente, definir TTL na 1ª tentativa e consumir o challenge apenas uma vez', async () => {
        await provider.saveLoginChallenge('hash-1', { userId: 'u-1', rememberMe: true, createdAt: 1000 }, 300);

        expect(await provider.incrementChallengeAttempts('hash-1', 300)).toBe(1);
        expect(redis.ttls.get('2fa-challenge-attempts:hash-1')).toBe(300);
        expect(await provider.incrementChallengeAttempts('hash-1', 300)).toBe(2);

        expect(await provider.consumeLoginChallenge('hash-1')).toBe(true);
        expect(await provider.consumeLoginChallenge('hash-1')).toBe(false);
        expect(await provider.getLoginChallenge('hash-1')).toBeNull();
    });

    it('tryMarkTotpCounterUsed: deve aceitar apenas a 1ª marcação (SET NX) e rejeitar replays subsequentes', async () => {
        expect(await provider.tryMarkTotpCounterUsed('u-1', 55000)).toBe(true);
        expect(await provider.tryMarkTotpCounterUsed('u-1', 55000)).toBe(false);
        expect(await provider.tryMarkTotpCounterUsed('u-1', 55001)).toBe(true);
    });

    it('FAIL-CLOSED (503): deve lançar AppError 503 quando o Redis falhar em operações de setup ou challenge', async () => {
        redis.failAll = true;

        await expect(provider.savePendingSetup('u-1', 'enc', 600)).rejects.toMatchObject({ statusCode: 503 });
        await expect(provider.getPendingSetup('u-1')).rejects.toMatchObject({ statusCode: 503 });
        await expect(provider.saveLoginChallenge('h-1', { userId: 'u-1', rememberMe: true, createdAt: 1 }, 300)).rejects.toMatchObject({ statusCode: 503 });
        await expect(provider.getLoginChallenge('h-1')).rejects.toMatchObject({ statusCode: 503 });
        await expect(provider.incrementChallengeAttempts('h-1', 300)).rejects.toMatchObject({ statusCode: 503 });
        await expect(provider.consumeLoginChallenge('h-1')).rejects.toMatchObject({ statusCode: 503 });
    });

    it('FAIL-OPEN: deve permitir seguir em tryMarkTotpCounterUsed caso o Redis esteja indisponível', async () => {
        redis.failAll = true;

        await expect(provider.tryMarkTotpCounterUsed('u-1', 55000)).resolves.toBe(true);
    });
});
