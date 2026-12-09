import { AppError } from '@/common/exceptions/AppError';
import { IUserDepartmentsRepository } from '@/modules/departments/repositories/user-departments.repository';
import { IUserPermissionsProvider } from '@/modules/user-access/providers/user-access.provider';
import { IUsersRepository } from '../users/repositories/users.repository';
import { SafeUserWith, toSafeUser, User } from '../users/types/users.types';
import { IUserDeniedPermissionsRepository } from './repositories/user-denied-permissions.repository';
import { IUserPermissionsRepository } from './repositories/user-permissions.repository';
import { UserAccessOverview } from './types/user-access.types';

export class UserAccessService {
    constructor(
        private readonly usersRepository: IUsersRepository,
        private readonly userPermissionsRepository: IUserPermissionsRepository,
        private readonly userDeniedPermissionsRepository: IUserDeniedPermissionsRepository,
        private readonly userPermissionsProvider: IUserPermissionsProvider,
        private readonly userDepartmentsRepository?: IUserDepartmentsRepository,
    ) {}

    private async assertCanManageTarget(targetUser: User, actorId?: string): Promise<void> {
        if (!actorId) {
            return;
        }

        const isActorSuperAdmin = await this.usersRepository.isUserSuperAdmin(actorId);

        if (actorId === targetUser.id && !isActorSuperAdmin) {
            throw new AppError('Você não pode alterar suas próprias permissões ou departamentos.', 403);
        }

        if (targetUser.isSuperUser && !isActorSuperAdmin) {
            throw new AppError('Acesso negado. Apenas Super Admins podem gerenciar acessos de um Super Admin.', 403);
        }
    }

    private async assertActorHasPermissions(permissionIds: string[], actorId?: string): Promise<void> {
        if (!actorId || permissionIds.length === 0) {
            return;
        }

        const actorPermissions = await this.userPermissionsProvider.getPermissions(actorId);
        if (actorPermissions.includes('*')) {
            return;
        }

        const requestedCodes = await this.userPermissionsRepository.getPermissionCodesByIds(permissionIds);
        const hasAllPermissions = requestedCodes.every((code) => actorPermissions.includes(code));
        if (!hasAllPermissions) {
            throw new AppError('Você não pode conceder ou gerenciar permissões que você não possui.', 403);
        }
    }

    private async assertActorHasDepartmentPermissions(departmentIds: string[], actorId?: string): Promise<void> {
        if (!actorId || departmentIds.length === 0) {
            return;
        }

        const actorPermissions = await this.userPermissionsProvider.getPermissions(actorId);
        if (actorPermissions.includes('*')) {
            return;
        }

        const deptPermissionCodes = await this.usersRepository.getDepartmentsPermissionCodes(departmentIds);
        const hasAllPermissions = deptPermissionCodes.every((code) => actorPermissions.includes(code));
        if (!hasAllPermissions) {
            throw new AppError('Você não pode vincular departamentos que concedam permissões que você não possui.', 403);
        }
    }

    async getUserAccess(id: string): Promise<UserAccessOverview> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        const [departments, directPermissions, departmentPermissions, deniedPermissions, effectivePermissions] = await Promise.all([
            this.userDepartmentsRepository ? this.userDepartmentsRepository.getDepartmentsByUserId(id) : Promise.resolve([]),
            this.userPermissionsRepository.getDirectPermissionsByUserId(id),
            this.userPermissionsRepository.getDepartmentPermissionsByUserId(id),
            this.userDeniedPermissionsRepository.getRawDeniedPermissions(id),
            this.userPermissionsRepository.getPermissionsByUserId(id),
        ]);

        return {
            user: toSafeUser(user),
            isSuperUser: user.isSuperUser,
            departments,
            directPermissions,
            departmentPermissions,
            deniedPermissions,
            effectivePermissions,
        };
    }

    async setUserPermissions(id: string, permissions: string[], grantedById?: string): Promise<SafeUserWith<'permissions'>> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, grantedById);

        // 🛡️ Se o array não for vazio, valida se os IDs existem. Se for vazio, passa direto (revogação total).
        if (permissions.length > 0) {
            const permissionsExist = await this.userPermissionsRepository.checkPermissionsExist(permissions);
            if (!permissionsExist) {
                throw new AppError('Um ou mais IDs de permissão informados são inválidos ou não existem.', 400);
            }

            await this.assertActorHasPermissions(permissions, grantedById);
        }

        // Insere as permissões do usuário e invalida as permissões anteriores
        const userWithPermissions = await this.userPermissionsRepository.setPermissions(id, permissions, grantedById);
        await this.userPermissionsProvider.invalidatePermissions(id);

        return toSafeUser(userWithPermissions);
    }

    async addUserPermission(id: string, permissionId: string, grantedById?: string): Promise<SafeUserWith<'permissions'>> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, grantedById);

        const exists = await this.userPermissionsRepository.checkPermissionsExist([permissionId]);
        if (!exists) {
            throw new AppError('Permissão informada é inválida ou não existe.', 400);
        }

        await this.assertActorHasPermissions([permissionId], grantedById);

        await this.userPermissionsRepository.addPermission(id, permissionId, grantedById);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const userPermissions = await this.userPermissionsRepository.getPermissionsByUserId(id);
        return { ...toSafeUser(user), permissions: userPermissions };
    }

    async removeUserPermission(id: string, permissionId: string, actorId?: string): Promise<SafeUserWith<'permissions'>> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, actorId);

        await this.userPermissionsRepository.removePermission(id, permissionId);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const userPermissions = await this.userPermissionsRepository.getPermissionsByUserId(id);
        return { ...toSafeUser(user), permissions: userPermissions };
    }

    async setUserDeniedPermissions(id: string, permissions: string[], deniedById?: string): Promise<SafeUserWith<'permissions'>> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, deniedById);

        // 🛡️ Se o array não for vazio, valida se os IDs existem. Se for vazio, passa direto (revogação total).
        if (permissions.length > 0) {
            const permissionsExist = await this.userDeniedPermissionsRepository.checkPermissionsExist(permissions);
            if (!permissionsExist) {
                throw new AppError('Um ou mais IDs de permissão informados são inválidos ou não existem.', 400);
            }

            await this.assertActorHasPermissions(permissions, deniedById);
        }

        // Insere as permissões negadas do usuário, invalida o cache e retorna a nova lista de permissões efetivas
        await this.userDeniedPermissionsRepository.setDeniedPermissions(id, permissions, deniedById);
        await this.userPermissionsProvider.invalidatePermissions(id);
        const userPermissions = await this.userPermissionsRepository.getPermissionsByUserId(id);

        return { ...toSafeUser(user), permissions: userPermissions };
    }

    async addUserDeniedPermission(id: string, permissionId: string, deniedById?: string): Promise<SafeUserWith<'permissions'>> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, deniedById);

        const exists = await this.userDeniedPermissionsRepository.checkPermissionsExist([permissionId]);
        if (!exists) {
            throw new AppError('Permissão informada é inválida ou não existe.', 400);
        }

        await this.assertActorHasPermissions([permissionId], deniedById);

        await this.userDeniedPermissionsRepository.addDeniedPermission(id, permissionId, deniedById);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const userPermissions = await this.userPermissionsRepository.getPermissionsByUserId(id);
        return { ...toSafeUser(user), permissions: userPermissions };
    }

    async removeUserDeniedPermission(id: string, permissionId: string, actorId?: string): Promise<SafeUserWith<'permissions'>> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, actorId);

        await this.userDeniedPermissionsRepository.removeBlockedPermission(id, permissionId);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const userPermissions = await this.userPermissionsRepository.getPermissionsByUserId(id);
        return { ...toSafeUser(user), permissions: userPermissions };
    }

    async setUserDepartments(id: string, departmentIds: string[], grantedById?: string): Promise<SafeUserWith<'departments' | 'permissions'>> {
        if (!this.userDepartmentsRepository) {
            throw new AppError('Repositório de departamentos de usuário não configurado.', 500);
        }

        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, grantedById);

        if (departmentIds.length > 0) {
            const departmentsExist = await this.usersRepository.checkDepartmentsExist(departmentIds);
            if (!departmentsExist) {
                throw new AppError('Um ou mais IDs de departamentos informados são inválidos ou não existem.', 400);
            }

            await this.assertActorHasDepartmentPermissions(departmentIds, grantedById);
        }

        await this.userDepartmentsRepository.setDepartments(id, departmentIds, grantedById);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const [departments, permissions] = await Promise.all([
            this.userDepartmentsRepository.getDepartmentsByUserId(id),
            this.userPermissionsRepository.getPermissionsByUserId(id),
        ]);

        return { ...toSafeUser(user), departments, permissions };
    }

    async addUserDepartment(id: string, departmentId: string, grantedById?: string): Promise<SafeUserWith<'departments' | 'permissions'>> {
        if (!this.userDepartmentsRepository) {
            throw new AppError('Repositório de departamentos de usuário não configurado.', 500);
        }

        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, grantedById);

        const exists = await this.usersRepository.checkDepartmentsExist([departmentId]);
        if (!exists) {
            throw new AppError('Departamento informado é inválido ou não existe.', 400);
        }

        await this.assertActorHasDepartmentPermissions([departmentId], grantedById);

        await this.userDepartmentsRepository.setDepartment(id, departmentId, grantedById);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const [departments, permissions] = await Promise.all([
            this.userDepartmentsRepository.getDepartmentsByUserId(id),
            this.userPermissionsRepository.getPermissionsByUserId(id),
        ]);

        return { ...toSafeUser(user), departments, permissions };
    }

    async removeUserDepartment(id: string, departmentId: string, actorId?: string): Promise<SafeUserWith<'departments' | 'permissions'>> {
        if (!this.userDepartmentsRepository) {
            throw new AppError('Repositório de departamentos de usuário não configurado.', 500);
        }

        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, actorId);

        await this.userDepartmentsRepository.removeDepartment(id, departmentId);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const [departments, permissions] = await Promise.all([
            this.userDepartmentsRepository.getDepartmentsByUserId(id),
            this.userPermissionsRepository.getPermissionsByUserId(id),
        ]);

        return { ...toSafeUser(user), departments, permissions };
    }
}
