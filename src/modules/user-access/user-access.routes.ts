import { authMiddleware, authorize, emailConfirmationMiddleware } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { Router } from 'express';
import {
    setUserDeniedPermissionsDTOSchema,
    setUserDepartmentsDTOSchema,
    setUserPermissionsDTOSchema,
    userDepartmentParamsSchema,
    userPermissionParamsSchema,
} from './schemas/user-access.schemas';
import { userAccessController } from './user-access.composition';

export const userAccessRoutes = Router();

userAccessRoutes.get('/:id', authMiddleware, emailConfirmationMiddleware, authorize(['userAccess:show']), validateParamsMiddleware(idParamSchema), userAccessController.show);

userAccessRoutes.post(
    '/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(setUserPermissionsDTOSchema),
    userAccessController.create,
);
userAccessRoutes.post(
    '/:id/permissions/:permissionId',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userPermissionParamsSchema),
    userAccessController.addPermission,
);
userAccessRoutes.delete(
    '/:id/permissions/:permissionId',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userPermissionParamsSchema),
    userAccessController.removePermission,
);

userAccessRoutes.post(
    '/deny/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(setUserDeniedPermissionsDTOSchema),
    userAccessController.deny,
);
userAccessRoutes.post(
    '/deny/:id/:permissionId',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userPermissionParamsSchema),
    userAccessController.addDeniedPermission,
);
userAccessRoutes.delete(
    '/deny/:id/:permissionId',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userPermissionParamsSchema),
    userAccessController.removeDeniedPermission,
);

userAccessRoutes.put(
    '/:id/departments',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(setUserDepartmentsDTOSchema),
    userAccessController.setDepartments,
);
userAccessRoutes.post(
    '/:id/departments/:departmentId',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userDepartmentParamsSchema),
    userAccessController.addDepartment,
);
userAccessRoutes.delete(
    '/:id/departments/:departmentId',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userDepartmentParamsSchema),
    userAccessController.removeDepartment,
);
