/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from '@/common/exceptions/AppError';
import { InMemoryUserDepartmentsRepository } from '@/modules/departments/tests/repositories/in-memory-user-departments.repository';
import { IUserPermissionsProvider } from '@/modules/user-access/providers/user-access.provider';
import { makeCreateUser } from '@/modules/users/tests/factories/users.factory';
import { InMemoryUsersRepository } from '@/modules/users/tests/repositories/in-memory-users.repository';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserAccessService } from '../user-access.service';
import { InMemoryUserDeniedPermissionsRepository } from './repositories/in-memory-user-denied-permissions.repository';
import { InMemoryUserPermissionsRepository } from './repositories/in-memory-user-permissions.repository';

describe('[UNIT TEST]: Módulo de User Access - Service', () => {
    let usersRepository: InMemoryUsersRepository;
    let userPermissionsRepository: InMemoryUserPermissionsRepository;
    let userDeniedPermissionsRepository: InMemoryUserDeniedPermissionsRepository;
    let userDepartmentsRepository: InMemoryUserDepartmentsRepository;
    let mockUserPermissionsProvider: IUserPermissionsProvider;

    let userAccessService: UserAccessService;

    beforeEach(() => {
        usersRepository = new InMemoryUsersRepository();
        userPermissionsRepository = new InMemoryUserPermissionsRepository();
        userDeniedPermissionsRepository = new InMemoryUserDeniedPermissionsRepository();
        userDepartmentsRepository = new InMemoryUserDepartmentsRepository();

        userPermissionsRepository.userDeniedPermissionsMap = userDeniedPermissionsRepository.userDeniedPermissionsMap;
        userPermissionsRepository.userDepartmentsMap = userDepartmentsRepository.userDepartmentsMap;

        mockUserPermissionsProvider = {
            invalidatePermissions: vi.fn(),
            invalidatePermissionsForUsers: vi.fn(),
            getAffectedUserIdsByDepartment: vi.fn(),
            getAffectedUserIdsByPermission: vi.fn(),
            getPermissions: vi.fn().mockResolvedValue(['*']),
            invalidatePermissionsByDepartment: vi.fn(),
            invalidatePermissionsByPermission: vi.fn(),
        };

        userAccessService = new UserAccessService(
            usersRepository,
            userPermissionsRepository,
            userDeniedPermissionsRepository,
            mockUserPermissionsProvider,
            userDepartmentsRepository,
        );
    });

    describe('[method]: #getUserAccess', () => {
        it('deve lançar AppError 404 se o usuário não existir', async () => {
            await expect(userAccessService.getUserAccess('id-inexistente')).rejects.toMatchObject({
                statusCode: 404,
            });
        });

        it('deve retornar a visão completa de acessos (diretas, de departamento, negadas e efetivas)', async () => {
            const user = await usersRepository.create(makeCreateUser());
            userPermissionsRepository.users.push(user as any);

            const perm1 = { id: 'perm-1', code: 'users:show', description: 'Ver', createdAt: new Date(), updatedAt: new Date() };
            const perm2 = { id: 'perm-2', code: 'users:create', description: 'Criar', createdAt: new Date(), updatedAt: new Date() };
            const perm3 = { id: 'perm-3', code: 'users:delete', description: 'Deletar', createdAt: new Date(), updatedAt: new Date() };
            userPermissionsRepository.permissions.push(perm1, perm2, perm3);
            userDeniedPermissionsRepository.permissions.push(perm1, perm2, perm3);

            userPermissionsRepository.userPermissionsMap.set(user.id, ['perm-1']);
            userDepartmentsRepository.userDepartmentsMap.set(user.id, ['dep-1']);
            userPermissionsRepository.departmentPermissionsMap.set('dep-1', ['perm-2', 'perm-3']);
            userDeniedPermissionsRepository.userDeniedPermissionsMap.set(user.id, ['perm-3']);

            const overview = await userAccessService.getUserAccess(user.id);

            expect(overview.user).not.toHaveProperty('passwordHash');
            expect(overview.departments).toHaveLength(1);
            expect(overview.directPermissions.map((p) => p.id)).toEqual(['perm-1']);
            expect(overview.departmentPermissions.map((p) => p.id)).toEqual(['perm-2', 'perm-3']);
            expect(overview.deniedPermissions.map((p) => p.id)).toEqual(['perm-3']);
            expect(overview.effectivePermissions.map((p) => p.id)).toEqual(['perm-1', 'perm-2']);
        });
    });

    describe('[method]: #setUserPermissions', () => {
        it('deve lançar AppError 404 se o usuário não for encontrado no banco de dados', async () => {
            await expect(userAccessService.setUserPermissions('id-inexistente', ['perm-1'])).rejects.toBeInstanceOf(AppError);
            await expect(userAccessService.setUserPermissions('id-inexistente', ['perm-1'])).rejects.toMatchObject({
                statusCode: 404,
                message: 'Usuário não encontrado na base de dados',
            });
        });

        it('deve lançar AppError 400 se algum ID de permissão enviado não existir no banco de dados', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            userPermissionsRepository.permissions.push({
                id: 'perm-valida-123',
                code: 'users:manage',
                description: 'Manage users',
                createdAt: new Date(),
                updatedAt: new Date(),
            });

            await expect(userAccessService.setUserPermissions(createdUser.id, ['perm-valida-123', 'perm-invalida-999'])).rejects.toMatchObject({
                statusCode: 400,
                message: 'Um ou mais IDs de permissão informados são inválidos ou não existem.',
            });
        });

        it('deve atribuir as permissões com sucesso, invalidar o cache e retornar os dados sanitizados', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());
            userPermissionsRepository.users.push(createdUser as any);

            userPermissionsRepository.permissions.push(
                { id: 'perm-1', code: 'users:read', description: 'Ver usuários', createdAt: new Date(), updatedAt: new Date() },
                { id: 'perm-2', code: 'users:write', description: 'Criar usuários', createdAt: new Date(), updatedAt: new Date() },
            );

            const grantedById = 'admin-123';
            const result = await userAccessService.setUserPermissions(createdUser.id, ['perm-1', 'perm-2'], grantedById);

            expect(result).toHaveProperty('id', createdUser.id);
            expect(result).not.toHaveProperty('passwordHash');
            expect(result.permissions).toHaveLength(2);
            expect(result.permissions[0].code).toBe('users:read');

            const savedPerms = await userPermissionsRepository.getPermissionsByUserId(createdUser.id);
            expect(savedPerms.map((p) => p.id)).toEqual(['perm-1', 'perm-2']);
            expect(mockUserPermissionsProvider.invalidatePermissions).toHaveBeenCalledWith(createdUser.id);
        });

        it('🔒 anti-escalação: deve bloquear não-super-admin de alterar suas próprias permissões', async () => {
            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            userPermissionsRepository.permissions.push({ id: 'perm-1', code: 'users:read', description: 'Ver', createdAt: new Date(), updatedAt: new Date() });

            await expect(userAccessService.setUserPermissions(actor.id, ['perm-1'], actor.id)).rejects.toMatchObject({
                statusCode: 403,
            });
        });

        it('🔒 anti-escalação: deve bloquear não-super-admin de conceder permissão que ele mesmo não possui', async () => {
            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            const target = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            userPermissionsRepository.permissions.push({ id: 'perm-secret', code: 'permissions:delete', description: 'Deletar', createdAt: new Date(), updatedAt: new Date() });
            vi.spyOn(mockUserPermissionsProvider, 'getPermissions').mockResolvedValue(['userAccess:manage']);

            await expect(userAccessService.setUserPermissions(target.id, ['perm-secret'], actor.id)).rejects.toMatchObject({
                statusCode: 403,
            });
        });

        it('🔒 anti-escalação: deve bloquear não-super-admin de alterar acessos de um Super Admin', async () => {
            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            const superAdmin = await usersRepository.create(makeCreateUser({ isSuperUser: true }));

            await expect(userAccessService.setUserPermissions(superAdmin.id, [], actor.id)).rejects.toMatchObject({
                statusCode: 403,
            });
        });
    });

    describe('[methods]: #addUserPermission & #removeUserPermission', () => {
        it('deve adicionar e remover uma única permissão com invalidação de cache', async () => {
            const target = await usersRepository.create(makeCreateUser());
            userPermissionsRepository.users.push(target as any);
            userPermissionsRepository.permissions.push({ id: 'perm-1', code: 'users:read', description: 'Ver', createdAt: new Date(), updatedAt: new Date() });

            const added = await userAccessService.addUserPermission(target.id, 'perm-1', 'super-admin');
            expect(added.permissions.map((p) => p.id)).toEqual(['perm-1']);

            const removed = await userAccessService.removeUserPermission(target.id, 'perm-1', 'super-admin');
            expect(removed.permissions).toHaveLength(0);
            expect(mockUserPermissionsProvider.invalidatePermissions).toHaveBeenCalledTimes(2);
        });
    });

    describe('[method]: #setUserDeniedPermissions', () => {
        it('deve lançar AppError 404 se o usuário não for encontrado no banco de dados', async () => {
            await expect(userAccessService.setUserDeniedPermissions('id-inexistente', ['perm-1'])).rejects.toBeInstanceOf(AppError);
            await expect(userAccessService.setUserDeniedPermissions('id-inexistente', ['perm-1'])).rejects.toMatchObject({
                statusCode: 404,
                message: 'Usuário não encontrado na base de dados',
            });
        });

        it('deve lançar AppError 400 se algum ID de permissão enviado não existir no banco de dados', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            userDeniedPermissionsRepository.permissions.push({
                id: 'perm-valida-123',
                code: 'departments:delete',
                description: 'Deletar departamento',
                createdAt: new Date(),
                updatedAt: new Date(),
            });

            await expect(userAccessService.setUserDeniedPermissions(createdUser.id, ['perm-valida-123', 'perm-invalida-999'])).rejects.toMatchObject({
                statusCode: 400,
                message: 'Um ou mais IDs de permissão informados são inválidos ou não existem.',
            });
        });

        it('deve atribuir as permissões negadas com sucesso, invalidar o cache e retornar as permissões filtradas (Permitidas - Negadas)', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());
            userPermissionsRepository.users.push(createdUser as any);

            const perm1 = { id: 'perm-1', code: 'users:read', description: 'Ver usuários', createdAt: new Date(), updatedAt: new Date() };
            const perm2 = { id: 'perm-2', code: 'users:write', description: 'Criar usuários', createdAt: new Date(), updatedAt: new Date() };

            userPermissionsRepository.permissions.push(perm1, perm2);
            userDeniedPermissionsRepository.permissions.push(perm1, perm2);
            userPermissionsRepository.userPermissionsMap.set(createdUser.id, ['perm-1', 'perm-2']);

            const deniedById = 'admin-123';
            const result = await userAccessService.setUserDeniedPermissions(createdUser.id, ['perm-2'], deniedById);

            expect(result).toHaveProperty('id', createdUser.id);
            expect(result).not.toHaveProperty('passwordHash');
            expect(result.permissions).toHaveLength(1);
            expect(result.permissions[0].code).toBe('users:read');

            const savedDeniedPerms = userDeniedPermissionsRepository.userDeniedPermissionsMap.get(createdUser.id);
            expect(savedDeniedPerms).toEqual(['perm-2']);
            expect(mockUserPermissionsProvider.invalidatePermissions).toHaveBeenCalledWith(createdUser.id);
        });
    });

    describe('[methods]: #setUserDepartments, #addUserDepartment & #removeUserDepartment', () => {
        it('deve substituir, adicionar e remover departamentos do usuário invalidando cache', async () => {
            const target = await usersRepository.create(makeCreateUser());
            userPermissionsRepository.users.push(target as any);
            usersRepository.validDepartmentIds = new Set(['dep-1', 'dep-2']);

            const setResult = await userAccessService.setUserDepartments(target.id, ['dep-1'], 'super-admin');
            expect(setResult.departments.map((d) => d.id)).toEqual(['dep-1']);

            const addResult = await userAccessService.addUserDepartment(target.id, 'dep-2', 'super-admin');
            expect(addResult.departments.map((d) => d.id)).toEqual(['dep-1', 'dep-2']);

            const removeResult = await userAccessService.removeUserDepartment(target.id, 'dep-1', 'super-admin');
            expect(removeResult.departments.map((d) => d.id)).toEqual(['dep-2']);
            expect(mockUserPermissionsProvider.invalidatePermissions).toHaveBeenCalledTimes(3);
        });

        it('🔒 anti-escalação: deve bloquear vínculo de departamento que concede permissão que o ator não possui', async () => {
            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            const target = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            usersRepository.validDepartmentIds = new Set(['dep-admin']);
            usersRepository.departmentPermissionCodesMap.set('dep-admin', ['permissions:delete']);
            vi.spyOn(mockUserPermissionsProvider, 'getPermissions').mockResolvedValue(['userAccess:manage']);

            await expect(userAccessService.setUserDepartments(target.id, ['dep-admin'], actor.id)).rejects.toMatchObject({
                statusCode: 403,
            });
        });
    });
});
