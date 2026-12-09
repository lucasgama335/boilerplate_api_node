import { createRateLimiter } from '@/common/composition-root';

const WINDOW_MS = 15 * 60 * 1000;

export const usersLimiters = {
    registerIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS * 4, max: 5, prefix: 'rl:auth:ip:register:' }),
    confirmEmailIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 10, prefix: 'rl:users:ip:confirm-email:' }),
    resendConfirmationEmailIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 5, prefix: 'rl:users:ip:resend-confirm-email:' }),
    resendConfirmationEmailAccount: createRateLimiter({
        scope: 'email',
        windowMs: WINDOW_MS * 4,
        max: 3,
        prefix: 'rl:users:email:resend-confirmation-email:',
    }),
} as const;
