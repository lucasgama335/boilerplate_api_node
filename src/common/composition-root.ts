import { ensureAuthenticatedMiddleware } from '@/common/http/middlewares/ensure-authenticated-middleware';
import { GeoipLiteProvider } from '@/common/infra/providers/geo-location.provider';
import { Argon2Provider } from '@/common/infra/providers/hash.provider';
import { JsonWebTokenProvider } from '@/common/infra/providers/token.provider';
import { UaParserJsProvider } from '@/common/infra/providers/user-agent.provider';
import { redisClient } from '@/common/infra/redis-client.provider';
import { refreshTokenRepository, userDepartmentsRepository, userPermissionsRepository, userRepository } from '@/database/repositories';
import { OtpAuthTotpProvider } from '@/modules/authentication/providers/totp.provider';
import { TwoFactorStateProvider } from '@/modules/authentication/providers/two-factor-state.provider';
import { UserSessionsRevocationProvider } from '../modules/authentication/providers/authentication.provider';
import { RefreshGraceCacheProvider } from '../modules/authentication/providers/refresh-grace-cache.provider';
import { UserPermissionsProvider } from '../modules/user-access/providers/user-access.provider';
import { ensureAuthorizedMiddleware } from './http/middlewares/ensure-authorized-middleware';
import { ensureEmailConfirmedMiddleware } from './http/middlewares/ensure-email-confirmed-middleware';
import { createRateLimiterFactory } from './http/middlewares/rate-limiter.middleware';
import { MailProvider, mailTransporter } from './infra/providers/mail.provider';

export const hashProvider = new Argon2Provider();
export const tokenProvider = new JsonWebTokenProvider();
export const geolocationProvider = new GeoipLiteProvider();
export const userAgentProvider = new UaParserJsProvider();
export const userSessionRevocationProvider = new UserSessionsRevocationProvider(userRepository, redisClient, refreshTokenRepository);
export const userPermissionsProvider = new UserPermissionsProvider(userPermissionsRepository, userDepartmentsRepository, redisClient);
export const totpProvider = new OtpAuthTotpProvider();
export const mailProvider = new MailProvider(mailTransporter());

export const createRateLimiter = createRateLimiterFactory(redisClient);
export const authMiddleware = ensureAuthenticatedMiddleware(tokenProvider, userSessionRevocationProvider);
export const emailConfirmationMiddleware = ensureEmailConfirmedMiddleware(userRepository);
export const authorize = (requiredPermissions: string[]) => ensureAuthorizedMiddleware(userPermissionsProvider, requiredPermissions);

export const refreshGraceCacheProvider = new RefreshGraceCacheProvider(redisClient);
export const twoFactorStateProvider = new TwoFactorStateProvider(redisClient);
