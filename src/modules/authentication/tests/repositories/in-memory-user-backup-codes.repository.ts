import { TransactionClient } from '@/database';
import { randomUUID } from 'node:crypto';
import { IUserBackupCodesRepository } from '../../repositories/user-backup-codes.repository';
import { UserBackupCode } from '../../types/authentication.types';

export class InMemoryUserBackupCodesRepository implements IUserBackupCodesRepository {
    public items: UserBackupCode[] = [];

    async replaceForUser(userId: string, codeHashes: string[], _db?: TransactionClient): Promise<void> {
        this.items = this.items.filter((item) => item.userId !== userId);
        const now = new Date();
        for (const codeHash of codeHashes) {
            this.items.push({
                id: randomUUID(),
                userId,
                codeHash,
                usedAt: null,
                createdAt: now,
            });
        }
    }

    async consumeByHash(userId: string, codeHash: string): Promise<boolean> {
        const match = this.items.find((item) => item.userId === userId && item.codeHash === codeHash && item.usedAt === null);
        if (!match) return false;
        match.usedAt = new Date();
        return true;
    }

    async countRemaining(userId: string): Promise<number> {
        return this.items.filter((item) => item.userId === userId && item.usedAt === null).length;
    }

    async deleteAllByUser(userId: string, _db?: TransactionClient): Promise<void> {
        this.items = this.items.filter((item) => item.userId !== userId);
    }
}
