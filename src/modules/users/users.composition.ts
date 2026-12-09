import { hashProvider, tokenProvider, userPermissionsProvider, userSessionRevocationProvider } from '@/common/composition-root';
import { refreshTokenRepository, userRepository } from '@/database/repositories';
import { UsersController } from './users.controller';
import { UserService } from './users.service';

const userService = new UserService(userRepository, hashProvider, tokenProvider, userPermissionsProvider, userSessionRevocationProvider, refreshTokenRepository);
export const usersController = new UsersController(userService);
