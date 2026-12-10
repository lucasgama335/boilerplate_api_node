import {
    geolocationProvider,
    hashProvider,
    mailProvider,
    refreshGraceCacheProvider,
    tokenProvider,
    totpProvider,
    twoFactorStateProvider,
    userAgentProvider,
    userSessionRevocationProvider,
} from '@/common/composition-root';

import { loginAttemptRepository, refreshTokenRepository, trustedDevicesRepository, userBackupCodesRepository, userRepository } from '@/database/repositories';
import { AuthenticationController } from './authentication.controller';
import { authRateLimiter } from './authentication.limiters';
import { AuthenticationService } from './authentication.service';

const authenticateService = new AuthenticationService(
    userRepository,
    refreshTokenRepository,
    loginAttemptRepository,
    hashProvider,
    tokenProvider,
    geolocationProvider,
    userAgentProvider,
    userSessionRevocationProvider,
    authRateLimiter,
    refreshGraceCacheProvider,
    userBackupCodesRepository,
    trustedDevicesRepository,
    totpProvider,
    twoFactorStateProvider,
    mailProvider,
);

export const authenticationController = new AuthenticationController(authenticateService);
