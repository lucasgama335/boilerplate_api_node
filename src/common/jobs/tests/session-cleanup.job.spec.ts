import { InMemoryLoginAttemptsRepository } from '@/modules/authentication/tests/repositories/in-memory-login-attempts.repository';
import { InMemoryRefreshTokensRepository } from '@/modules/authentication/tests/repositories/in-memory-refresh-tokens.repository';
import { InMemoryTrustedDevicesRepository } from '@/modules/authentication/tests/repositories/in-memory-trusted-devices.repository';
import { describe, expect, it, vi } from 'vitest';
import { runSessionCleanup } from '../session-cleanup.job';

vi.mock('@/common/utils/logger', () => ({
    logger: { info: vi.fn(), error: vi.fn() },
}));

describe('[UNIT TEST]: Session Cleanup Job', () => {
    it('deve remover refresh tokens, login_attempts e trusted_devices expirados/revogados antigos mantendo os válidos', async () => {
        const refreshTokenRepository = new InMemoryRefreshTokensRepository();
        const loginAttemptsRepository = new InMemoryLoginAttemptsRepository();
        const trustedDevicesRepository = new InMemoryTrustedDevicesRepository();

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

        await trustedDevicesRepository.create({
            userId: 'user-1',
            tokenHash: 'expired-device',
            expiresAt: expiredDate,
            ipAddress: '1.1.1.1',
            browser: 'Chrome',
            os: 'Windows',
            deviceType: 'desktop',
        });
        await trustedDevicesRepository.create({
            userId: 'user-1',
            tokenHash: 'valid-device',
            expiresAt: futureDate,
            ipAddress: '1.1.1.1',
            browser: 'Chrome',
            os: 'Windows',
            deviceType: 'desktop',
        });

        const result = await runSessionCleanup({
            refreshTokenRepository,
            loginAttemptsRepository,
            trustedDevicesRepository,
            revokedTokenRetentionDays: 7,
            loginAttemptsRetentionDays: 90,
        });

        expect(result).toEqual({ deletedRefreshTokens: 2, deletedLoginAttempts: 1, deletedTrustedDevices: 1 });
        expect(refreshTokenRepository.items).toHaveLength(1);
        expect(refreshTokenRepository.items[0].hashedToken).toBe('valid-hash');
        expect(loginAttemptsRepository.items).toHaveLength(1);
        expect(trustedDevicesRepository.items).toHaveLength(1);
        expect(trustedDevicesRepository.items[0].tokenHash).toBe('valid-device');
    });
});
