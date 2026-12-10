import { authMiddleware, authorize, emailConfirmationMiddleware } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { validateQueryMiddleware } from '@/common/http/middlewares/validate-query-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { Router } from 'express';
import { departmentsController } from './departments.composition';
import { departmentsCreateSchema, departmentsListQuerySchema, departmentsUpdateSchema } from './schemas/departments.schemas';

export const departmentsRoutes = Router();

departmentsRoutes.get(
    '/',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['departments:show']),
    validateQueryMiddleware(departmentsListQuerySchema),
    departmentsController.list,
);
departmentsRoutes.get(
    '/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['departments:show']),
    validateParamsMiddleware(idParamSchema),
    departmentsController.show,
);
departmentsRoutes.post(
    '/',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['departments:create']),
    validateDataMiddleware(departmentsCreateSchema),
    departmentsController.create,
);
departmentsRoutes.patch(
    '/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['departments:update']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(departmentsUpdateSchema),
    departmentsController.update,
);
departmentsRoutes.delete(
    '/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['departments:delete']),
    validateParamsMiddleware(idParamSchema),
    departmentsController.delete,
);
