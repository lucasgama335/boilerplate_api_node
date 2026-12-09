import { DatabaseType } from '@/database';
import { userConsents } from '@/database/schema';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { ConsentType, GrantConsentInput, UserConsent } from '../types/consents.types';

export interface IConsentsRepository {
    grantConsent(data: GrantConsentInput): Promise<UserConsent>;
    findActiveByUserId(userId: string): Promise<UserConsent[]>;
    findAllByUserId(userId: string): Promise<UserConsent[]>;
    revokeActiveByType(userId: string, type: ConsentType): Promise<UserConsent | null>;
}

export class DrizzleConsentsRepository implements IConsentsRepository {
    constructor(private readonly db: DatabaseType) {}

    async grantConsent(data: GrantConsentInput): Promise<UserConsent> {
        return this.db.transaction(async (tx) => {
            const [existingActive] = await tx
                .select()
                .from(userConsents)
                .where(and(eq(userConsents.userId, data.userId), eq(userConsents.type, data.type), isNull(userConsents.revokedAt)))
                .orderBy(desc(userConsents.acceptedAt))
                .limit(1);

            if (existingActive && existingActive.version === data.version) {
                return existingActive;
            }

            if (existingActive) {
                await tx
                    .update(userConsents)
                    .set({ revokedAt: new Date() })
                    .where(and(eq(userConsents.userId, data.userId), eq(userConsents.type, data.type), isNull(userConsents.revokedAt)));
            }

            const [created] = await tx
                .insert(userConsents)
                .values({
                    userId: data.userId,
                    type: data.type,
                    version: data.version,
                    ipAddress: data.ipAddress,
                    userAgent: data.userAgent,
                    revokedAt: null,
                })
                .returning();

            return created;
        });
    }

    async findActiveByUserId(userId: string): Promise<UserConsent[]> {
        return this.db
            .select()
            .from(userConsents)
            .where(and(eq(userConsents.userId, userId), isNull(userConsents.revokedAt)))
            .orderBy(desc(userConsents.acceptedAt));
    }

    async findAllByUserId(userId: string): Promise<UserConsent[]> {
        return this.db.select().from(userConsents).where(eq(userConsents.userId, userId)).orderBy(desc(userConsents.acceptedAt));
    }

    async revokeActiveByType(userId: string, type: ConsentType): Promise<UserConsent | null> {
        const [revoked] = await this.db
            .update(userConsents)
            .set({ revokedAt: new Date() })
            .where(and(eq(userConsents.userId, userId), eq(userConsents.type, type), isNull(userConsents.revokedAt)))
            .returning();

        return revoked || null;
    }
}
