import { createAuthRateLimiterAdapter } from '@/modules/authentication/authentication.limiters';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRateLimiterFactory, IRedisCaller } from '../rate-limiter.middleware';

// O logger real (pino) não precisa rodar nos testes; intercepta pra não poluir o output
vi.mock('@/common/utils/logger', () => ({
    logger: { warn: vi.fn(), error: vi.fn() },
}));

describe('[UNIT TEST]: RateLimiterFactory & AuthRateLimiterAdapter', () => {
    let shouldFail = false;
    let fakeRedis: IRedisCaller;

    beforeEach(() => {
        shouldFail = false;
        vi.clearAllMocks();
        fakeRedis = {
            call: vi.fn(async () => {
                if (shouldFail) {
                    throw new Error('Redis indisponível (simulado)');
                }
                return 'OK';
            }),
        };
    });

    it('deve resolver resetLoginLimits sem lançar erro quando o Redis está saudável', async () => {
        const createRateLimiter = createRateLimiterFactory(fakeRedis);
        const loginEmailLimiter = createRateLimiter({ scope: 'email', windowMs: 60_000, max: 5, prefix: 'rl:auth:email:login:' });
        const authRateLimiter = createAuthRateLimiterAdapter(loginEmailLimiter);

        await expect(authRateLimiter.resetLoginLimits('203.0.113.10', 'user@example.com')).resolves.toBeUndefined();
    });

    it('deve resolver sem lançar erro mesmo quando o Redis está indisponível (fail-open no reset)', async () => {
        shouldFail = true;
        const createRateLimiter = createRateLimiterFactory(fakeRedis);
        const loginEmailLimiter = createRateLimiter({ scope: 'email', windowMs: 60_000, max: 5, prefix: 'rl:auth:email:login:' });
        const authRateLimiter = createAuthRateLimiterAdapter(loginEmailLimiter);

        await expect(authRateLimiter.resetLoginLimits('203.0.113.10', 'user@example.com')).resolves.toBeUndefined();
    });

    it('deve normalizar o e-mail (trim + lowercase) antes de tentar resetar', async () => {
        const createRateLimiter = createRateLimiterFactory(fakeRedis);
        const loginEmailLimiter = createRateLimiter({ scope: 'email', windowMs: 60_000, max: 5, prefix: 'rl:auth:email:login:' });
        const spyResetKey = vi.spyOn(loginEmailLimiter, 'resetKey');
        const authRateLimiter = createAuthRateLimiterAdapter(loginEmailLimiter);

        await authRateLimiter.resetLoginLimits('203.0.113.10', '  USER@Example.COM  ');

        expect(spyResetKey).toHaveBeenCalledWith('user@example.com');
    });

    it('deve continuar resolvendo mesmo se o e-mail vier vazio (não deve travar o fluxo de login)', async () => {
        const createRateLimiter = createRateLimiterFactory(fakeRedis);
        const loginEmailLimiter = createRateLimiter({ scope: 'email', windowMs: 60_000, max: 5, prefix: 'rl:auth:email:login:' });
        const authRateLimiter = createAuthRateLimiterAdapter(loginEmailLimiter);

        await expect(authRateLimiter.resetLoginLimits('203.0.113.10', '')).resolves.toBeUndefined();
    });
});
