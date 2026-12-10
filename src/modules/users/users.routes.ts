import { authMiddleware, authorize, emailConfirmationMiddleware } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { validateQueryMiddleware } from '@/common/http/middlewares/validate-query-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { env } from '@/env';
import { Router } from 'express';
import {
    confirmEmailSchema,
    registerUserSchema,
    resendConfirmationEmailSchema,
    updateOwnProfileSchema,
    updateUserSchema,
    usersListQuerySchema,
} from './schemas/users.schemas';
import { usersController } from './users.composition';
import { usersLimiters } from './users.limiters';

export const usersRoutes = Router();

usersRoutes.get('/', authMiddleware, emailConfirmationMiddleware, authorize(['users:show']), validateQueryMiddleware(usersListQuerySchema), usersController.list);
usersRoutes.get('/me', authMiddleware, emailConfirmationMiddleware, usersController.showProfile);
usersRoutes.get('/me/permission', authMiddleware, emailConfirmationMiddleware, usersController.showPermissions);
usersRoutes.patch('/me', authMiddleware, emailConfirmationMiddleware, validateDataMiddleware(updateOwnProfileSchema), usersController.updateOwnProfile);
usersRoutes.get('/:id', authMiddleware, emailConfirmationMiddleware, authorize(['users:show']), validateParamsMiddleware(idParamSchema), usersController.show);
usersRoutes.patch(
    '/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['users:update']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(updateUserSchema),
    usersController.update,
);
usersRoutes.delete('/:id', authMiddleware, emailConfirmationMiddleware, authorize(['users:delete']), validateParamsMiddleware(idParamSchema), usersController.delete);
usersRoutes.post(
    '/register',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['users:create']),
    usersLimiters.registerIp.middleware,
    validateDataMiddleware(registerUserSchema),
    usersController.registerUser,
);
usersRoutes.post('/confirm-email', usersLimiters.confirmEmailIp.middleware, validateDataMiddleware(confirmEmailSchema), usersController.confirmEmail);
usersRoutes.post(
    '/resend-confirmation-email',
    usersLimiters.resendConfirmationEmailIp.middleware,
    usersLimiters.resendConfirmationEmailAccount.middleware,
    validateDataMiddleware(resendConfirmationEmailSchema),
    usersController.resendConfirmationEmail,
);

if (env.NODE_ENV !== 'production') {
    usersRoutes.get('/test-crash', (_req, _res) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const obj: any = undefined;
        console.log(obj.propriedadeInexistente);
    });
}
