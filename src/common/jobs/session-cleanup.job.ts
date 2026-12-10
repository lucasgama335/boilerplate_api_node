import { logger } from '@/common/utils/logger';
import { ILoginAttemptsRepository } from '@/modules/authentication/repositories/login-attempts.repository';
import { IRefreshTokensRepository } from '@/modules/authentication/repositories/refresh-tokens.repository';
import { ITrustedDevicesRepository } from '@/modules/authentication/repositories/trusted-devices.repository';

export interface SessionCleanupDeps {
    refreshTokenRepository: IRefreshTokensRepository;
    loginAttemptsRepository: ILoginAttemptsRepository;
    trustedDevicesRepository?: ITrustedDevicesRepository;
    revokedTokenRetentionDays?: number;
    loginAttemptsRetentionDays?: number;
}

const DEFAULT_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 horas
const DEFAULT_REVOKED_RETENTION_DAYS = 7;
const DEFAULT_LOGIN_ATTEMPTS_RETENTION_DAYS = 90;

export async function runSessionCleanup({
    refreshTokenRepository,
    loginAttemptsRepository,
    trustedDevicesRepository,
    revokedTokenRetentionDays = DEFAULT_REVOKED_RETENTION_DAYS,
    loginAttemptsRetentionDays = DEFAULT_LOGIN_ATTEMPTS_RETENTION_DAYS,
}: SessionCleanupDeps): Promise<{ deletedRefreshTokens: number; deletedLoginAttempts: number; deletedTrustedDevices: number }> {
    const revokedBefore = new Date();
    revokedBefore.setDate(revokedBefore.getDate() - revokedTokenRetentionDays);

    const attemptsBefore = new Date();
    attemptsBefore.setDate(attemptsBefore.getDate() - loginAttemptsRetentionDays);

    const [deletedRefreshTokens, deletedLoginAttempts, deletedTrustedDevices] = await Promise.all([
        refreshTokenRepository.deleteExpiredOrOldRevoked(revokedBefore),
        loginAttemptsRepository.deleteOlderThan(attemptsBefore),
        trustedDevicesRepository ? trustedDevicesRepository.deleteExpiredOrOldRevoked(revokedBefore) : Promise.resolve(0),
    ]);

    logger.info({ deletedRefreshTokens, deletedLoginAttempts, deletedTrustedDevices }, '[SessionCleanup] Limpeza periódica concluída');

    return { deletedRefreshTokens, deletedLoginAttempts, deletedTrustedDevices };
}

export function startSessionCleanupJob(deps: SessionCleanupDeps, intervalMs = DEFAULT_INTERVAL_MS): NodeJS.Timeout {
    const execute = async () => {
        try {
            await runSessionCleanup(deps);
        } catch (error) {
            logger.error({ err: error }, '[SessionCleanup] Falha ao executar rotina de limpeza periódica');
        }
    };

    const timer = setInterval(() => {
        void execute();
    }, intervalMs);

    // Não impede o encerramento gracioso do processo Node.js
    timer.unref();

    return timer;
}
