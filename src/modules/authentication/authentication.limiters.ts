import { createRateLimiter } from '@/common/composition-root';
import { FailOpenRateLimiter, getAccountKey } from '@/common/http/middlewares/rate-limiter.middleware';

const WINDOW_MS = 15 * 60 * 1000;

export const authLimiters = {
    loginIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 10, prefix: 'rl:auth:ip:login:' }),
    loginEmail: createRateLimiter({ scope: 'email', windowMs: WINDOW_MS, max: 5, prefix: 'rl:auth:email:login:' }),
    refreshIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 30, prefix: 'rl:auth:ip:refresh:' }),
    forgotPasswordIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 5, prefix: 'rl:auth:ip:forgot-password:' }),
    forgotPasswordEmail: createRateLimiter({ scope: 'email', windowMs: WINDOW_MS * 4, max: 3, prefix: 'rl:auth:email:forgot-password:' }),
    resetPasswordIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 10, prefix: 'rl:auth:ip:reset-password:' }),
    changePasswordId: createRateLimiter({ scope: 'userId', windowMs: WINDOW_MS, max: 5, prefix: 'rl:users:user_id:change-password:' }),
    twoFactorSetupUser: createRateLimiter({ scope: 'userId', windowMs: WINDOW_MS, max: 10, prefix: 'rl:auth:user_id:2fa-setup:' }),
    twoFactorConfirmUser: createRateLimiter({ scope: 'userId', windowMs: WINDOW_MS, max: 10, prefix: 'rl:auth:user_id:2fa-confirm:' }),
    twoFactorSensitiveUser: createRateLimiter({ scope: 'userId', windowMs: WINDOW_MS, max: 5, prefix: 'rl:auth:user_id:2fa-sensitive:' }),
    twoFactorVerifyIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 15, prefix: 'rl:auth:ip:2fa-verify:' }),
} as const;

/**
 * Limpa o contador de tentativas de login da conta após um login efetuado com sucesso.
 * O limite por IP não é resetado para evitar bypass de força bruta contra múltiplas contas.
 */
export interface IAuthRateLimiter {
    resetLoginLimits(ip: string, email: string): Promise<void>;
}

export function createAuthRateLimiterAdapter(loginEmailLimiter: FailOpenRateLimiter): IAuthRateLimiter {
    return {
        async resetLoginLimits(_ip: string, email: string): Promise<void> {
            await loginEmailLimiter.resetKey(getAccountKey(email));
        },
    };
}

export const authRateLimiter: IAuthRateLimiter = createAuthRateLimiterAdapter(authLimiters.loginEmail);
