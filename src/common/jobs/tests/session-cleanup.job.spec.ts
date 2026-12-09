import { InMemoryLoginAttemptsRepository } from '@/modules/authentication/tests/repositories/in-memory-login-attempts.repository';
import { InMemoryRefreshTokensRepository } from '@/modules/authentication/tests/repositories/in-memory-refresh-tokens.repository';
import { describe, expect, it, vi } from 'vitest';
import { runSessionCleanup } from '../session-cleanup.job';

vi.mock('@/common/utils/logger', () => ({
    logger: { info: vi.fn(), error: vi.fn() },
}));

describe('[UNIT TEST]: Session Cleanup Job', () => {
    it('deve remover refresh tokens expirados/revogados antigos e login_attempts antigos mantendo os válidos', async () => {
        const refreshTokenRepository = new InMemoryRefreshTokensRepository();
        const loginAttemptsRepository = new InMemoryLoginAttemptsRepository();

        const now = new Date();
        const expiredDate = new Date(now.getTime() - 60_000);
        const futureDate = new Date(now.getTime() + 60_000 * 60);
        const oldDate = new Date(now.getTime() - 100 * 24 * 60 * 60 * 1000);

        await refreshTokenRepository.create('user-1', 'expired-hash', expiredDate, '1.1.1.1', null, null, null, null, null);
        await refreshTokenRepository.create('user-1', 'valid-hash', futureDate, '1.1.1.1', null, null, null, null, null);
        await refreshTokenRepository.create('user-1', 'old-revoked-hash', futureDate, '1.1.1.1', null, null, null, null, null);
        refreshTokenRepository.items[2].revokedAt = oldDate;

        await loginAttemptsRepository.generateAttempt('fail', '1.1.1.1', null, null, null, null, null, 'a@b.com', 'user-1');
        loginAttemptsRepository.items[0].createdAt = oldDate;
        await loginAttemptsRepository.generateAttempt('success', '1.1.1.1', null, null, null, null, null, 'a@b.com', 'user-1');

        const result = await runSessionCleanup({
            refreshTokenRepository,
            loginAttemptsRepository,
            revokedTokenRetentionDays: 7,
            loginAttemptsRetentionDays: 90,
        });

        expect(result).toEqual({ deletedRefreshTokens: 2, deletedLoginAttempts: 1 });
        expect(refreshTokenRepository.items).toHaveLength(1);
        expect(refreshTokenRepository.items[0].hashedToken).toBe('valid-hash');
        expect(loginAttemptsRepository.items).toHaveLength(1);
    });
});
