import { AppError } from '@/common/exceptions/AppError';
import { IAuthRateLimiter } from './authentication.limiters';
import { IGeolocationProvider } from '@/common/infra/providers/geo-location.provider';
import { IHashProvider } from '@/common/infra/providers/hash.provider';
import { ITokenProvider } from '@/common/infra/providers/token.provider';
import { IUserAgentProvider } from '@/common/infra/providers/user-agent.provider';
import { hashToken } from '@/common/utils/hash-token';
import { logger } from '@/common/utils/logger';
import { simulateHashDelay } from '@/common/utils/simulate-hash-delay';
import { env } from '@/env';
import { IUserSessionsRevocationProvider } from '@/modules/authentication/providers/authentication.provider';
import { IUsersRepository } from '@/modules/users/repositories/users.repository';
import crypto from 'node:crypto';
import { SafeUser, toSafeUser } from '../users/types/users.types';
import { ILoginAttemptsRepository } from './repositories/login-attempts.repository';
import { IRefreshTokensRepository } from './repositories/refresh-tokens.repository';
import { AuthenticateUserDTO } from './schemas/authentication.schemas';
import { PaginatedLoginAttemptsResponse, SafeSession } from './types/authentication.types';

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

    async loginUser(
        data: AuthenticateUserDTO,
        ipAddress: string,
        userAgentString: string,
    ): Promise<{ user: SafeUser; accessToken: string; refreshToken: string; refreshTokenExpiresAt: Date; isPersistent: boolean }> {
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

        // Gera os novos tokens (refreshToken + accessToken vinculado ao sessionId)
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
        await this.loginAttemptsRepository.generateAttempt('success', ipAddress, location.city, location.region, location.country, device.os, device.deviceType, email, user.id);
        await this.authRateLimiter.resetLoginLimits(ipAddress, email); // 🛡️ Reseta o rate limit de login (IP + conta)

        return {
            user: toSafeUser(user),
            accessToken,
            refreshToken: rawRefreshToken,
            refreshTokenExpiresAt: expiresAt,
            isPersistent: rememberMe,
        };
    }

    async refresh(
        rawToken: string,
        ipAddress: string,
        userAgentString: string,
    ): Promise<{ accessToken: string; refreshToken: string | null; expiresAt: Date | null; isPersistent: boolean }> {
        if (!rawToken) throw new AppError('Refresh token não encontrado.', 401);

        const refreshTokenCurrentlyInUse = await this.refreshTokenRepository.findByTokenHash(hashToken(rawToken));

        if (!refreshTokenCurrentlyInUse) {
            throw new AppError('Refresh token não encontrado.', 401);
        }

        const nowDate = new Date();
        if (nowDate > new Date(refreshTokenCurrentlyInUse.expiresAt)) {
            throw new AppError('Refresh token expirado.', 401);
        }

        // Valida se já foi revogado (Tratamento com Grace Period apenas para rotação concorrente)
        if (refreshTokenCurrentlyInUse.revokedAt) {
            // Se a sessão foi explicitamente encerrada (logout / encerrar sessão remota), nunca concede grace period
            if (await this.userSessionRevocationProvider.isSessionRevoked(refreshTokenCurrentlyInUse.id)) {
                throw new AppError('Sessão revogada. Faça login novamente.', 401);
            }

            const diffInSeconds = (nowDate.getTime() - new Date(refreshTokenCurrentlyInUse.revokedAt).getTime()) / 1000;
            // Se passou da janela de graça, é tentativa de roubo/reuso malicioso!
            if (diffInSeconds > env.GRACE_PERIOD_SECONDS) {
                await this.refreshTokenRepository.revokeAllTokensByUser(refreshTokenCurrentlyInUse.userId);
                await this.userSessionRevocationProvider.revokeAllTokens(refreshTokenCurrentlyInUse.userId);
                throw new AppError('Sessão comprometida. Faça login novamente.', 401);
            }

            // Dentro da janela de graça: tolera a corrida legítima (retry de rede,
            // abas concorrentes usando o mesmo token quase ao mesmo tempo), mas NÃO
            // rotaciona de novo — só emite um novo access token. Se rotacionássemos
            // aqui, qualquer replay do token já revogado (inclusive por um atacante
            // que o tenha roubado antes da rotação original) geraria uma sessão nova
            // e persistente a cada tentativa dentro da janela, o que anula o
            // propósito da reuse detection durante esses segundos.
            logger.warn(
                { userId: refreshTokenCurrentlyInUse.userId, refreshTokenId: refreshTokenCurrentlyInUse.id, diffInSeconds },
                'Refresh token reutilizado dentro do grace period — rotação suprimida',
            );

            const accessToken = this.tokenProvider.generate(refreshTokenCurrentlyInUse.userId, refreshTokenCurrentlyInUse.id);
            return { accessToken, refreshToken: null, expiresAt: null, isPersistent: refreshTokenCurrentlyInUse.isPersistent };
        }

        // ROTAÇÃO DE TOKEN COM TRANSAÇÃO ATÔMICA
        const { accessToken, refreshToken, expiresAt, isPersistent } = await this.refreshTokenRepository.transaction(async (tx) => {
            const locationInfo = this.geolocationProvider.lookup(ipAddress);
            const deviceInfo = this.userAgentProvider.parse(userAgentString);
            const { id: refreshTokenCurrentlyInUseId, userId, isPersistent } = refreshTokenCurrentlyInUse;

            // Inutiliza o refreshToken atual de forma atômica (evita race condition em requisições concorrentes)
            const revoked = await this.refreshTokenRepository.revokeToken(refreshTokenCurrentlyInUseId, tx);
            if (!revoked) {
                throw new AppError('Refresh token inválido ou já utilizado.', 401);
            }

            // Gera os novos tokens (refreshToken + accessToken vinculado à nova sessão) herdando isPersistent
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

            return {
                accessToken,
                refreshToken: rawRefresh,
                expiresAt: exp,
                isPersistent,
            };
        });

        return { accessToken, refreshToken, expiresAt, isPersistent };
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

        // TODO: Chamar futuro Provedor de E-mail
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
    }

    async changeAuthenticatedUserPassword(userId: string, newPassword: string, currentRefreshToken: string, oldPassword: string): Promise<{ user: SafeUser; accessToken: string }> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new AppError('E-mail ou senha inválidos.', 401);
        }

        const matchOldPassword = await this.hashProvider.compare(oldPassword, user.passwordHash);
        if (!matchOldPassword) {
            throw new AppError('A senha atual está errada.', 401);
        }

        // Atualiza a senha do usuário e revoga os tokens de acesso
        const hashedPassword = await this.hashProvider.hash(newPassword);
        const updatedUser = await this.userRepository.updatePassword(user.id, hashedPassword);
        await this.userSessionRevocationProvider.revokeAllTokens(userId);

        // Se foi informado um currentRefreshToken a se preservado revoga todos os refreshToken que não o informado, salvando a sessão atual do usuário
        let keptSessionId: string | undefined;
        if (currentRefreshToken) {
            const hashedToken = hashToken(currentRefreshToken);
            await this.refreshTokenRepository.revokeAllTokensByUser(userId, hashedToken);
            const keptSession = await this.refreshTokenRepository.findByTokenHash(hashedToken);
            keptSessionId = keptSession?.id;
        } else {
            await this.refreshTokenRepository.revokeAllTokensByUser(userId);
        }

        // Gera o token de acesso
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
                throw new AppError('Refresh token inválido ou já utilizado.', 401);
            }

            return;
        }

        await this.refreshTokenRepository.revokeToken(tokenRecord.id);
        await this.userSessionRevocationProvider.revokeSession(tokenRecord.id);
    }

    async revokeSessionsService(userId: string, keepCurrentSession: boolean, currentRefreshToken?: string): Promise<{ accessToken: string | null }> {
        // Invalida todos os Access Tokens emitidos no passado (incluindo o da sessão atual)
        await this.userSessionRevocationProvider.revokeAllTokens(userId);

        if (keepCurrentSession && currentRefreshToken) {
            // Mantém apenas o Refresh Token atual vivo no banco
            const hashedToken = hashToken(currentRefreshToken);
            await this.refreshTokenRepository.revokeAllTokensByUser(userId, hashedToken);
            const keptSession = await this.refreshTokenRepository.findByTokenHash(hashedToken);

            // Como matamos todos os Access Tokens no passo 1, geramos um NOVO
            // com um timestamp superior à revogação, para a sessão atual não cair.
            const newAccessToken = keptSession ? this.tokenProvider.generate(userId, keptSession.id) : this.tokenProvider.generate(userId);
            return { accessToken: newAccessToken };
        }

        // Destrói TODOS os Refresh Tokens do banco (Logout global absoluto)
        await this.refreshTokenRepository.revokeAllTokensByUser(userId);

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
}
