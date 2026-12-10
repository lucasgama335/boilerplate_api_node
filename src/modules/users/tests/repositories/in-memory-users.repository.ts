import { IUsersRepository } from '../../repositories/users.repository';
import { CreateUserDTO, UpdateUserDTO, User, UsersFilters, UsersFindManyResponse } from '../../types/users.types';

export class InMemoryUsersRepository implements IUsersRepository {
    public items: User[] = [];
    public validDepartmentIds: Set<string> = new Set();

    // Auxiliares para simular vínculos e permissões de departamentos nos testes
    public userDepartmentsMap: Map<string, string[]> = new Map();
    public departmentPermissionCodesMap: Map<string, string[]> = new Map();

    async checkDepartmentsExist(ids: string[]): Promise<boolean> {
        if (!ids || ids.length === 0) return true;
        return ids.every((id) => this.validDepartmentIds.has(id));
    }

    async getDepartmentsPermissionCodes(departmentIds: string[]): Promise<string[]> {
        const codes = departmentIds.flatMap((id) => this.departmentPermissionCodesMap.get(id) ?? []);
        return [...new Set(codes)];
    }

    async findMany(page: number, limit: number, filters?: UsersFilters): Promise<UsersFindManyResponse> {
        let filtered = [...this.items];

        if (filters?.search) {
            const term = filters.search.toLowerCase();
            filtered = filtered.filter((u) => u.firstName.toLowerCase().includes(term) || u.lastName.toLowerCase().includes(term) || u.email.toLowerCase().includes(term));
        }
        if (typeof filters?.isEmailConfirmed === 'boolean') {
            filtered = filtered.filter((u) => u.isEmailConfirmed === filters.isEmailConfirmed);
        }
        if (filters?.startDate) {
            filtered = filtered.filter((u) => u.createdAt >= filters.startDate!);
        }
        if (filters?.endDate) {
            filtered = filtered.filter((u) => u.createdAt <= filters.endDate!);
        }

        filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

        const offset = (page - 1) * limit;
        return {
            users: filtered.slice(offset, offset + limit),
            total: filtered.length,
        };
    }

    async findByEmail(email: string): Promise<User | null> {
        return this.items.find((u) => u.email === email) || null;
    }

    async findById(id: string): Promise<User | null> {
        return this.items.find((u) => u.id === id) || null;
    }

    // 👇 O Create agora retorna apenas a entidade User limpa, igual ao Drizzle
    async create(data: CreateUserDTO, _grantedById?: string): Promise<User> {
        const { departments: departmentsList, ...userData } = data;

        const newUser: User = {
            id: `user-${Math.random().toString(36).substring(2, 9)}`,
            isSuperUser: false,
            isEmailConfirmed: false,
            tokensRevokedAt: null,
            lastLoginAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...userData,
            phone: userData.phone ?? null,
            totpSecret: userData.totpSecret ?? null,
            isTwoFactorEnabled: userData.isTwoFactorEnabled ?? false,
        };

        this.items.push(newUser);

        if (departmentsList && departmentsList.length > 0) {
            this.userDepartmentsMap.set(newUser.id, [...new Set(departmentsList)]);
        }

        return newUser;
    }

    async update(userId: string, data: UpdateUserDTO): Promise<User | null> {
        const index = this.items.findIndex((u) => u.id === userId);
        if (index === -1) return null;

        this.items[index] = {
            ...this.items[index],
            ...data,
            updatedAt: new Date(),
        };
        return this.items[index];
    }

    async delete(userId: string): Promise<void> {
        this.items = this.items.filter((u) => u.id !== userId);
        this.userDepartmentsMap.delete(userId);
    }

    async isUserSuperAdmin(userId: string): Promise<boolean> {
        return this.items.find((u) => u.id === userId)?.isSuperUser || false;
    }

    async getTokensRevokedAt(userId: string): Promise<Date | null> {
        return this.items.find((u) => u.id === userId)?.tokensRevokedAt || null;
    }

    async setTokensRevokedAt(userId: string, date: Date): Promise<void> {
        const user = this.items.find((u) => u.id === userId);
        if (user) user.tokensRevokedAt = date;
    }

    async updatePassword(userId: string, newPassword: string, isEmailConfirmed?: boolean): Promise<User> {
        const userIndex = this.items.findIndex((u) => u.id === userId);
        if (userIndex !== -1) {
            this.items[userIndex].passwordHash = newPassword;
            if (!isEmailConfirmed) this.items[userIndex].isEmailConfirmed = true;
        }
        return this.items[userIndex];
    }

    async updateLastLogin(userId: string, date: Date): Promise<void> {
        const user = this.items.find((u) => u.id === userId);
        if (user) user.lastLoginAt = date;
    }

    async confirmEmail(userId: string): Promise<void> {
        const user = this.items.find((u) => u.id === userId);
        if (user) {
            user.isEmailConfirmed = true;
            user.updatedAt = new Date();
        }
    }

    async updateTwoFactor(userId: string, totpSecret: string | null, isTwoFactorEnabled: boolean): Promise<User> {
        const index = this.items.findIndex((u) => u.id === userId);
        const updated: User = {
            ...this.items[index],
            totpSecret,
            isTwoFactorEnabled,
            updatedAt: new Date(),
        };
        this.items[index] = updated;
        return updated;
    }

    async transaction<T>(fn: (db: Parameters<Parameters<import('@/database').DatabaseType['transaction']>[0]>[0]) => Promise<T>): Promise<T> {
        return fn(undefined as unknown as Parameters<Parameters<import('@/database').DatabaseType['transaction']>[0]>[0]);
    }
}
