import { AppError } from '@/common/exceptions/AppError';
import { IHashProvider } from '@/common/infra/providers/hash.provider';
import { IMailProvider } from '@/common/infra/providers/mail.provider';
import { ITokenProvider } from '@/common/infra/providers/token.provider';
import { simulateHashDelay } from '@/common/utils/simulate-hash-delay';
import { env } from '@/env';
import { IUserSessionsRevocationProvider } from '@/modules/authentication/providers/authentication.provider';
import { ILoginAttemptsRepository } from '@/modules/authentication/repositories/login-attempts.repository';
import { IRefreshTokensRepository } from '@/modules/authentication/repositories/refresh-tokens.repository';
import { IUserPermissionsProvider } from '@/modules/user-access/providers/user-access.provider';
import { PaginatedUsersResponse, SafeUser, toSafeUser, UpdateOwnProfileDTO, UpdateUserDTO, UsersFilters } from '@/modules/users/types/users.types';
import { IUsersRepository } from './repositories/users.repository';
import { RegisterUserDTO } from './schemas/users.schemas';

export class UserService {
    constructor(
        private readonly userRepository: IUsersRepository,
        private readonly hashProvider: IHashProvider,
        private readonly tokenProvider: ITokenProvider,
        private readonly mailProvider: IMailProvider,
        private readonly userPermissionsProvider?: IUserPermissionsProvider,
        private readonly userSessionRevocationProvider?: IUserSessionsRevocationProvider,
        private readonly refreshTokenRepository?: IRefreshTokensRepository,
        private readonly loginAttemptsRepository?: ILoginAttemptsRepository,
    ) {}

    async list(page: number, limit: number, filters?: UsersFilters): Promise<PaginatedUsersResponse> {
        const { users, total } = await this.userRepository.findMany(page, limit, filters);
        const totalPages = Math.ceil(total / limit) || 1;

        return {
            users: users.map((u) => toSafeUser(u)),
            meta: {
                page,
                limit,
                total,
                totalPages,
            },
        };
    }

    async getOwnPermissions(userId: string): Promise<{ isSuperUser: boolean; permissions: string[] }> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        if (!this.userPermissionsProvider) {
            throw new AppError('Provedor de permissões não configurado.', 500);
        }

        const permissions = await this.userPermissionsProvider.getPermissions(userId);
        const isSuperUser = user.isSuperUser || permissions.includes('*');

        return {
            isSuperUser,
            permissions: isSuperUser ? ['*'] : [...permissions].sort(),
        };
    }

    async getProfile(userId: string): Promise<SafeUser> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        const safeUser = toSafeUser(user);
        return { ...safeUser };
    }

    async registerUser(data: RegisterUserDTO, actorId?: string): Promise<SafeUser> {
        const { password: rawPassword, ...userData } = data;

        const userAlreadyExists = await this.userRepository.findByEmail(data.email);
        if (userAlreadyExists) {
            throw new AppError('Esse e-mail já está vinculado a uma conta cadastrada no sistema.', 409);
        }

        if (data.departments && data.departments.length > 0) {
            const departmentsExists = await this.userRepository.checkDepartmentsExist(data.departments);
            if (!departmentsExists) {
                throw new AppError('Um ou mais IDs de departamentos informados são inválidos ou não existem.', 400);
            }

            // 🛡️ Anti-escalação de privilégio: quem não é Super Admin só pode vincular
            // departamentos cujas permissões ele próprio já possui.
            if (actorId && this.userPermissionsProvider) {
                const actorPermissions = await this.userPermissionsProvider.getPermissions(actorId);
                if (!actorPermissions.includes('*')) {
                    const departmentPermissionCodes = await this.userRepository.getDepartmentsPermissionCodes(data.departments);
                    const hasAllPermissions = departmentPermissionCodes.every((code) => actorPermissions.includes(code));
                    if (!hasAllPermissions) {
                        throw new AppError('Você não pode vincular departamentos que concedam permissões que você não possui.', 403);
                    }
                }
            }
        }

        const hashedPassword = await this.hashProvider.hash(rawPassword); // 🛡️ Segurança contra time attacking

        // Registra o usuário no banco e gera o token de confirmação de e-mail
        const createdUser = await this.userRepository.create(
            {
                ...userData,
                passwordHash: hashedPassword,
            },
            actorId,
        );

        const confirmationToken = this.tokenProvider.generateEmailConfirmationToken(createdUser.id, false);
        if (env.NODE_ENV === 'development') {
            console.log(`📧 [EMAIL CONFIRMATION - LINK]: ${env.FRONTEND_URL}/confirmar-email?token=${confirmationToken}`);
        }
        // TODO: Enviar por e-mail via EmailProvider

        return { ...toSafeUser(createdUser) };
    }

    async updateOwnProfile(userId: string, data: UpdateOwnProfileDTO): Promise<SafeUser> {
        if (Object.keys(data).length === 0) {
            throw new AppError('Nenhum campo foi enviado para atualização.', 400);
        }

        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        const hasChanges = Object.entries(data).some(([key, value]) => value !== undefined && user[key as keyof typeof user] !== value);
        if (!hasChanges) {
            return { ...toSafeUser(user) };
        }

        const updatedUser = await this.userRepository.update(userId, data);
        if (!updatedUser) {
            throw new AppError('Ocorreu algum problema durante a atualização do usuário.', 500);
        }

        return { ...toSafeUser(updatedUser) };
    }

    async updateUser(id: string, data: UpdateUserDTO, actorId?: string): Promise<SafeUser> {
        if (Object.keys(data).length === 0) {
            throw new AppError('Nenhum campo foi enviado para atualização.', 400);
        }

        const targetUser = await this.userRepository.findById(id);
        if (!targetUser) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        // 🛡️ Anti-escalação: não-super-admin não pode alterar conta Super Admin
        if (actorId && actorId !== id && targetUser.isSuperUser) {
            const isActorSuperAdmin = await this.userRepository.isUserSuperAdmin(actorId);
            if (!isActorSuperAdmin) {
                throw new AppError('Acesso negado. Apenas Super Admins podem alterar outro Super Admin.', 403);
            }
        }

        const emailChanged = Boolean(data.email && data.email !== targetUser.email);
        if (emailChanged && data.email) {
            const existingEmail = await this.userRepository.findByEmail(data.email);
            if (existingEmail && existingEmail.id !== id) {
                throw new AppError('Esse e-mail já está vinculado a uma conta cadastrada no sistema.', 409);
            }
        }

        const updatePayload: UpdateUserDTO = { ...data };
        if (emailChanged) {
            updatePayload.isEmailConfirmed = false;
        }

        const hasChanges = Object.entries(updatePayload).some(([key, value]) => value !== undefined && targetUser[key as keyof typeof targetUser] !== value);
        if (!hasChanges) {
            return { ...toSafeUser(targetUser) };
        }

        const updatedUser = await this.userRepository.update(id, updatePayload);
        if (!updatedUser) {
            throw new AppError('Ocorreu algum problema durante a atualização do usuário.', 500);
        }

        // Se o e-mail mudou, revoga sessões ativas e gera novo token de confirmação
        if (emailChanged) {
            if (this.userSessionRevocationProvider) {
                await this.userSessionRevocationProvider.revokeAllTokens(id);
            }
            if (this.refreshTokenRepository) {
                await this.refreshTokenRepository.revokeAllTokensByUser(id);
            }
            const confirmationToken = this.tokenProvider.generateEmailConfirmationToken(updatedUser.id, false);
            if (env.NODE_ENV === 'development') {
                console.log(`📧 [EMAIL CHANGE CONFIRMATION - LINK]: ${env.FRONTEND_URL}/confirmar-email?token=${confirmationToken}`);
            }
            // TODO: Enviar por e-mail via EmailProvider
        }

        return { ...toSafeUser(updatedUser) };
    }

    async deleteUser(id: string, actorId?: string): Promise<void> {
        if (actorId && actorId === id) {
            throw new AppError('Você não pode excluir sua própria conta por esta rota.', 400);
        }

        const targetUser = await this.userRepository.findById(id);
        if (!targetUser) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        // 🛡️ Anti-escalação: não-super-admin não pode excluir conta Super Admin
        if (actorId && targetUser.isSuperUser) {
            const isActorSuperAdmin = await this.userRepository.isUserSuperAdmin(actorId);
            if (!isActorSuperAdmin) {
                throw new AppError('Acesso negado. Apenas Super Admins podem excluir um Super Admin.', 403);
            }
        }

        if (this.userSessionRevocationProvider) {
            await this.userSessionRevocationProvider.revokeAllTokens(id);
        }
        if (this.userPermissionsProvider) {
            await this.userPermissionsProvider.invalidatePermissions(id);
        }
        if (this.loginAttemptsRepository) {
            await this.loginAttemptsRepository.anonymizeByUser(id, targetUser.email);
        }

        await this.userRepository.delete(id);
    }

    async confirmEmail(confirmEmailToken: string): Promise<void> {
        // Decodifica levemente apenas para checar o purpose ou extrair o ID com segurança após o verify
        let decoded: { sub?: string; purpose?: string };
        try {
            decoded = this.tokenProvider.decode(confirmEmailToken);
        } catch {
            throw new AppError('Token de confirmação de e-mail inválido.', 400);
        }

        if (!decoded || !decoded.sub || decoded.purpose !== 'email-confirmation') {
            throw new AppError('Token de confirmação de e-mail inválido.', 400);
        }

        const user = await this.userRepository.findById(decoded.sub);
        if (!user) {
            throw new AppError('Token de confirmação inválido ou expirado.', 401);
        }

        if (user.isEmailConfirmed) {
            throw new AppError('Este e-mail já foi confirmado anteriormente.', 400);
        }

        // Valida assinatura e expiração de forma segura usando o segredo dinâmico do banco
        try {
            this.tokenProvider.verifyEmailConfirmationToken(confirmEmailToken, user.isEmailConfirmed);
        } catch {
            throw new AppError('Token de confirmação inválido ou expirado.', 401);
        }

        await this.userRepository.confirmEmail(user.id);
    }

    async resendConfirmEmail(email: string): Promise<void> {
        const user = await this.userRepository.findByEmail(email);

        await simulateHashDelay(this.hashProvider); // 🛡️ Segurança contra time attacking

        if (!user || user.isEmailConfirmed) {
            // 🛡️ Se não existe OU já foi confirmado, retorna sucesso silencioso —
            // não dá pra diferenciar os dois casos de fora.
            return;
        }

        const resendedEmail = this.tokenProvider.generateEmailConfirmationToken(user.id, user.isEmailConfirmed);
        if (env.NODE_ENV === 'development') {
            console.log(`🛡️ [RESEND CONFIRM EMAIL - LINK]: ${env.FRONTEND_URL}/confirmar-email?token=${resendedEmail}`);
        }

        await this.mailProvider.sendMail(
            user.email,
            'Confirmação de E-mail',
            `
                <p>Olá, ${user.firstName} ${user.lastName}!</p>
                <p>Confirme seu e-mail clicando no botão abaixo:</p>
                <a href="${env.FRONTEND_URL}/confirmar-email?token=${resendedEmail}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Confirmar E-mail</a>
                <p>Se você não solicitou esta confirmação, ignore este email.</p>
            `,
        );
    }
}
