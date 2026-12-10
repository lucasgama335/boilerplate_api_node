import { env } from '@/env';
import pino from 'pino';

const isProduction = env.NODE_ENV === 'production';

export const logger = pino({
    level: env.LOG_LEVEL,

    // Camada extra de segurança: mesmo que algum código novo esqueça de sanitizar
    // o payload manualmente, isso impede que header de auth/cookie ou body.password
    // vazem pro log.
    redact: {
        paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            'res.headers["set-cookie"]',
            'body.password',
            'body.passwordConfirmation',
            'body.oldPassword',
            'body.newPassword',
            'body.resetPasswordToken',
            'body.token',
            'body.email',
            'body.firstName',
            'body.lastName',
            'body.cpf',
            'body.phone',
            'body.code',
            'body.recoveryCode',
            'body.challengeToken',
        ],
        censor: '[REDACTED]',
    },

    transport: {
        targets: [
            // Em produção: NDJSON puro no stdout, pra Datadog/CloudWatch conseguirem parsear.
            // Em dev: pino-pretty, legível no terminal.
            isProduction ? { target: 'pino/file', options: { destination: 1 }, level: 'info' } : { target: 'pino-pretty', options: { colorize: true }, level: 'info' },

            // Salva em Arquivo com Rotação (Log Rotation) e retenção máxima de 30 arquivos (LGPD)
            {
                target: 'pino-roll',
                options: {
                    file: './logs/error',
                    dateFormat: 'yyyy-MM-dd',
                    extension: '.log',
                    frequency: 'daily',
                    size: '10m',
                    mkdir: true,
                    limit: {
                        count: 30,
                        removeOtherLogFiles: true,
                    },
                },
                level: 'error',
            },
        ],
    },
});
