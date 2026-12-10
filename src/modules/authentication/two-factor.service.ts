import { AppError } from '@/common/exceptions/AppError';
import { IHashProvider } from '@/common/infra/providers/hash.provider';
import { hashToken } from '@/common/utils/hash-token';
import { env } from '@/env';
import { IUsersRepository } from '@/modules/users/repositories/users.repository';
import { ITotpProvider } from './providers/totp.provider';
import { ITwoFactorStateProvider } from './providers/two-factor-state.provider';
import { ITrustedDevicesRepository } from './repositories/trusted-devices.repository';
import { IUserBackupCodesRepository } from './repositories/user-backup-codes.repository';
import { SafeTrustedDevice } from './types/authentication.types';

export interface TwoFactorStatusResponse {
    isTwoFactorEnabled: boolean;
    remainingBackupCodes: number;
    trustedDevicesCount: number;
}

export interface TwoFactorSetupResponse {
    otpauthUrl: string;
    manualEntryKey: string;
    expiresInSeconds: number;
}

export class TwoFactorService {
    constructor(
        private readonly userRepository: IUsersRepository,
        private readonly userBackupCodesRepository: IUserBackupCodesRepository,
        private readonly trustedDevicesRepository: ITrustedDevicesRepository,
        private readonly hashProvider: IHashProvider,
        private readonly totpProvider: ITotpProvider,
        private readonly twoFactorStateProvider: ITwoFactorStateProvider,
    ) {}

    async getStatus(userId: string): Promise<TwoFactorStatusResponse> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        const [remainingBackupCodes, activeDevices] = await Promise.all([
            user.isTwoFactorEnabled ? this.userBackupCodesRepository.countRemaining(userId) : Promise.resolve(0),
            this.trustedDevicesRepository.findActiveByUserId(userId),
        ]);

        return {
            isTwoFactorEnabled: user.isTwoFactorEnabled,
            remainingBackupCodes,
            trustedDevicesCount: activeDevices.length,
        };
    }

    async setup(userId: string): Promise<TwoFactorSetupResponse> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        if (user.isTwoFactorEnabled) {
            throw new AppError('A autenticação em dois fatores já está ativada nesta conta.', 409);
        }

        const { secretBase32, otpauthUrl } = this.totpProvider.generateSecret(user.email);
        const encryptedSecret = this.totpProvider.encryptSecret(secretBase32);

        await this.twoFactorStateProvider.savePendingSetup(userId, encryptedSecret, env.TWO_FACTOR_SETUP_TTL_SECONDS);

        return {
            otpauthUrl,
            manualEntryKey: secretBase32,
            expiresInSeconds: env.TWO_FACTOR_SETUP_TTL_SECONDS,
        };
    }

    async confirm(userId: string, code: string): Promise<{ backupCodes: string[] }> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        if (user.isTwoFactorEnabled) {
            throw new AppError('A autenticação em dois fatores já está ativada nesta conta.', 409);
        }

        const encryptedSecret = await this.twoFactorStateProvider.getPendingSetup(userId);
        if (!encryptedSecret) {
            throw new AppError('Configuração de 2FA expirada ou não iniciada. Gere um novo QR Code.', 400);
        }

        const secretBase32 = this.totpProvider.decryptSecret(encryptedSecret);
        if (!secretBase32) {
            await this.twoFactorStateProvider.deletePendingSetup(userId);
            throw new AppError('Configuração de 2FA inválida. Gere um novo QR Code.', 400);
        }

        const validatedCounter = this.totpProvider.verifyCode(secretBase32, code);
        if (validatedCounter === null) {
            throw new AppError('Código de verificação inválido. Verifique o horário do seu dispositivo e tente novamente.', 400);
        }

        const isFirstUse = await this.twoFactorStateProvider.tryMarkTotpCounterUsed(userId, validatedCounter);
        if (!isFirstUse) {
            throw new AppError('Este código já foi utilizado. Aguarde a geração de um novo código.', 400);
        }

        const backupCodes = this.totpProvider.generateBackupCodes(8);
        const backupCodeHashes = backupCodes.map((raw) => this.totpProvider.hashBackupCode(userId, raw));

        await this.userRepository.transaction(async (tx) => {
            await this.userRepository.updateTwoFactor(userId, encryptedSecret, true, tx);
            await this.userBackupCodesRepository.replaceForUser(userId, backupCodeHashes, tx);
        });
        await this.twoFactorStateProvider.deletePendingSetup(userId);

        return { backupCodes };
    }

    async disable(userId: string, password: string): Promise<void> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        if (!user.isTwoFactorEnabled) {
            throw new AppError('A autenticação em dois fatores não está ativada nesta conta.', 400);
        }

        const passwordMatch = await this.hashProvider.compare(password, user.passwordHash);
        if (!passwordMatch) {
            throw new AppError('A senha atual está errada.', 400);
        }

        await this.userRepository.transaction(async (tx) => {
            await this.userRepository.updateTwoFactor(userId, null, false, tx);
            await this.userBackupCodesRepository.deleteAllByUser(userId, tx);
            await this.trustedDevicesRepository.revokeAllByUser(userId, undefined, tx);
        });
        await this.twoFactorStateProvider.deletePendingSetup(userId);
    }

    async regenerateBackupCodes(userId: string, password: string): Promise<{ backupCodes: string[] }> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        if (!user.isTwoFactorEnabled) {
            throw new AppError('Ative a autenticação em dois fatores antes de gerar códigos de recuperação.', 400);
        }

        const passwordMatch = await this.hashProvider.compare(password, user.passwordHash);
        if (!passwordMatch) {
            throw new AppError('A senha atual está errada.', 400);
        }

        const backupCodes = this.totpProvider.generateBackupCodes(8);
        const backupCodeHashes = backupCodes.map((raw) => this.totpProvider.hashBackupCode(userId, raw));

        await this.userBackupCodesRepository.replaceForUser(userId, backupCodeHashes);

        return { backupCodes };
    }

    async listTrustedDevices(userId: string, currentDeviceToken?: string): Promise<SafeTrustedDevice[]> {
        const devices = await this.trustedDevicesRepository.findActiveByUserId(userId);
        const currentHash = currentDeviceToken ? hashToken(currentDeviceToken) : null;

        return devices.map(({ tokenHash, ...device }) => ({
            ...device,
            isCurrent: Boolean(currentHash && tokenHash === currentHash),
        }));
    }

    async revokeTrustedDevice(userId: string, deviceId: string, currentDeviceToken?: string): Promise<{ isCurrentDevice: boolean }> {
        const revoked = await this.trustedDevicesRepository.revokeById(userId, deviceId);
        if (!revoked) {
            throw new AppError('Dispositivo confiável não encontrado.', 404);
        }

        const isCurrentDevice = Boolean(currentDeviceToken && revoked.tokenHash === hashToken(currentDeviceToken));
        return { isCurrentDevice };
    }

    async revokeAllTrustedDevices(userId: string): Promise<void> {
        await this.trustedDevicesRepository.revokeAllByUser(userId);
    }
}
