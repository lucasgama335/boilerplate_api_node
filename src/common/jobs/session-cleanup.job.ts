import { logger } from '@/common/utils/logger';
import { ILoginAttemptsRepository } from '@/modules/authentication/repositories/login-attempts.repository';
import { IRefreshTokensRepository } from '@/modules/authentication/repositories/refresh-tokens.repository';

export interface SessionCleanupDeps {
    refreshTokenRepository: IRefreshTokensRepository;
    loginAttemptsRepository: ILoginAttemptsRepository;
    revokedTokenRetentionDays?: number;
    loginAttemptsRetentionDays?: number;
}

const DEFAULT_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 horas
const DEFAULT_REVOKED_RETENTION_DAYS = 7;
const DEFAULT_LOGIN_ATTEMPTS_RETENTION_DAYS = 90;

export async function runSessionCleanup({
    refreshTokenRepository,
    loginAttemptsRepository,
    revokedTokenRetentionDays = DEFAULT_REVOKED_RETENTION_DAYS,
    loginAttemptsRetentionDays = DEFAULT_LOGIN_ATTEMPTS_RETENTION_DAYS,
}: SessionCleanupDeps): Promise<{ deletedRefreshTokens: number; deletedLoginAttempts: number }> {
    const revokedBefore = new Date();
    revokedBefore.setDate(revokedBefore.getDate() - revokedTokenRetentionDays);

    const attemptsBefore = new Date();
    attemptsBefore.setDate(attemptsBefore.getDate() - loginAttemptsRetentionDays);

    const [deletedRefreshTokens, deletedLoginAttempts] = await Promise.all([
        refreshTokenRepository.deleteExpiredOrOldRevoked(revokedBefore),
        loginAttemptsRepository.deleteOlderThan(attemptsBefore),
    ]);

    logger.info({ deletedRefreshTokens, deletedLoginAttempts }, '[SessionCleanup] Limpeza periódica concluída');

    return { deletedRefreshTokens, deletedLoginAttempts };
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
