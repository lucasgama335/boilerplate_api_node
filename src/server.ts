import { app } from '@/common/app';
import { redisClient } from '@/common/infra/redis-client.provider';
import { startSessionCleanupJob } from '@/common/jobs/session-cleanup.job';
import { logger } from '@/common/utils/logger';
import { closeDatabaseConnection, testDatabaseConnection } from '@/database';
import { loginAttemptRepository, refreshTokenRepository, trustedDevicesRepository } from '@/database/repositories';
import { env } from '@/env';
import { mailTransporter } from './common/infra/providers/mail.provider';

const SHUTDOWN_TIMEOUT_MS = 10_000;

function flushLogger(): Promise<void> {
    return new Promise((resolve) => {
        const timer = setTimeout(resolve, 500);
        timer.unref();
        logger.flush(() => {
            clearTimeout(timer);
            resolve();
        });
    });
}

async function bootstrap() {
    try {
        await testDatabaseConnection();
        logger.info('Conexão com PostgreSQL estabelecida com sucesso.');
        console.log('📦 PostgreSQL connection successful.');
    } catch (error) {
        logger.fatal({ err: error }, 'Falha ao conectar no PostgreSQL. Encerrando servidor.');
        console.error('❌ Falha ao conectar no PostgreSQL. Encerrando servidor.');
        await flushLogger();
        process.exit(1);
    }

    try {
        await redisClient.connect();
        logger.info('Conexão com Redis estabelecida com sucesso.');
        console.log('📦 Redis connection successful.');
    } catch (error) {
        // Fail-open: a API pode subir mesmo com o Redis temporariamente indisponível
        logger.warn({ err: error }, 'Falha ao conectar no Redis na inicialização (seguindo em modo fail-open).');
        console.error('🔄 Falha ao conectar no Redis na inicialização (seguindo em modo fail-open).');
    }

    try {
        mailTransporter();
        logger.info('Conexão com servidor SMTP estabelecida com sucesso.');
        console.log('📦 SMTP connection successful.');
    } catch (error) {
        logger.error({ err: error }, 'Falha ao conectar no servidor SMTP.');
        console.error('❌ Falha ao conectar no servidor SMTP.');
    }

    const cleanupTimer = startSessionCleanupJob({
        refreshTokenRepository,
        loginAttemptsRepository: loginAttemptRepository,
        trustedDevicesRepository,
    });

    const server = app.listen(env.SERVER_PORT, () => {
        logger.info(`Servidor rodando na porta ${env.SERVER_PORT} (${env.NODE_ENV})`);
        console.log(`🚀 Servidor rodando na porta ${env.SERVER_PORT}`);
    });

    let isShuttingDown = false;

    const gracefulShutdown = (signal: string) => {
        if (isShuttingDown) return;
        isShuttingDown = true;

        logger.info({ signal }, 'Sinal de encerramento recebido. Fechando servidor...');
        console.error('❌ Sinal de encerramento recebido. Fechando servidor...');
        clearInterval(cleanupTimer);

        const forceExitTimer = setTimeout(async () => {
            logger.error('Tempo limite de encerramento atingido. Forçando saída.');
            console.error('⚠️ Tempo limite de encerramento atingido. Forçando saída.');
            await flushLogger();
            process.exit(1);
        }, SHUTDOWN_TIMEOUT_MS);
        forceExitTimer.unref();

        server.closeIdleConnections?.();

        server.close(async () => {
            try {
                await redisClient.quit();
            } catch {
                redisClient.disconnect();
            }

            try {
                await closeDatabaseConnection();
            } catch (error) {
                logger.error({ err: error }, 'Erro ao encerrar pool do PostgreSQL.');
            }

            clearTimeout(forceExitTimer);
            logger.info('Servidor encerrado com segurança.');
            console.error('📦 Servidor encerrado com segurança.');
            await flushLogger();
            process.exit(0);
        });
    };

    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
}

void bootstrap();
