import { AppError } from '@/common/exceptions/AppError';
import { IGeolocationProvider } from '@/common/infra/providers/geo-location.provider';
import { IHashProvider } from '@/common/infra/providers/hash.provider';
import { IMailProvider } from '@/common/infra/providers/mail.provider';
import { ITokenProvider } from '@/common/infra/providers/token.provider';
import { IUserAgentProvider } from '@/common/infra/providers/user-agent.provider';
import { hashToken } from '@/common/utils/hash-token';
import { logger } from '@/common/utils/logger';
import { simulateHashDelay } from '@/common/utils/simulate-hash-delay';
import { env } from '@/env';
import { IUserSessionsRevocationProvider } from '@/modules/authentication/providers/authentication.provider';
import { IUsersRepository } from '@/modules/users/repositories/users.repository';
import crypto from 'node:crypto';
import { SafeUser, toSafeUser, User } from '../users/types/users.types';
import { IAuthRateLimiter } from './authentication.limiters';
import { IRefreshGraceCacheProvider } from './providers/refresh-grace-cache.provider';
import { ITotpProvider } from './providers/totp.provider';
import { ITwoFactorStateProvider } from './providers/two-factor-state.provider';
import { ILoginAttemptsRepository } from './repositories/login-attempts.repository';
import { IRefreshTokensRepository } from './repositories/refresh-tokens.repository';
import { ITrustedDevicesRepository } from './repositories/trusted-devices.repository';
import { IUserBackupCodesRepository } from './repositories/user-backup-codes.repository';
import { AuthenticateUserDTO } from './schemas/authentication.schemas';
import { VerifyTwoFactorLoginDTO } from './schemas/two-factor.schemas';
import { PaginatedLoginAttemptsResponse, RefreshToken, SafeSession } from './types/authentication.types';

const MAX_TWO_FACTOR_CHALLENGE_ATTEMPTS = 5;

export interface IssuedSessionResult {
    user: SafeUser;
    accessToken: string;
    refreshToken: string;
    refreshTokenExpiresAt: Date;
    isPersistent: boolean;
}

export type LoginUserResult =
    | {
          requiresTwoFactor: true;
          challengeToken: string;
      }
    | ({
          requiresTwoFactor: false;
      } & IssuedSessionResult);

export type VerifyTwoFactorLoginResult = IssuedSessionResult & {
    trustedDeviceToken?: string;
    trustedDeviceExpiresAt?: Date;
};

export class AuthenticationService {
    constructor(
        private readonly userRepository: IUsersRepository,
        private readonly refreshTokenRepository: IRefreshTokensRepository,
        private readonly loginAttemptsRepository: ILoginAttemptsRepository,
        private readonly hashProvider: IHashProvider,
        private readonly tokenProvider: ITokenProvider,
        private readonly geolocationProvider: IGeolocationProvider,
        private readonly userAgentProvider: IUserAgentProvider,
        private readonly userSessionRevocationProvider: IUserSessionsRevocationProvider,
        private readonly authRateLimiter: IAuthRateLimiter,
        private readonly refreshGraceCacheProvider: IRefreshGraceCacheProvider,
        private readonly userBackupCodesRepository: IUserBackupCodesRepository,
        private readonly trustedDevicesRepository: ITrustedDevicesRepository,
        private readonly totpProvider: ITotpProvider,
        private readonly twoFactorStateProvider: ITwoFactorStateProvider,
        private readonly mailProvider: IMailProvider,
    ) {}

    private calculateRefreshTokenExpiration(isPersistent: boolean): Date {
        const expiresAt = new Date();
        if (isPersistent) {
            expiresAt.setDate(expiresAt.getDate() + env.REFRESH_TOKEN_EXPIRES_AT);
        } else {
            expiresAt.setHours(expiresAt.getHours() + env.EPHEMERAL_REFRESH_TOKEN_EXPIRES_HOURS);
        }
        return expiresAt;
    }

    async loginUser(data: AuthenticateUserDTO, ipAddress: string, userAgentString: string, trustedDeviceToken?: string): Promise<LoginUserResult> {
        const { email, password, rememberMe = true } = data;

        const user = await this.userRepository.findByEmail(email);
        const location = this.geolocationProvider.lookup(ipAddress);
        const device = this.userAgentProvider.parse(userAgentString);
        const passwordMatch = await this.hashProvider.compare(password, user ? user.passwordHash : env.DUMMY_HASH); // 🛡️ Segurança contra time attacking

        if (!user || !passwordMatch) {
            await this.loginAttemptsRepository.generateAttempt('fail', ipAddress, location.city, location.region, location.country, device.os, device.deviceType, email, user?.id);
            throw new AppError('E-mail ou senha inválidos.', 401);
        }
        if (!user.isEmailConfirmed) {
            throw new AppError('E-mail ou senha inválidos.', 401);
        }

        // Se o usuário tem 2FA ativo, checa se o cookie de dispositivo confiável dispensa o segundo fator
        if (user.isTwoFactorEnabled) {
            if (trustedDeviceToken) {
                const trustedDevice = await this.trustedDevicesRepository.findValidByTokenHash(user.id, hashToken(trustedDeviceToken));
                if (trustedDevice) {
                    await this.trustedDevicesRepository.touchLastUsed(trustedDevice.id);
                    const session = await this.issueAuthenticatedSession(user, rememberMe, ipAddress, userAgentString);
                    return { requiresTwoFactor: false, ...session };
                }
            }

            const challengeToken = crypto.randomBytes(32).toString('hex');
            await this.twoFactorStateProvider.saveLoginChallenge(
                hashToken(challengeToken),
                {
                    userId: user.id,
                    rememberMe,
                    createdAt: Date.now(),
                    passwordFingerprint: hashToken(user.passwordHash),
                },
                env.TWO_FACTOR_CHALLENGE_TTL_SECONDS,
            );

            return {
                requiresTwoFactor: true,
                challengeToken,
            };
        }

        const session = await this.issueAuthenticatedSession(user, rememberMe, ipAddress, userAgentString);
        return { requiresTwoFactor: false, ...session };
    }

    async verifyTwoFactorLogin(data: VerifyTwoFactorLoginDTO, ipAddress: string, userAgentString: string): Promise<VerifyTwoFactorLoginResult> {
        const challengeHash = hashToken(data.challengeToken);
        const challenge = await this.twoFactorStateProvider.getLoginChallenge(challengeHash);

        if (!challenge) {
            throw new AppError('Sessão de verificação expirada ou inválida. Faça login novamente.', 401);
        }

        // Incrementa atomicamente no Redis ANTES de validar para impedir bypass por concorrência
        const attemptNumber = await this.twoFactorStateProvider.incrementChallengeAttempts(challengeHash, env.TWO_FACTOR_CHALLENGE_TTL_SECONDS);
        if (attemptNumber > MAX_TWO_FACTOR_CHALLENGE_ATTEMPTS) {
            await this.twoFactorStateProvider.deleteLoginChallenge(challengeHash);
            throw new AppError('Muitas tentativas inválidas. Faça login novamente.', 401);
        }

        const user = await this.userRepository.findById(challenge.userId);
        if (!user || !user.isEmailConfirmed || !user.isTwoFactorEnabled || !user.totpSecret) {
            await this.twoFactorStateProvider.deleteLoginChallenge(challengeHash);
            throw new AppError('Sessão de verificação expirada ou inválida. Faça login novamente.', 401);
        }

        const revokedAt = (await this.userSessionRevocationProvider.getRevokedAt(user.id)) ?? user.tokensRevokedAt;
        const passwordChangedSinceChallenge = Boolean(challenge.passwordFingerprint) && challenge.passwordFingerprint !== hashToken(user.passwordHash);
        const revokedSinceChallenge = Boolean(revokedAt && challenge.createdAt <= revokedAt.getTime());

        if (passwordChangedSinceChallenge || revokedSinceChallenge) {
            await this.twoFactorStateProvider.deleteLoginChallenge(challengeHash);
            throw new AppError('Sessão de verificação expirada ou inválida. Faça login novamente.', 401);
        }

        let verified = false;
        let failureMessage = 'Código de verificação inválido.';

        if (data.code) {
            const secretBase32 = this.totpProvider.decryptSecret(user.totpSecret);
            if (!secretBase32) {
                await this.twoFactorStateProvider.deleteLoginChallenge(challengeHash);
                throw new AppError('Não foi possível validar o segundo fator. Contate o suporte.', 500);
            }

            const validatedCounter = this.totpProvider.verifyCode(secretBase32, data.code);
            if (validatedCounter !== null) {
                const isFirstUse = await this.twoFactorStateProvider.tryMarkTotpCounterUsed(user.id, validatedCounter);
                if (!isFirstUse) {
                    failureMessage = 'Este código já foi utilizado. Aguarde a geração de um novo código.';
                } else {
                    verified = true;
                }
            }
        } else if (data.recoveryCode) {
            const codeHash = this.totpProvider.hashBackupCode(user.id, data.recoveryCode);
            verified = await this.userBackupCodesRepository.consumeByHash(user.id, codeHash);
            if (!verified) {
                failureMessage = 'Código de recuperação inválido ou já utilizado.';
            }
        }

        if (!verified) {
            const location = this.geolocationProvider.lookup(ipAddress);
            const device = this.userAgentProvider.parse(userAgentString);
            await this.loginAttemptsRepository.generateAttempt(
                'fail',
                ipAddress,
                location.city,
                location.region,
                location.country,
                device.os,
                device.deviceType,
                user.email,
                user.id,
            );

            if (attemptNumber >= MAX_TWO_FACTOR_CHALLENGE_ATTEMPTS) {
                await this.twoFactorStateProvider.deleteLoginChallenge(challengeHash);
                throw new AppError('Muitas tentativas inválidas. Faça login novamente.', 401);
            }

            throw new AppError(failureMessage, 400);
        }

        const consumed = await this.twoFactorStateProvider.consumeLoginChallenge(challengeHash);
        if (!consumed) {
            throw new AppError('Sessão de verificação expirada ou inválida. Faça login novamente.', 401);
        }

        const session = await this.issueAuthenticatedSession(user, challenge.rememberMe, ipAddress, userAgentString);

        let trustedDeviceToken: string | undefined;
        let trustedDeviceExpiresAt: Date | undefined;

        if (data.trustDevice) {
            const device = this.userAgentProvider.parse(userAgentString);
            trustedDeviceToken = crypto.randomBytes(48).toString('hex');
            trustedDeviceExpiresAt = new Date();
            trustedDeviceExpiresAt.setDate(trustedDeviceExpiresAt.getDate() + env.TRUSTED_DEVICE_EXPIRES_DAYS);

            await this.trustedDevicesRepository.create({
                userId: user.id,
                tokenHash: hashToken(trustedDeviceToken),
                expiresAt: trustedDeviceExpiresAt,
                ipAddress,
                browser: device.browser,
                os: device.os,
                deviceType: device.deviceType,
            });
        }

        return {
            ...session,
            trustedDeviceToken,
            trustedDeviceExpiresAt,
        };
    }

    async refresh(
        rawToken: string,
        ipAddress: string,
        userAgentString: string,
    ): Promise<{ accessToken: string; refreshToken: string | null; expiresAt: Date | null; isPersistent: boolean }> {
        if (!rawToken) throw new AppError('Refresh token não encontrado.', 401);

        const hashedRawToken = hashToken(rawToken);

        type TransactionOutcome =
            | { status: 'not_found' }
            | { status: 'expired' }
            | { status: 'already_revoked'; token: RefreshToken }
            | { status: 'rotated'; accessToken: string; refreshToken: string; expiresAt: Date; isPersistent: boolean };

        // 1. Tudo que lê e rotaciona o token fica sob lock exclusivo (FOR UPDATE) na mesma transação.
        //    Se duas requisições chegarem juntas com o mesmo token, a 2ª aguarda o COMMIT da 1ª
        //    e já enxerga revokedAt preenchido + cache do grace period gravado no Redis.
        const outcome = await this.refreshTokenRepository.transaction<TransactionOutcome>(async (tx) => {
            const refreshTokenCurrentlyInUse = await this.refreshTokenRepository.findByTokenHashForUpdate(hashedRawToken, tx);

            if (!refreshTokenCurrentlyInUse) {
                return { status: 'not_found' };
            }

            const nowDate = new Date();
            if (nowDate > new Date(refreshTokenCurrentlyInUse.expiresAt)) {
                return { status: 'expired' };
            }

            if (refreshTokenCurrentlyInUse.revokedAt) {
                return { status: 'already_revoked', token: refreshTokenCurrentlyInUse };
            }

            const locationInfo = this.geolocationProvider.lookup(ipAddress);
            const deviceInfo = this.userAgentProvider.parse(userAgentString);
            const { id: refreshTokenCurrentlyInUseId, userId, isPersistent } = refreshTokenCurrentlyInUse;

            const revoked = await this.refreshTokenRepository.revokeToken(refreshTokenCurrentlyInUseId, tx);
            if (!revoked) {
                throw new AppError('Refresh token inválido ou já utilizado.', 401);
            }

            const rawRefresh = crypto.randomBytes(64).toString('hex');
            const hashedRefresh = hashToken(rawRefresh);
            const exp = this.calculateRefreshTokenExpiration(isPersistent);

            const newSessionId = await this.refreshTokenRepository.create(
                userId,
                hashedRefresh,
                exp,
                ipAddress,
                locationInfo.city,
                locationInfo.region,
                locationInfo.country,
                deviceInfo.os,
                deviceInfo.deviceType,
                tx,
                isPersistent,
            );
            const accessToken = this.tokenProvider.generate(userId, newSessionId);

            // Grava no Redis ANTES do COMMIT (com o lock FOR UPDATE ainda ativo),
            // eliminando a micro-janela entre o COMMIT e o redis.set.
            await this.refreshGraceCacheProvider.set(
                hashedRawToken,
                {
                    sessionId: newSessionId,
                    accessToken,
                    refreshToken: rawRefresh,
                    expiresAt: exp.toISOString(),
                    isPersistent,
                },
                env.GRACE_PERIOD_SECONDS,
            );

            return {
                status: 'rotated',
                accessToken,
                refreshToken: rawRefresh,
                expiresAt: exp,
                isPersistent,
            };
        });

        if (outcome.status === 'not_found') {
            throw new AppError('Refresh token não encontrado.', 401);
        }

        if (outcome.status === 'expired') {
            throw new AppError('Refresh token expirado.', 401);
        }

        if (outcome.status === 'rotated') {
            return {
                accessToken: outcome.accessToken,
                refreshToken: outcome.refreshToken,
                expiresAt: outcome.expiresAt,
                isPersistent: outcome.isPersistent,
            };
        }

        // 2. Token já estava revogado: trata revogação explícita, Reuse Detection e Grace Period FORA da tx
        const { token: revokedToken } = outcome;

        if (await this.userSessionRevocationProvider.isSessionRevoked(revokedToken.id)) {
            throw new AppError('Sessão revogada. Faça login novamente.', 401);
        }

        const nowDate = new Date();
        const diffInSeconds = (nowDate.getTime() - new Date(revokedToken.revokedAt!).getTime()) / 1000;

        if (diffInSeconds > env.GRACE_PERIOD_SECONDS) {
            await this.refreshTokenRepository.revokeAllTokensByUser(revokedToken.userId);
            await this.userSessionRevocationProvider.revokeAllTokens(revokedToken.userId);
            await this.trustedDevicesRepository.revokeAllByUser(revokedToken.userId);
            throw new AppError('Sessão comprometida. Faça login novamente.', 401);
        }

        // 3. Dentro do Grace Period: devolve o MESMO token rotacionado (sem criar um 3º token)
        const cachedRotation = await this.refreshGraceCacheProvider.get(hashedRawToken);
        if (cachedRotation) {
            // Segurança: garante que a sessão substituta (RT2) ainda está ativa
            // (ex: não foi encerrada por logout, troca de senha ou logout-all nos últimos segundos)
            const replacementSession = await this.refreshTokenRepository.findById(cachedRotation.sessionId);
            const isReplacementActive =
                replacementSession !== null &&
                replacementSession.revokedAt === null &&
                nowDate <= new Date(replacementSession.expiresAt) &&
                !(await this.userSessionRevocationProvider.isSessionRevoked(cachedRotation.sessionId));

            if (!isReplacementActive) {
                await this.refreshGraceCacheProvider.del(hashedRawToken);
                throw new AppError('Sessão revogada. Faça login novamente.', 401);
            }

            logger.warn(
                { userId: revokedToken.userId, refreshTokenId: revokedToken.id, diffInSeconds },
                'Refresh token reutilizado dentro do grace period — devolvendo rotação em cache',
            );

            return {
                accessToken: cachedRotation.accessToken,
                refreshToken: cachedRotation.refreshToken,
                expiresAt: new Date(cachedRotation.expiresAt),
                isPersistent: cachedRotation.isPersistent,
            };
        }

        // Fallback fail-open caso o Redis tenha caído/reiniciado durante a janela de 20s
        logger.warn(
            { userId: revokedToken.userId, refreshTokenId: revokedToken.id, diffInSeconds },
            'Refresh token reutilizado dentro do grace period sem cache disponível — rotação suprimida',
        );

        const accessToken = this.tokenProvider.generate(revokedToken.userId, revokedToken.id);
        return { accessToken, refreshToken: null, expiresAt: null, isPersistent: revokedToken.isPersistent };
    }

    async createResetPassword(email: string): Promise<void> {
        const user = await this.userRepository.findByEmail(email);
        await simulateHashDelay(this.hashProvider); // 🛡️ Segurança contra time attacking

        if (!user) {
            return;
        }

        const resetPasswordToken = this.tokenProvider.generatePasswordResetToken(user.id, user.passwordHash, user.lastLoginAt);

        if (env.NODE_ENV === 'development') {
            console.log(`🛡️ [FORGET PASSWORD - LINK]: ${env.FRONTEND_URL}/recuperar-senha?token=${resetPasswordToken}`);
        }

        await this.mailProvider.sendMail(
            user.email,
            'Recuperação de Senha',
            `
                <p>Olá, ${user.firstName} ${user.lastName}!</p>
                <p>Você solicitou a recuperação de sua senha. Clique no botão abaixo para criar uma nova senha:</p>
                <a href="${env.FRONTEND_URL}/recuperar-senha?token=${resetPasswordToken}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Criar Nova Senha</a>
                <p>Se você não solicitou esta recuperação, ignore este email.</p>
            `,
        );
    }

    async resetPassword(resetPasswordToken: string, password: string): Promise<void> {
        const decoded = this.tokenProvider.decode(resetPasswordToken);
        if (!decoded || !decoded.sub) {
            throw new AppError('Token inválido ou malformado.', 401);
        }

        const userId = decoded.sub;
        const user = await this.userRepository.findById(userId);

        if (!user) {
            throw new AppError('Token inválido e/ou expirado. Faça uma nova solicitação de token.', 401);
        }

        try {
            this.tokenProvider.verifyPasswordResetToken(resetPasswordToken, user.passwordHash, user.lastLoginAt);
        } catch {
            throw new AppError('Token inválido e/ou expirado. Faça uma nova solicitação de token.', 401);
        }

        const hashedPassword = await this.hashProvider.hash(password);
        // Atualiza a senha do usuário e revoga todos os token de acesso e refreshTokens
        await this.userRepository.updatePassword(userId, hashedPassword, user.isEmailConfirmed);
        await this.userSessionRevocationProvider.revokeAllTokens(userId);
        await this.refreshTokenRepository.revokeAllTokensByUser(userId);
        await this.trustedDevicesRepository.revokeAllByUser(userId);
    }

    async changeAuthenticatedUserPassword(
        userId: string,
        newPassword: string,
        currentRefreshToken: string,
        oldPassword: string,
        currentTrustedDeviceToken?: string,
    ): Promise<{ user: SafeUser; accessToken: string }> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new AppError('E-mail ou senha inválidos.', 401);
        }

        const matchOldPassword = await this.hashProvider.compare(oldPassword, user.passwordHash);
        if (!matchOldPassword) {
            throw new AppError('A senha atual está errada.', 400);
        }

        // Atualiza a senha do usuário e revoga os tokens de acesso
        const hashedPassword = await this.hashProvider.hash(newPassword);
        const updatedUser = await this.userRepository.updatePassword(user.id, hashedPassword);
        const revokeStartedAtMs = Date.now();
        await this.userSessionRevocationProvider.revokeAllTokens(userId);

        // Se foi informado um currentRefreshToken a se preservado revoga todos os refreshToken que não o informado, salvando a sessão atual do usuário
        let keptSessionId: string | undefined;
        if (currentRefreshToken) {
            const hashedToken = hashToken(currentRefreshToken);
            await this.refreshTokenRepository.revokeAllTokensByUser(userId, hashedToken);
            const keptSession = await this.refreshTokenRepository.findByTokenHash(hashedToken);
            keptSessionId = keptSession?.id;
            await this.trustedDevicesRepository.revokeAllByUser(userId, currentTrustedDeviceToken ? hashToken(currentTrustedDeviceToken) : undefined);
        } else {
            await this.refreshTokenRepository.revokeAllTokensByUser(userId);
            await this.trustedDevicesRepository.revokeAllByUser(userId);
        }

        if (Date.now() <= revokeStartedAtMs) {
            await new Promise((resolve) => setTimeout(resolve, 1));
        }

        // Gera o token de acesso com timestamp estritamente posterior à revogação
        const accessToken = keptSessionId ? this.tokenProvider.generate(userId, keptSessionId) : this.tokenProvider.generate(userId);

        return { user: toSafeUser(updatedUser), accessToken };
    }

    async revokeByRawToken(token: string, userId?: string): Promise<void> {
        if (!token) {
            throw new AppError('Refresh token não encontrado.', 401);
        }

        const hashedToken = hashToken(token);
        const tokenRecord = await this.refreshTokenRepository.findByTokenHash(hashedToken);
        if (!tokenRecord || (userId && tokenRecord.userId !== userId)) {
            throw new AppError('Refresh token não encontrado.', 401);
        }

        const nowDate = new Date();
        if (tokenRecord.revokedAt) {
            const diffInSeconds = (nowDate.getTime() - new Date(tokenRecord.revokedAt).getTime()) / 1000;
            if (diffInSeconds > env.GRACE_PERIOD_SECONDS) {
                await this.refreshTokenRepository.revokeAllTokensByUser(tokenRecord.userId);
                await this.userSessionRevocationProvider.revokeAllTokens(tokenRecord.userId);
                await this.trustedDevicesRepository.revokeAllByUser(tokenRecord.userId);
                throw new AppError('Refresh token inválido ou já utilizado.', 401);
            }

            // Se houve rotação recente, revoga também a sessão substituta (RT2) e limpa o cache
            const cachedRotation = await this.refreshGraceCacheProvider.get(hashedToken);
            if (cachedRotation) {
                await this.refreshTokenRepository.revokeToken(cachedRotation.sessionId, undefined, true);
                await this.userSessionRevocationProvider.revokeSession(cachedRotation.sessionId);
                await this.refreshGraceCacheProvider.del(hashedToken);
            }

            return;
        }

        await this.refreshTokenRepository.revokeToken(tokenRecord.id, undefined, true);
        await this.userSessionRevocationProvider.revokeSession(tokenRecord.id);
    }

    async revokeSessionsService(
        userId: string,
        keepCurrentSession: boolean,
        currentRefreshToken?: string,
        currentTrustedDeviceToken?: string,
    ): Promise<{ accessToken: string | null }> {
        // Invalida todos os Access Tokens emitidos no passado (incluindo o da sessão atual)
        const revokeStartedAtMs = Date.now();
        await this.userSessionRevocationProvider.revokeAllTokens(userId);

        if (keepCurrentSession && currentRefreshToken) {
            // Mantém apenas o Refresh Token atual vivo no banco
            const hashedToken = hashToken(currentRefreshToken);
            await this.refreshTokenRepository.revokeAllTokensByUser(userId, hashedToken);
            await this.trustedDevicesRepository.revokeAllByUser(userId, currentTrustedDeviceToken ? hashToken(currentTrustedDeviceToken) : undefined);
            const keptSession = await this.refreshTokenRepository.findByTokenHash(hashedToken);

            if (Date.now() <= revokeStartedAtMs) {
                await new Promise((resolve) => setTimeout(resolve, 1));
            }

            // Como matamos todos os Access Tokens no passo 1, geramos um NOVO
            // com um timestamp superior à revogação, para a sessão atual não cair.
            const newAccessToken = keptSession ? this.tokenProvider.generate(userId, keptSession.id) : this.tokenProvider.generate(userId);
            return { accessToken: newAccessToken };
        }

        // Destrói TODOS os Refresh Tokens do banco (Logout global absoluto)
        await this.refreshTokenRepository.revokeAllTokensByUser(userId);
        await this.trustedDevicesRepository.revokeAllByUser(userId);

        return { accessToken: null };
    }

    async listActiveSessions(userId: string, currentRefreshToken?: string): Promise<SafeSession[]> {
        const activeTokens = await this.refreshTokenRepository.findActiveByUserId(userId);
        const currentHash = currentRefreshToken ? hashToken(currentRefreshToken) : null;

        return activeTokens.map(({ hashedToken, ...session }) => ({
            ...session,
            isCurrent: Boolean(currentHash && hashedToken === currentHash),
        }));
    }

    async revokeSessionById(userId: string, sessionId: string): Promise<void> {
        const session = await this.refreshTokenRepository.findById(sessionId);
        if (!session || session.userId !== userId) {
            throw new AppError('Sessão não encontrada.', 404);
        }

        if (!session.revokedAt) {
            await this.refreshTokenRepository.revokeToken(sessionId, undefined, true);
        }

        // Invalida imediatamente o accessToken emitido para essa sessão (sid)
        await this.userSessionRevocationProvider.revokeSession(sessionId);
    }

    async listLoginAttempts(userId: string, page: number, limit: number): Promise<PaginatedLoginAttemptsResponse> {
        const { attempts, total } = await this.loginAttemptsRepository.findByUserId(userId, page, limit);
        const totalPages = Math.ceil(total / limit) || 1;

        return {
            attempts,
            meta: {
                page,
                limit,
                total,
                totalPages,
            },
        };
    }

    private async issueAuthenticatedSession(user: User, rememberMe: boolean, ipAddress: string, userAgentString: string): Promise<IssuedSessionResult> {
        const location = this.geolocationProvider.lookup(ipAddress);
        const device = this.userAgentProvider.parse(userAgentString);

        const rawRefreshToken = crypto.randomBytes(64).toString('hex');
        const hashedRefreshToken = hashToken(rawRefreshToken);
        const expiresAt = this.calculateRefreshTokenExpiration(rememberMe);

        const sessionId = await this.refreshTokenRepository.create(
            user.id,
            hashedRefreshToken,
            expiresAt,
            ipAddress,
            location.city,
            location.region,
            location.country,
            device.os,
            device.deviceType,
            undefined,
            rememberMe,
        );
        const accessToken = this.tokenProvider.generate(user.id, sessionId);

        await this.userRepository.updateLastLogin(user.id, new Date());
        await this.loginAttemptsRepository.generateAttempt(
            'success',
            ipAddress,
            location.city,
            location.region,
            location.country,
            device.os,
            device.deviceType,
            user.email,
            user.id,
        );
        await this.authRateLimiter.resetLoginLimits(ipAddress, user.email);

        return {
            user: toSafeUser(user),
            accessToken,
            refreshToken: rawRefreshToken,
            refreshTokenExpiresAt: expiresAt,
            isPersistent: rememberMe,
        };
    }
}
