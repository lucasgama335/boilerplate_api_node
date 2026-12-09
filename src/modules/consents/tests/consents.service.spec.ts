import { AppError } from '@/common/exceptions/AppError';
import { makeCreateUser } from '@/modules/users/tests/factories/users.factory';
import { InMemoryUsersRepository } from '@/modules/users/tests/repositories/in-memory-users.repository';
import { beforeEach, describe, expect, it } from 'vitest';
import { ConsentsService } from '../consents.service';
import { InMemoryConsentsRepository } from './repositories/in-memory-consents.repository';

describe('[UNIT TEST]: Módulo de Consentimentos - Service', () => {
    let consentsRepository: InMemoryConsentsRepository;
    let usersRepository: InMemoryUsersRepository;
    let consentsService: ConsentsService;

    beforeEach(() => {
        consentsRepository = new InMemoryConsentsRepository();
        usersRepository = new InMemoryUsersRepository();
        consentsService = new ConsentsService(consentsRepository, usersRepository);
    });

    describe('[method]: #registerConsent', () => {
        it('deve lançar AppError 404 quando o usuário não existir', async () => {
            await expect(
                consentsService.registerConsent('user-inexistente', { type: 'privacy_policy', version: 'v1.0' }, '203.0.113.10', 'Mozilla/5.0'),
            ).rejects.toBeInstanceOf(AppError);

            await expect(
                consentsService.registerConsent('user-inexistente', { type: 'privacy_policy', version: 'v1.0' }, '203.0.113.10', 'Mozilla/5.0'),
            ).rejects.toMatchObject({
                statusCode: 404,
                message: 'Usuário não encontrado.',
            });
        });

        it('deve registrar um novo consentimento com IP, User-Agent e versão', async () => {
            const user = await usersRepository.create(makeCreateUser());

            const consent = await consentsService.registerConsent(
                user.id,
                { type: 'terms_of_service', version: 'v1.0' },
                '203.0.113.10',
                'Mozilla/5.0 (Windows NT 10.0)',
            );

            expect(consent).toMatchObject({
                userId: user.id,
                type: 'terms_of_service',
                version: 'v1.0',
                ipAddress: '203.0.113.10',
                userAgent: 'Mozilla/5.0 (Windows NT 10.0)',
                revokedAt: null,
            });
            expect(consent.acceptedAt).toBeInstanceOf(Date);
        });

        it('deve ser idempotente quando o mesmo tipo e mesma versão já estiverem ativos', async () => {
            const user = await usersRepository.create(makeCreateUser());

            const first = await consentsService.registerConsent(user.id, { type: 'privacy_policy', version: 'v1.0' }, '203.0.113.10', 'Agent/1');
            const second = await consentsService.registerConsent(user.id, { type: 'privacy_policy', version: 'v1.0' }, '203.0.113.20', 'Agent/2');

            expect(second.id).toBe(first.id);
            expect(consentsRepository.items).toHaveLength(1);
        });

        it('deve revogar a versão anterior e preservar o histórico (LGPD Art. 8º) ao aceitar nova versão', async () => {
            const user = await usersRepository.create(makeCreateUser());

            const v1 = await consentsService.registerConsent(user.id, { type: 'privacy_policy', version: 'v1.0' }, '203.0.113.10', 'Agent/1');
            const v2 = await consentsService.registerConsent(user.id, { type: 'privacy_policy', version: 'v2.0' }, '203.0.113.20', 'Agent/2');

            expect(v2.id).not.toBe(v1.id);
            expect(v2.revokedAt).toBeNull();

            const overview = await consentsService.getMyConsents(user.id);
            expect(overview.active).toHaveLength(1);
            expect(overview.active[0].version).toBe('v2.0');
            expect(overview.history).toHaveLength(2);
            expect(overview.history.find((c) => c.id === v1.id)?.revokedAt).toBeInstanceOf(Date);
        });
    });

    describe('[method]: #revokeMyConsent', () => {
        it('deve revogar consentimento ativo mantendo o registro histórico (LGPD Art. 18, IX)', async () => {
            const user = await usersRepository.create(makeCreateUser());
            await consentsService.registerConsent(user.id, { type: 'marketing', version: 'v1.0' }, '203.0.113.10', 'Mozilla/5.0');

            const revoked = await consentsService.revokeMyConsent(user.id, 'marketing');

            expect(revoked.revokedAt).toBeInstanceOf(Date);

            const overview = await consentsService.getMyConsents(user.id);
            expect(overview.active).toHaveLength(0);
            expect(overview.history).toHaveLength(1);
        });

        it('deve lançar AppError 404 ao tentar revogar consentimento inexistente ou já revogado', async () => {
            const user = await usersRepository.create(makeCreateUser());

            await expect(consentsService.revokeMyConsent(user.id, 'marketing')).rejects.toMatchObject({
                statusCode: 404,
                message: 'Nenhum consentimento ativo encontrado para este tipo.',
            });
        });
    });

    describe('[method]: #getUserConsents', () => {
        it('deve permitir auditoria administrativa de consentimentos de um usuário existente e retornar 404 para inexistente', async () => {
            const user = await usersRepository.create(makeCreateUser());
            await consentsService.registerConsent(user.id, { type: 'data_processing', version: '2026.1' }, '203.0.113.15', 'Mozilla/5.0');

            const audit = await consentsService.getUserConsents(user.id);
            expect(audit.active).toHaveLength(1);
            expect(audit.history).toHaveLength(1);

            await expect(consentsService.getUserConsents('id-inexistente')).rejects.toMatchObject({
                statusCode: 404,
                message: 'Usuário não encontrado.',
            });
        });
    });
});
