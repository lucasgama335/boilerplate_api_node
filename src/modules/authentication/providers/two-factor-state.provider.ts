import { AppError } from '@/common/exceptions/AppError';
import { logger } from '@/common/utils/logger';
import { IRedisCache } from './authentication.provider';

export interface TwoFactorChallengeState {
    userId: string;
    rememberMe: boolean;
    createdAt: number;
    passwordFingerprint?: string;
}

export interface ITwoFactorRedisClient extends IRedisCache {
    set(key: string, value: string, mode: 'EX', seconds: number): Promise<'OK' | null>;
    set(key: string, value: string, mode: 'EX', seconds: number, nx: 'NX'): Promise<'OK' | null>;
    incr(key: string): Promise<number>;
    expire(key: string, seconds: number): Promise<number>;
}

export interface ITwoFactorStateProvider {
    savePendingSetup(userId: string, encryptedSecret: string, ttlSeconds: number): Promise<void>;
    getPendingSetup(userId: string): Promise<string | null>;
    deletePendingSetup(userId: string): Promise<void>;

    saveLoginChallenge(challengeTokenHash: string, state: TwoFactorChallengeState, ttlSeconds: number): Promise<void>;
    getLoginChallenge(challengeTokenHash: string): Promise<TwoFactorChallengeState | null>;
    incrementChallengeAttempts(challengeTokenHash: string, ttlSeconds: number): Promise<number>;
    consumeLoginChallenge(challengeTokenHash: string): Promise<boolean>;
    deleteLoginChallenge(challengeTokenHash: string): Promise<void>;

    /**
     * Marca atomicamente o time-step TOTP como utilizado (SET ... NX).
     * Retorna true se foi o primeiro uso, ou false se o código já foi consumido.
     */
    tryMarkTotpCounterUsed(userId: string, counter: number): Promise<boolean>;
}

const ANTI_REPLAY_TTL_SECONDS = 120;

export class TwoFactorStateProvider implements ITwoFactorStateProvider {
    constructor(private readonly cache: ITwoFactorRedisClient) {}

    private setupKey(userId: string): string {
        return `2fa-setup:${userId}`;
    }

    private challengeKey(challengeTokenHash: string): string {
        return `2fa-challenge:${challengeTokenHash}`;
    }

    private challengeAttemptsKey(challengeTokenHash: string): string {
        return `2fa-challenge-attempts:${challengeTokenHash}`;
    }

    private replayKey(userId: string, counter: number): string {
        return `2fa-totp-used:${userId}:${counter}`;
    }

    async savePendingSetup(userId: string, encryptedSecret: string, ttlSeconds: number): Promise<void> {
        try {
            await this.cache.set(this.setupKey(userId), encryptedSecret, 'EX', ttlSeconds);
        } catch (error) {
            logger.error({ err: error, userId }, '[TwoFactorState] Falha ao salvar setup 2FA no Redis');
            throw new AppError('Serviço de autenticação em dois fatores temporariamente indisponível. Tente novamente.', 503);
        }
    }

    async getPendingSetup(userId: string): Promise<string | null> {
        try {
            return await this.cache.get(this.setupKey(userId));
        } catch (error) {
            logger.error({ err: error, userId }, '[TwoFactorState] Falha ao ler setup 2FA no Redis');
            throw new AppError('Serviço de autenticação em dois fatores temporariamente indisponível. Tente novamente.', 503);
        }
    }

    async deletePendingSetup(userId: string): Promise<void> {
        try {
            await this.cache.del(this.setupKey(userId));
        } catch (error) {
            logger.warn({ err: error, userId }, '[TwoFactorState] Falha ao remover setup 2FA no Redis');
        }
    }

    async saveLoginChallenge(challengeTokenHash: string, state: TwoFactorChallengeState, ttlSeconds: number): Promise<void> {
        try {
            await this.cache.set(this.challengeKey(challengeTokenHash), JSON.stringify(state), 'EX', ttlSeconds);
            await this.cache.del(this.challengeAttemptsKey(challengeTokenHash));
        } catch (error) {
            logger.error({ err: error, userId: state.userId }, '[TwoFactorState] Falha ao salvar challenge 2FA no Redis');
            throw new AppError('Serviço de autenticação em dois fatores temporariamente indisponível. Tente novamente.', 503);
        }
    }

    async getLoginChallenge(challengeTokenHash: string): Promise<TwoFactorChallengeState | null> {
        try {
            const raw = await this.cache.get(this.challengeKey(challengeTokenHash));
            if (!raw) return null;
            return JSON.parse(raw) as TwoFactorChallengeState;
        } catch (error) {
            logger.error({ err: error }, '[TwoFactorState] Falha ao ler challenge 2FA no Redis');
            throw new AppError('Serviço de autenticação em dois fatores temporariamente indisponível. Tente novamente.', 503);
        }
    }

    async incrementChallengeAttempts(challengeTokenHash: string, ttlSeconds: number): Promise<number> {
        try {
            const attemptsKey = this.challengeAttemptsKey(challengeTokenHash);
            const attempts = await this.cache.incr(attemptsKey);
            if (attempts === 1) {
                await this.cache.expire(attemptsKey, ttlSeconds);
            }
            return attempts;
        } catch (error) {
            logger.error({ err: error }, '[TwoFactorState] Falha ao incrementar tentativas de challenge 2FA no Redis');
            throw new AppError('Serviço de autenticação em dois fatores temporariamente indisponível. Tente novamente.', 503);
        }
    }

    async consumeLoginChallenge(challengeTokenHash: string): Promise<boolean> {
        try {
            const deleted = await this.cache.del(this.challengeKey(challengeTokenHash));
            await this.cache.del(this.challengeAttemptsKey(challengeTokenHash)).catch(() => undefined);
            return deleted > 0;
        } catch (error) {
            logger.error({ err: error }, '[TwoFactorState] Falha ao consumir challenge 2FA no Redis');
            throw new AppError('Serviço de autenticação em dois fatores temporariamente indisponível. Tente novamente.', 503);
        }
    }

    async deleteLoginChallenge(challengeTokenHash: string): Promise<void> {
        try {
            await Promise.all([this.cache.del(this.challengeKey(challengeTokenHash)), this.cache.del(this.challengeAttemptsKey(challengeTokenHash))]);
        } catch (error) {
            logger.warn({ err: error }, '[TwoFactorState] Falha ao remover challenge 2FA no Redis');
        }
    }

    async tryMarkTotpCounterUsed(userId: string, counter: number): Promise<boolean> {
        try {
            const result = await this.cache.set(this.replayKey(userId, counter), '1', 'EX', ANTI_REPLAY_TTL_SECONDS, 'NX');
            return result === 'OK';
        } catch (error) {
            logger.warn({ err: error, userId }, '[TwoFactorState] Falha ao marcar anti-replay no Redis (fail-open)');
            return true;
        }
    }
}
