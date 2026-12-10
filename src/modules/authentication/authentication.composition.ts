import { geolocationProvider, hashProvider, refreshGraceCacheProvider, tokenProvider, userAgentProvider, userSessionRevocationProvider } from '@/common/composition-root';

import { loginAttemptRepository, refreshTokenRepository, userRepository } from '@/database/repositories';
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
);

export const authenticationController = new AuthenticationController(authenticateService);
