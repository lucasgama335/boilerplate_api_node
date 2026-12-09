import { AppError } from '@/common/exceptions/AppError';
import { IUsersRepository } from '@/modules/users/repositories/users.repository';
import { IConsentsRepository } from './repositories/consents.repository';
import { RegisterConsentDTO } from './schemas/consents.schemas';
import { ConsentType, UserConsent, UserConsentsOverview } from './types/consents.types';

export class ConsentsService {
    constructor(
        private readonly consentsRepository: IConsentsRepository,
        private readonly usersRepository: IUsersRepository,
    ) {}

    async registerConsent(userId: string, data: RegisterConsentDTO, ipAddress: string, userAgent: string | null): Promise<UserConsent> {
        const user = await this.usersRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        return this.consentsRepository.grantConsent({
            userId,
            type: data.type,
            version: data.version,
            ipAddress,
            userAgent,
        });
    }

    async getMyConsents(userId: string): Promise<UserConsentsOverview> {
        const user = await this.usersRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        const [active, history] = await Promise.all([
            this.consentsRepository.findActiveByUserId(userId),
            this.consentsRepository.findAllByUserId(userId),
        ]);

        return { active, history };
    }

    async revokeMyConsent(userId: string, type: ConsentType): Promise<UserConsent> {
        const user = await this.usersRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        const revoked = await this.consentsRepository.revokeActiveByType(userId, type);
        if (!revoked) {
            throw new AppError('Nenhum consentimento ativo encontrado para este tipo.', 404);
        }

        return revoked;
    }

    async getUserConsents(targetUserId: string): Promise<UserConsentsOverview> {
        const user = await this.usersRepository.findById(targetUserId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        const [active, history] = await Promise.all([
            this.consentsRepository.findActiveByUserId(targetUserId),
            this.consentsRepository.findAllByUserId(targetUserId),
        ]);

        return { active, history };
    }
}
