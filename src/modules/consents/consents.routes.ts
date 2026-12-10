import { authMiddleware, authorize, emailConfirmationMiddleware } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { Router } from 'express';
import { consentsController } from './consents.composition';
import { consentsLimiters } from './consents.limiters';
import { consentTypeParamSchema, registerConsentSchema } from './schemas/consents.schemas';

export const consentsRoutes = Router();

consentsRoutes.get('/me', authMiddleware, emailConfirmationMiddleware, consentsController.listMine);
consentsRoutes.post(
    '/me',
    authMiddleware,
    emailConfirmationMiddleware,
    consentsLimiters.writeUser.middleware,
    validateDataMiddleware(registerConsentSchema),
    consentsController.register,
);
consentsRoutes.delete(
    '/me/:type',
    authMiddleware,
    emailConfirmationMiddleware,
    consentsLimiters.writeUser.middleware,
    validateParamsMiddleware(consentTypeParamSchema),
    consentsController.revoke,
);
consentsRoutes.get('/users/:id', authMiddleware, emailConfirmationMiddleware, authorize(['users:show']), validateParamsMiddleware(idParamSchema), consentsController.listByUser);
