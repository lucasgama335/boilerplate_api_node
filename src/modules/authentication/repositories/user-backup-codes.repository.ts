import { DatabaseType, TransactionClient } from '@/database';
import { userBackupCodes } from '@/database/schema';
import { and, count, eq, isNull } from 'drizzle-orm';

export interface IUserBackupCodesRepository {
    replaceForUser(userId: string, codeHashes: string[], db?: TransactionClient): Promise<void>;
    consumeByHash(userId: string, codeHash: string): Promise<boolean>;
    countRemaining(userId: string): Promise<number>;
    deleteAllByUser(userId: string, db?: TransactionClient): Promise<void>;
}

export class DrizzleUserBackupCodesRepository implements IUserBackupCodesRepository {
    constructor(private readonly db: DatabaseType) {}

    async replaceForUser(userId: string, codeHashes: string[], db?: TransactionClient): Promise<void> {
        const execute = async (executor: DatabaseType | TransactionClient) => {
            await executor.delete(userBackupCodes).where(eq(userBackupCodes.userId, userId));

            if (codeHashes.length > 0) {
                await executor.insert(userBackupCodes).values(
                    codeHashes.map((codeHash) => ({
                        userId,
                        codeHash,
                        usedAt: null,
                    })),
                );
            }
        };

        if (db) {
            await execute(db);
            return;
        }

        await this.db.transaction(async (tx) => execute(tx));
    }

    async consumeByHash(userId: string, codeHash: string): Promise<boolean> {
        const updated = await this.db
            .update(userBackupCodes)
            .set({ usedAt: new Date() })
            .where(and(eq(userBackupCodes.userId, userId), eq(userBackupCodes.codeHash, codeHash), isNull(userBackupCodes.usedAt)))
            .returning({ id: userBackupCodes.id });

        return updated.length > 0;
    }

    async countRemaining(userId: string): Promise<number> {
        const [result] = await this.db
            .select({ total: count() })
            .from(userBackupCodes)
            .where(and(eq(userBackupCodes.userId, userId), isNull(userBackupCodes.usedAt)));

        return Number(result?.total ?? 0);
    }

    async deleteAllByUser(userId: string, db?: TransactionClient): Promise<void> {
        const executor = db || this.db;
        await executor.delete(userBackupCodes).where(eq(userBackupCodes.userId, userId));
    }
}
