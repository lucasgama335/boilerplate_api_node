import { DatabaseType } from '@/database';
import { loginAttempts } from '@/database/schema';
import { count, desc, eq, lt, or } from 'drizzle-orm';
import { LoginAttempt } from '../types/authentication.types';

export interface ILoginAttemptsRepository {
    generateAttempt(
        status: 'success' | 'fail',
        ipAddress: string,
        city: string | null,
        region: string | null,
        country: string | null,
        os: string | null,
        deviceType: string | null,
        email?: string,
        userId?: string,
    ): Promise<LoginAttempt | null>;
    findByUserId(userId: string, page: number, limit: number): Promise<{ attempts: LoginAttempt[]; total: number }>;
    anonymizeByUser(userId: string, email?: string): Promise<void>;
    deleteOlderThan(beforeDate: Date): Promise<number>;
}

export class DrizzleLoginAttemptsRepository implements ILoginAttemptsRepository {
    constructor(private readonly db: DatabaseType) {}

    async generateAttempt(
        status: 'success' | 'fail',
        ipAddress: string,
        city: string | null,
        region: string | null,
        country: string | null,
        os: string | null,
        deviceType: string | null,
        email?: string,
        userId?: string,
    ): Promise<LoginAttempt | null> {
        const [attempt] = await this.db
            .insert(loginAttempts)
            .values({ status, ipAddress, city, region, country, os, deviceType, email: email ?? null, userId: userId ?? null })
            .returning();

        return attempt || null;
    }

    async findByUserId(userId: string, page: number, limit: number): Promise<{ attempts: LoginAttempt[]; total: number }> {
        const offset = (page - 1) * limit;
        const [countResult, attempts] = await Promise.all([
            this.db.select({ count: count() }).from(loginAttempts).where(eq(loginAttempts.userId, userId)),
            this.db.select().from(loginAttempts).where(eq(loginAttempts.userId, userId)).orderBy(desc(loginAttempts.createdAt)).limit(limit).offset(offset),
        ]);

        return {
            attempts,
            total: Number(countResult[0]?.count ?? 0),
        };
    }

    async anonymizeByUser(userId: string, email?: string): Promise<void> {
        const condition = email ? or(eq(loginAttempts.userId, userId), eq(loginAttempts.email, email)) : eq(loginAttempts.userId, userId);

        await this.db
            .update(loginAttempts)
            .set({
                userId: null,
                email: null,
                ipAddress: '0.0.0.0',
                city: null,
                region: null,
                country: null,
                browser: null,
                os: null,
                deviceType: null,
            })
            .where(condition);
    }

    async deleteOlderThan(beforeDate: Date): Promise<number> {
        const deleted = await this.db.delete(loginAttempts).where(lt(loginAttempts.createdAt, beforeDate)).returning({ id: loginAttempts.id });

        return deleted.length;
    }
}
