import { AppError } from '@/common/exceptions/AppError';
import { IUserPermissionsProvider } from '@/modules/user-access/providers/user-access.provider';
import { IDepartmentsRepository } from './repositories/departments.repository';
import { CreateDepartmentDTO, DepartmentsFilters, DepartmentWithPermissions, UpdateDepartmentDTO } from './types/departments.types';

export class DepartmentsService {
    constructor(
        private readonly departmentsRepository: IDepartmentsRepository,
        private readonly userPermissionsProvider: IUserPermissionsProvider,
    ) {}

    async list<T extends boolean>(page: number, limit: number, withPermissions?: T, filters?: DepartmentsFilters) {
        // O TypeScript sabe exatamente se departments será Department[] ou DepartmentWithPermissions[]
        const { departments, total } = await this.departmentsRepository.findMany(page, limit, withPermissions, filters);

        const totalPages = Math.ceil(total / limit) || 1;

        return {
            departments,
            meta: {
                page,
                limit,
                total,
                totalPages,
            },
        };
    }

    async show(id: string): Promise<DepartmentWithPermissions> {
        const permission = await this.departmentsRepository.findById(id, true);
        if (!permission) {
            throw new AppError('Departamento não encontrado em nossa base de dados.', 404);
        }

        return permission;
    }

    private async assertActorHasPermissions(permissionIds: string[], actorId?: string): Promise<void> {
        if (!actorId || permissionIds.length === 0) {
            return;
        }

        const actorPermissions = await this.userPermissionsProvider.getPermissions(actorId);
        if (actorPermissions.includes('*')) {
            return;
        }

        const requestedCodes = await this.departmentsRepository.getPermissionCodesByIds(permissionIds);
        const hasAllPermissions = requestedCodes.every((code) => actorPermissions.includes(code));
        if (!hasAllPermissions) {
            throw new AppError('Você não pode conceder ou gerenciar permissões que você não possui.', 403);
        }
    }

    async create(data: CreateDepartmentDTO, actorId?: string): Promise<DepartmentWithPermissions> {
        const department = await this.departmentsRepository.findByName(data.name);
        if (department) {
            throw new AppError('Já existe um departamento vinculado a esse nome.', 409);
        }

        // 🛡️ Valida se todas as permissões informadas realmente existem no banco e se o ator as possui
        if (data.permissions && data.permissions.length > 0) {
            const uniquePermissions = [...new Set(data.permissions)];
            const permissionsExist = await this.departmentsRepository.checkPermissionsExist(uniquePermissions);
            if (!permissionsExist) {
                throw new AppError('Um ou mais IDs de permissão informados são inválidos ou não existem.', 400);
            }

            await this.assertActorHasPermissions(uniquePermissions, actorId);
        }

        const createdDepartment = await this.departmentsRepository.create(data);
        if (!createdDepartment) {
            throw new AppError('Ocorreu algum problema durante a criação do departamento.', 500);
        }

        return createdDepartment;
    }

    async update(id: string, data: UpdateDepartmentDTO, actorId?: string): Promise<DepartmentWithPermissions> {
        if (Object.keys(data).length === 0) {
            throw new AppError('Nenhum campo foi enviado para atualização.', 400);
        }

        const department = await this.departmentsRepository.findById(id, true);
        if (!department) {
            throw new AppError('Departamento não encontrado em nossa base de dados.', 404);
        }

        const hasBasicDataChanges = Object.entries(data).some(([key, value]) => {
            if (key === 'permissions') return false;
            return department[key as keyof typeof department] !== value;
        });

        let hasPermissionChanges = false;
        if (data.permissions) {
            const uniqueIncomingIds = [...new Set(data.permissions)];

            // 🛡️ Valida se as permissões enviadas existem antes de processar a comparação
            if (uniqueIncomingIds.length > 0) {
                const permissionsExist = await this.departmentsRepository.checkPermissionsExist(uniqueIncomingIds);
                if (!permissionsExist) {
                    throw new AppError('Um ou mais IDs de permissão informados são inválidos ou não existem.', 400);
                }
            }

            const currentPermissionIds = department.permissions?.map((p) => p.id) || [];
            const currentSet = new Set(currentPermissionIds);
            const incomingSet = new Set(uniqueIncomingIds);

            const changedPermissionIds = [
                ...uniqueIncomingIds.filter((permId) => !currentSet.has(permId)),
                ...currentPermissionIds.filter((permId) => !incomingSet.has(permId)),
            ];

            hasPermissionChanges = changedPermissionIds.length > 0;

            if (hasPermissionChanges) {
                await this.assertActorHasPermissions(changedPermissionIds, actorId);
            }
        }

        if (!hasBasicDataChanges && !hasPermissionChanges) {
            return department;
        }

        if (data.name && data.name !== department.name) {
            const nameExists = await this.departmentsRepository.findByName(data.name);
            if (nameExists) {
                throw new AppError('Já existe outro departamento vinculado a esse nome.', 409);
            }
        }

        const updatedDepartment = await this.departmentsRepository.update(id, data);
        if (hasPermissionChanges) {
            await this.userPermissionsProvider.invalidatePermissionsByDepartment(id);
        }

        if (!updatedDepartment) {
            throw new AppError('Ocorreu algum problema durante a atualização do departamento.', 500);
        }

        return updatedDepartment;
    }

    async delete(id: string): Promise<void> {
        const permission = await this.departmentsRepository.findById(id);
        if (!permission) {
            throw new AppError('Departamento não encontrado em nossa base de dados.', 404);
        }

        const affectedUserIds = await this.userPermissionsProvider.getAffectedUserIdsByDepartment(id);
        await this.departmentsRepository.delete(id);
        await this.userPermissionsProvider.invalidatePermissionsForUsers(affectedUserIds);
    }
}
