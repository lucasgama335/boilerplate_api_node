import { AppError } from '@/common/exceptions/AppError';
import { logger } from '@/common/utils/logger';
import { Request, RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { RedisStore, SendCommandFn } from 'rate-limit-redis';
import { withFailOpen } from './with-fail-open';

export interface IRedisCaller {
    call(command: string, ...args: string[]): Promise<unknown>;
}

export type RateLimiterScope = 'ip' | 'email' | 'userId';

export interface RateLimiterPolicy {
    scope: RateLimiterScope;
    windowMs: number;
    max: number;
    prefix: string;
    name?: string;
}

export interface FailOpenRateLimiter {
    middleware: RequestHandler;
    resetKey(key: string): Promise<void>;
}

export const getAccountKey = (email: string) => email.trim().toLowerCase();

const rateLimitHandlerIP = () => {
    throw new AppError('Muitas tentativas excedidas a partir deste IP. Tente novamente mais tarde.', 429);
};

const rateLimitHandlerAccount = () => {
    throw new AppError('Muitas tentativas excedidas desta conta. Tente novamente mais tarde.', 429);
};

const emailKeyGenerator = (req: Request) => {
    const email = typeof req.body?.email === 'string' ? req.body.email : 'unknown';
    return getAccountKey(email);
};

const userIdKeyGenerator = (req: Request) => req.user?.id ?? 'unknown';

const SCOPE_CONFIG: Record<RateLimiterScope, { handler: () => void; keyGenerator?: (req: Request) => string }> = {
    ip: { handler: rateLimitHandlerIP },
    email: { handler: rateLimitHandlerAccount, keyGenerator: emailKeyGenerator },
    userId: { handler: rateLimitHandlerAccount, keyGenerator: userIdKeyGenerator },
};

function createRedisSendCommand(client: IRedisCaller): SendCommandFn {
    return (async (...args: string[]) => {
        const [command, ...rest] = args;
        try {
            return await client.call(command!, ...rest);
        } catch (error: unknown) {
            if (command?.toUpperCase() === 'SCRIPT') {
                return 'dummy-sha-to-bypass-init-error';
            }
            throw error;
        }
    }) as SendCommandFn;
}

/**
 * Cria um factory de rate limiters (Redis + fallback em memória com fail-open)
 * desacoplado da instância concreta do Redis, facilitando testes e manutenção.
 */
export function createRateLimiterFactory(client: IRedisCaller) {
    const sendCommand = createRedisSendCommand(client);

    return function createRateLimiter(policy: RateLimiterPolicy): FailOpenRateLimiter {
        const scopeConfig = SCOPE_CONFIG[policy.scope];
        const limiterName = policy.name ?? policy.prefix.replace(/^rl:/, '').replace(/:$/, '').replaceAll(':', '-');

        const baseOptions = {
            windowMs: policy.windowMs,
            max: policy.max,
            standardHeaders: true,
            legacyHeaders: false,
            keyGenerator: scopeConfig.keyGenerator,
            handler: scopeConfig.handler,
        };

        const redisLimiter = rateLimit({
            ...baseOptions,
            store: new RedisStore({
                sendCommand,
                prefix: policy.prefix,
            }),
        });

        const memoryLimiter = rateLimit(baseOptions);

        return {
            middleware: withFailOpen(redisLimiter, memoryLimiter, limiterName),
            async resetKey(key: string): Promise<void> {
                try {
                    await redisLimiter.resetKey(key);
                } catch (error) {
                    logger.warn({ err: error, limiter: limiterName }, '[RateLimiter] Erro ao resetar chave no Redis (silenciado)');
                }

                try {
                    await memoryLimiter.resetKey(key);
                } catch (error) {
                    logger.warn({ err: error, limiter: limiterName }, '[RateLimiter] Erro ao resetar chave no Fallback (silenciado)');
                }
            },
        };
    };
}
