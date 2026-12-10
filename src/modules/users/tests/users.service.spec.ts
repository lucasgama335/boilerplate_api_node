/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from '@/common/exceptions/AppError';
import { IHashProvider } from '@/common/infra/providers/hash.provider';
import { ITokenProvider } from '@/common/infra/providers/token.provider';
import { InMemoryLoginAttemptsRepository } from '@/modules/authentication/tests/repositories/in-memory-login-attempts.repository';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserService } from '../users.service';
import { makeCreateUser, makeCreateUserDTO } from './factories/users.factory';
import { InMemoryUsersRepository } from './repositories/in-memory-users.repository';

describe('[UNIT TEST]: Módulo de Usuários - Service', () => {
    let usersService: UserService;
    let hashProvider: IHashProvider;
    let tokenProvider: ITokenProvider;

    let usersRepository: InMemoryUsersRepository;

    beforeEach(() => {
        usersRepository = new InMemoryUsersRepository();
        hashProvider = {
            hash: vi.fn(),
            compare: vi.fn(),
        };
        tokenProvider = {
            generate: vi.fn(),
            generatePasswordResetToken: vi.fn(),
            generateEmailConfirmationToken: vi.fn(),
            verify: vi.fn(),
            verifyPasswordResetToken: vi.fn(),
            verifyEmailConfirmationToken: vi.fn(),
            decode: vi.fn(),
        };

        usersService = new UserService(usersRepository, hashProvider, tokenProvider);
    });

    describe('[method]: #getProfile', () => {
        it('deve retornar AppError 404 se o id for de um usuário inexistente', async () => {
            await expect(usersService.getProfile('123')).rejects.toBeInstanceOf(AppError);
            await expect(usersService.getProfile('123')).rejects.toMatchObject({
                statusCode: 404,
                message: 'Usuário não encontrado.',
            });
        });
    });

    describe('[method]: #getOwnPermissions', () => {
        it('deve retornar AppError 404 se o usuário não existir', async () => {
            await expect(usersService.getOwnPermissions('id-inexistente')).rejects.toMatchObject({
                statusCode: 404,
                message: 'Usuário não encontrado.',
            });
        });

        it('deve retornar AppError 500 se o provedor de permissões não estiver configurado', async () => {
            const user = await usersRepository.create(makeCreateUser());

            await expect(usersService.getOwnPermissions(user.id)).rejects.toMatchObject({
                statusCode: 500,
                message: 'Provedor de permissões não configurado.',
            });
        });

        it('deve retornar permissões ordenadas e isSuperUser=false para usuário comum', async () => {
            const user = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            const mockPermissionsProvider = {
                getPermissions: vi.fn().mockResolvedValue(['users:show', 'departments:show']),
            } as any;
            const serviceWithPerms = new UserService(usersRepository, hashProvider, tokenProvider, mockPermissionsProvider);

            const result = await serviceWithPerms.getOwnPermissions(user.id);

            expect(mockPermissionsProvider.getPermissions).toHaveBeenCalledWith(user.id);
            expect(result).toEqual({
                isSuperUser: false,
                permissions: ['departments:show', 'users:show'],
            });
        });

        it('deve retornar isSuperUser=true e ["*"] quando o usuário for Super Admin', async () => {
            const superUser = await usersRepository.create(makeCreateUser({ isSuperUser: true }));
            const mockPermissionsProvider = {
                getPermissions: vi.fn().mockResolvedValue(['*']),
            } as any;
            const serviceWithPerms = new UserService(usersRepository, hashProvider, tokenProvider, mockPermissionsProvider);

            const result = await serviceWithPerms.getOwnPermissions(superUser.id);

            expect(result).toEqual({
                isSuperUser: true,
                permissions: ['*'],
            });
        });
    });

    describe('[method]: #registerUser', () => {
        it('deve retornar AppError 409 se o e-mail a ser cadastrado já estiver sendo utilizado por outro usuário', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());
            const makeUserDTO = makeCreateUserDTO({ email: createdUser.email });

            await expect(usersService.registerUser(makeUserDTO)).rejects.toBeInstanceOf(AppError);
            await expect(usersService.registerUser(makeUserDTO)).rejects.toMatchObject({
                statusCode: 409,
                message: 'Esse e-mail já está vinculado a uma conta cadastrada no sistema.',
            });
        });

        it('deve retornar AppError 400 quando no array de departamentos houver um id inexistente', async () => {
            usersRepository.validDepartmentIds = new Set(['department-1']);
            const payload = makeCreateUserDTO({ departments: ['dep-valido-123', 'dep-inexistente-999'] });

            await expect(usersService.registerUser(payload)).rejects.toBeInstanceOf(AppError);
            await expect(usersService.registerUser(payload)).rejects.toMatchObject({
                statusCode: 400,
                message: 'Um ou mais IDs de departamentos informados são inválidos ou não existem.',
            });
        });

        it('deve criar o usuário com sucesso quando todos os departamentos informados existirem e chamar a função de geração de token para confirmação de e-mail', async () => {
            usersRepository.validDepartmentIds = new Set(['dep-1', 'dep-2']);
            const payload = makeCreateUserDTO({ departments: ['dep-1', 'dep-2'] });

            const spyFunc = vi.spyOn(tokenProvider, 'generateEmailConfirmationToken');
            const result = await usersService.registerUser(payload);

            expect(spyFunc).toHaveBeenCalled();
            expect(result).toHaveProperty('id');
            expect(result.email).toBe(payload.email);

            const savedDepartments = usersRepository.userDepartmentsMap.get(result.id);
            expect(savedDepartments).toEqual(['dep-1', 'dep-2']);
        });
    });

    describe('[method]: #confirmEmail', () => {
        it('deve retornar AppError 400 se o token não puder ser decodificado', async () => {
            vi.spyOn(tokenProvider, 'decode').mockImplementation(() => {
                throw new Error('Invalid token format');
            });

            await expect(usersService.confirmEmail('token-malformado')).rejects.toMatchObject({
                statusCode: 400,
                message: 'Token de confirmação de e-mail inválido.',
            });
        });

        it('deve retornar AppError 400 se o token for decodificado, mas o purpose for diferente de email-confirmation', async () => {
            vi.spyOn(tokenProvider, 'decode').mockReturnValue({
                sub: '12345',
                purpose: 'reset-password', // Purpose errado!
            } as any);

            await expect(usersService.confirmEmail('token-com-purpose-errado')).rejects.toMatchObject({
                statusCode: 400,
                message: 'Token de confirmação de e-mail inválido.',
            });
        });

        it('deve retornar AppError 401 se o token tiver sub válido, mas o usuário não existir no banco (evita enumeração de userId)', async () => {
            vi.spyOn(tokenProvider, 'decode').mockReturnValue({
                sub: 'id-inexistente',
                purpose: 'email-confirmation',
            } as any);

            await expect(usersService.confirmEmail('token-sem-usuario')).rejects.toMatchObject({
                statusCode: 401,
                message: 'Token de confirmação inválido ou expirado.',
            });
        });

        it('deve retornar AppError 400 se o e-mail do usuário já estiver confirmado', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());
            await usersRepository.confirmEmail(createdUser.id);
            vi.spyOn(tokenProvider, 'decode').mockReturnValue({
                sub: createdUser.id,
                purpose: 'email-confirmation',
            } as any);

            await expect(usersService.confirmEmail('token-ja-confirmado')).rejects.toBeInstanceOf(AppError);
            await expect(usersService.confirmEmail('token-ja-confirmado')).rejects.toMatchObject({
                statusCode: 400,
                message: 'Este e-mail já foi confirmado anteriormente.',
            });
        });

        it('deve retornar AppError 401 se a assinatura do token for inválida ou o token estiver expirado', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            vi.spyOn(tokenProvider, 'decode').mockReturnValue({
                sub: createdUser.id,
                purpose: 'email-confirmation',
            } as any);
            vi.spyOn(tokenProvider, 'verifyEmailConfirmationToken').mockImplementation(() => {
                throw new Error('Token expired');
            });

            await expect(usersService.confirmEmail('token-expirado')).rejects.toMatchObject({
                statusCode: 401,
                message: 'Token de confirmação inválido ou expirado.',
            });
        });

        it('deve confirmar o e-mail do usuário com sucesso quando o token e a assinatura forem totalmente válidos', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            vi.spyOn(tokenProvider, 'decode').mockReturnValue({
                sub: createdUser.id,
                purpose: 'email-confirmation',
            } as any);
            vi.spyOn(tokenProvider, 'verifyEmailConfirmationToken').mockReturnValue({} as any);
            await usersService.confirmEmail('token-100-porcento-valido');

            const updatedUser = await usersRepository.findById(createdUser.id);
            expect(updatedUser?.isEmailConfirmed).toBe(true);
        });
    });

    describe('[method]: #resendConfirmEmail', () => {
        it('deve retornar sucesso silencioso caso o usuário não exista', async () => {
            const result = await usersService.resendConfirmEmail('ana-sucesso@example.com');

            expect(result).toBeUndefined();
        });

        it('deve retornar sucesso silencioso caso o usuário já tenha o e-mail confirmado', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            const result = await usersService.resendConfirmEmail(createdUser.email);

            expect(result).toBeUndefined();
        });

        it('deve chamar a função generateEmailConfirmationToken para gerar o novo token de confirmação do usuário', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            const spyFunc = vi.spyOn(tokenProvider, 'generateEmailConfirmationToken');
            await usersService.resendConfirmEmail(createdUser.email);

            expect(spyFunc).toHaveBeenCalled();
        });
    });

    describe('[method]: #list', () => {
        it('deve retornar usuários paginados e sanitizados (sem passwordHash)', async () => {
            await usersRepository.create(makeCreateUser({ firstName: 'Alice', email: 'alice@example.com' }));
            await usersRepository.create(makeCreateUser({ firstName: 'Bob', email: 'bob@example.com' }));

            const result = await usersService.list(1, 10, { search: 'alice' });

            expect(result.users).toHaveLength(1);
            expect(result.users[0].email).toBe('alice@example.com');
            expect(result.users[0]).not.toHaveProperty('passwordHash');
            expect(result.meta).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
        });
    });

    describe('[method]: #updateOwnProfile', () => {
        it('deve atualizar firstName, lastName e phone do usuário autenticado', async () => {
            const user = await usersRepository.create(makeCreateUser({ firstName: 'Old', lastName: 'Name' }));

            const updated = await usersService.updateOwnProfile(user.id, {
                firstName: 'New',
                phone: '(11) 99999-8888',
            });

            expect(updated.firstName).toBe('New');
            expect(updated.lastName).toBe('Name');
            expect(updated.phone).toBe('(11) 99999-8888');
            expect(updated).not.toHaveProperty('passwordHash');
        });
    });

    describe('[method]: #updateUser', () => {
        it('deve desconfirmar e-mail e gerar novo token quando o e-mail é alterado', async () => {
            const user = await usersRepository.create(makeCreateUser({ email: 'old@example.com', isEmailConfirmed: true }));
            const spyToken = vi.spyOn(tokenProvider, 'generateEmailConfirmationToken');

            const updated = await usersService.updateUser(user.id, { email: 'new@example.com' });

            expect(updated.email).toBe('new@example.com');
            expect(updated.isEmailConfirmed).toBe(false);
            expect(spyToken).toHaveBeenCalledWith(user.id, false);
        });

        it('🔒 anti-escalação: deve bloquear não-super-admin de atualizar um Super Admin', async () => {
            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            const superAdmin = await usersRepository.create(makeCreateUser({ isSuperUser: true }));

            await expect(usersService.updateUser(superAdmin.id, { firstName: 'Hack' }, actor.id)).rejects.toMatchObject({
                statusCode: 403,
            });
        });
    });

    describe('[method]: #deleteUser', () => {
        it('deve impedir que o usuário exclua a própria conta pela rota administrativa', async () => {
            const user = await usersRepository.create(makeCreateUser());

            await expect(usersService.deleteUser(user.id, user.id)).rejects.toMatchObject({
                statusCode: 400,
            });
        });

        it('🔒 anti-escalação: deve impedir não-super-admin de excluir um Super Admin', async () => {
            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            const superAdmin = await usersRepository.create(makeCreateUser({ isSuperUser: true }));

            await expect(usersService.deleteUser(superAdmin.id, actor.id)).rejects.toMatchObject({
                statusCode: 403,
            });
        });

        it('deve excluir usuário comum com sucesso e anonimizar seus registros em login_attempts (LGPD)', async () => {
            const loginAttemptsRepo = new InMemoryLoginAttemptsRepository();
            const serviceWithAudit = new UserService(usersRepository, hashProvider, tokenProvider, undefined, undefined, undefined, loginAttemptsRepo);

            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: true }));
            const target = await usersRepository.create(makeCreateUser({ isSuperUser: false, email: 'delete-me@example.com' }));
            const other = await usersRepository.create(makeCreateUser({ isSuperUser: false, email: 'keep-me@example.com' }));

            await loginAttemptsRepo.generateAttempt('success', '203.0.113.10', 'SP', 'SP', 'BR', 'Windows', 'desktop', target.email, target.id);
            await loginAttemptsRepo.generateAttempt('fail', '203.0.113.11', 'RJ', 'RJ', 'BR', 'iOS', 'mobile', target.email, undefined);
            await loginAttemptsRepo.generateAttempt('success', '203.0.113.12', 'MG', 'MG', 'BR', 'Linux', 'desktop', other.email, other.id);

            await serviceWithAudit.deleteUser(target.id, actor.id);

            expect(await usersRepository.findById(target.id)).toBeNull();
            expect(loginAttemptsRepo.items[0]).toMatchObject({ userId: null, email: null, ipAddress: '0.0.0.0', city: null });
            expect(loginAttemptsRepo.items[1]).toMatchObject({ userId: null, email: null, ipAddress: '0.0.0.0', city: null });
            expect(loginAttemptsRepo.items[2]).toMatchObject({ userId: other.id, email: other.email, ipAddress: '203.0.113.12' });
        });
    });
});
