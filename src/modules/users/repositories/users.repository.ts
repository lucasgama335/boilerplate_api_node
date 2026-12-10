import { DatabaseType, TransactionClient } from '@/database';
import { departmentPermissions, departments, permissions, userDepartments, users } from '@/database/schema';
import { and, count, desc, eq, gte, ilike, inArray, lte, or } from 'drizzle-orm';
import { CreateUserDTO, UpdateUserDTO, User, UsersFilters, UsersFindManyResponse } from '../types/users.types';

export interface IUsersRepository {
    checkDepartmentsExist(ids: string[]): Promise<boolean>;
    getDepartmentsPermissionCodes(departmentIds: string[]): Promise<string[]>;

    findMany(page: number, limit: number, filters?: UsersFilters): Promise<UsersFindManyResponse>;
    findByEmail(email: string): Promise<User | null>;
    findById(id: string): Promise<User | null>;

    create(data: CreateUserDTO, grantedById?: string): Promise<User>;
    update(userId: string, data: UpdateUserDTO): Promise<User | null>;
    delete(userId: string): Promise<void>;

    isUserSuperAdmin(userId: string): Promise<boolean>;

    getTokensRevokedAt(userId: string): Promise<Date | null>;
    setTokensRevokedAt(userId: string, now: Date): Promise<void>;

    updatePassword(userId: string, newPassword: string, isEmailConfirmed?: boolean): Promise<User>;
    updateLastLogin(userId: string, date: Date): Promise<void>;
    confirmEmail(userId: string): Promise<void>;

    updateTwoFactor(userId: string, totpSecret: string | null, isTwoFactorEnabled: boolean, db?: TransactionClient): Promise<User>;
    transaction<T>(fn: (db: TransactionClient) => Promise<T>): Promise<T>;
}

export class DrizzleUsersRepository implements IUsersRepository {
    constructor(private readonly db: DatabaseType) {}

    async checkDepartmentsExist(ids: string[]): Promise<boolean> {
        if (!ids || ids.length === 0) {
            return true;
        }

        const uniqueIds = [...new Set(ids)];
        const found = await this.db.select({ id: departments.id }).from(departments).where(inArray(departments.id, uniqueIds));

        return found.length === uniqueIds.length;
    }

    async getDepartmentsPermissionCodes(departmentIds: string[]): Promise<string[]> {
        if (!departmentIds || departmentIds.length === 0) {
            return [];
        }

        const results = await this.db
            .selectDistinct({ code: permissions.code })
            .from(departmentPermissions)
            .innerJoin(permissions, eq(departmentPermissions.permissionId, permissions.id))
            .where(inArray(departmentPermissions.departmentId, departmentIds));

        return results.map((row) => row.code);
    }

    async findMany(page: number, limit: number, filters?: UsersFilters): Promise<UsersFindManyResponse> {
        const offset = (page - 1) * limit;
        const conditions = [];

        if (filters?.search) {
            const pattern = `%${filters.search}%`;
            conditions.push(or(ilike(users.firstName, pattern), ilike(users.lastName, pattern), ilike(users.email, pattern)));
        }
        if (typeof filters?.isEmailConfirmed === 'boolean') {
            conditions.push(eq(users.isEmailConfirmed, filters.isEmailConfirmed));
        }
        if (filters?.startDate) {
            conditions.push(gte(users.createdAt, filters.startDate));
        }
        if (filters?.endDate) {
            conditions.push(lte(users.createdAt, filters.endDate));
        }

        const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

        const [countResult, items] = await Promise.all([
            this.db.select({ count: count() }).from(users).where(whereClause),
            this.db.select().from(users).where(whereClause).orderBy(desc(users.createdAt)).limit(limit).offset(offset),
        ]);

        return {
            users: items,
            total: Number(countResult[0]?.count ?? 0),
        };
    }

    async findByEmail(email: string): Promise<User | null> {
        const [result] = await this.db.select().from(users).where(eq(users.email, email));
        return result || null;
    }

    async findById(id: string): Promise<User | null> {
        const [result] = await this.db.select().from(users).where(eq(users.id, id));
        return result || null;
    }

    async create(data: CreateUserDTO, grantedById?: string): Promise<User> {
        return await this.db.transaction(async (tx) => {
            const { departments: departmentsList, ...userData } = data;

            // Cria o usuário
            const [user] = await tx.insert(users).values(userData).returning();

            // Vincula o usuário aos departamentos
            if (departmentsList && departmentsList.length > 0) {
                const uniqueDepartments = [...new Set(departmentsList)];
                const departmentsToInsert = uniqueDepartments.map((depId) => ({
                    departmentId: depId,
                    userId: user.id,
                    grantedById: grantedById ?? null,
                }));

                await tx.insert(userDepartments).values(departmentsToInsert);
            }

            return { ...user };
        });
    }

    async update(userId: string, data: UpdateUserDTO): Promise<User | null> {
        const [result] = await this.db
            .update(users)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(users.id, userId))
            .returning();

        return result || null;
    }

    async delete(userId: string): Promise<void> {
        await this.db.delete(users).where(eq(users.id, userId));
    }

    async isUserSuperAdmin(userId: string): Promise<boolean> {
        const [result] = await this.db.select({ isSuperUser: users.isSuperUser }).from(users).where(eq(users.id, userId));
        return result?.isSuperUser || false;
    }

    async getTokensRevokedAt(userId: string): Promise<Date | null> {
        const [user] = await this.db.select({ tokensRevokedAt: users.tokensRevokedAt }).from(users).where(eq(users.id, userId));

        // Retorna a data se existir, ou null
        return user?.tokensRevokedAt || null;
    }

    async setTokensRevokedAt(userId: string, date: Date): Promise<void> {
        await this.db.update(users).set({ tokensRevokedAt: date }).where(eq(users.id, userId));
    }

    async updatePassword(userId: string, newPassword: string, isEmailConfirmed?: boolean): Promise<User> {
        const updateData: { passwordHash: string; isEmailConfirmed?: boolean } = {
            passwordHash: newPassword,
        };

        // Caso o usuário não tenha verificado o e-mail ao resetar a senha já seta como confirmado,
        // pois entende-se que para trocar a senha ele já tem acesso ao e-mail
        if (!isEmailConfirmed) {
            updateData.isEmailConfirmed = true;
        }

        const [result] = await this.db.update(users).set(updateData).where(eq(users.id, userId)).returning();

        return result;
    }

    async updateLastLogin(userId: string, date: Date): Promise<void> {
        await this.db.update(users).set({ lastLoginAt: date }).where(eq(users.id, userId));
    }

    async confirmEmail(userId: string): Promise<void> {
        await this.db.update(users).set({ isEmailConfirmed: true, updatedAt: new Date() }).where(eq(users.id, userId));
    }

    async updateTwoFactor(userId: string, totpSecret: string | null, isTwoFactorEnabled: boolean, db?: TransactionClient): Promise<User> {
        const executor = db || this.db;
        const [updated] = await executor.update(users).set({ totpSecret, isTwoFactorEnabled, updatedAt: new Date() }).where(eq(users.id, userId)).returning();

        return updated;
    }

    async transaction<T>(fn: (db: TransactionClient) => Promise<T>): Promise<T> {
        return await this.db.transaction(fn);
    }
}
