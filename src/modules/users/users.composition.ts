import { hashProvider, mailProvider, tokenProvider, userPermissionsProvider, userSessionRevocationProvider } from '@/common/composition-root';
import { loginAttemptRepository, refreshTokenRepository, userRepository } from '@/database/repositories';
import { UsersController } from './users.controller';
import { UserService } from './users.service';

const userService = new UserService(
    userRepository,
    hashProvider,
    tokenProvider,
    mailProvider,
    userPermissionsProvider,
    userSessionRevocationProvider,
    refreshTokenRepository,
    loginAttemptRepository,
);
export const usersController = new UsersController(userService);
