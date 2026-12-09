import { Router } from 'express';

import { authMiddleware, emailConfirmationMiddleware } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { validateQueryMiddleware } from '@/common/http/middlewares/validate-query-middleware';
import { createPaginationSchema, idParamSchema } from '@/common/schemas/common.schemas';
import { authenticationController } from './authentication.composition';
import { authLimiters } from './authentication.limiters';
import { authenticateUserSchema, changePasswordUserSchema, forgotPasswordSchema, logoutAllDevicesSchema, resetPasswordSchema } from './schemas/authentication.schemas';

export const authRoutes = Router();

authRoutes.post('/login', authLimiters.loginIp.middleware, authLimiters.loginEmail.middleware, validateDataMiddleware(authenticateUserSchema), authenticationController.loginUser);
authRoutes.post('/refresh', authLimiters.refreshIp.middleware, authenticationController.refreshToken);
authRoutes.post(
    '/forgot-password',
    authLimiters.forgotPasswordIp.middleware,
    authLimiters.forgotPasswordEmail.middleware,
    validateDataMiddleware(forgotPasswordSchema),
    authenticationController.forgotPassword,
);
authRoutes.post('/reset-password', authLimiters.resetPasswordIp.middleware, validateDataMiddleware(resetPasswordSchema), authenticationController.resetPassword);
authRoutes.post(
    '/change-password',
    authMiddleware,
    emailConfirmationMiddleware,
    authLimiters.changePasswordId.middleware,
    validateDataMiddleware(changePasswordUserSchema),
    authenticationController.changeAuthenticatedUserPassword,
);
authRoutes.post('/logout', authMiddleware, authenticationController.logout);
authRoutes.post('/logout-all-devices', authMiddleware, validateDataMiddleware(logoutAllDevicesSchema), authenticationController.revokeAllUserTokens);
authRoutes.get('/sessions', authMiddleware, emailConfirmationMiddleware, authenticationController.listActiveSessions);
authRoutes.delete('/sessions/:id', authMiddleware, emailConfirmationMiddleware, validateParamsMiddleware(idParamSchema), authenticationController.revokeSession);
authRoutes.get('/login-attempts', authMiddleware, emailConfirmationMiddleware, validateQueryMiddleware(createPaginationSchema()), authenticationController.listLoginAttempts);
