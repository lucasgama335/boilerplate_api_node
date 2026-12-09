import { authMiddleware, authorize } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { validateQueryMiddleware } from '@/common/http/middlewares/validate-query-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { Router } from 'express';
import { permissionsController } from './permissions.composition';
import { permissionsCreateSchema, permissionsListQuerySchema, permissionsUpdateSchema } from './schemas/permissions.schemas';

export const permissionsRoutes = Router();

permissionsRoutes.get('/', authMiddleware, authorize(['permissions:show']), validateQueryMiddleware(permissionsListQuerySchema), permissionsController.list);
permissionsRoutes.get('/:id', authMiddleware, authorize(['permissions:show']), validateParamsMiddleware(idParamSchema), permissionsController.show);
permissionsRoutes.post('/', authMiddleware, authorize(['permissions:create']), validateDataMiddleware(permissionsCreateSchema), permissionsController.create);
permissionsRoutes.patch(
    '/:id',
    authMiddleware,
    authorize(['permissions:update']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(permissionsUpdateSchema),
    permissionsController.update,
);
permissionsRoutes.delete('/:id', authMiddleware, authorize(['permissions:delete']), validateParamsMiddleware(idParamSchema), permissionsController.delete);
