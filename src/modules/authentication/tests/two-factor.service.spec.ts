import { IHashProvider } from '@/common/infra/providers/hash.provider';
import { hashToken } from '@/common/utils/hash-token';
import { makeCreateUser } from '@/modules/users/tests/factories/users.factory';
import { InMemoryUsersRepository } from '@/modules/users/tests/repositories/in-memory-users.repository';
import * as OTPAuth from 'otpauth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OtpAuthTotpProvider } from '../providers/totp.provider';
import { ITwoFactorStateProvider, TwoFactorChallengeState } from '../providers/two-factor-state.provider';
import { TwoFactorService } from '../two-factor.service';
import { InMemoryTrustedDevicesRepository } from './repositories/in-memory-trusted-devices.repository';
import { InMemoryUserBackupCodesRepository } from './repositories/in-memory-user-backup-codes.repository';

describe('[UNIT TEST]: TwoFactorService (Gestão 2FA & Dispositivos Confiáveis)', () => {
    let usersRepository: InMemoryUsersRepository;
    let backupCodesRepository: InMemoryUserBackupCodesRepository;
    let trustedDevicesRepository: InMemoryTrustedDevicesRepository;
    let hashProvider: IHashProvider;
    let totpProvider: OtpAuthTotpProvider;
    let stateProvider: ITwoFactorStateProvider;
    let service: TwoFactorService;

    beforeEach(() => {
        usersRepository = new InMemoryUsersRepository();
        backupCodesRepository = new InMemoryUserBackupCodesRepository();
        trustedDevicesRepository = new InMemoryTrustedDevicesRepository();
        hashProvider = {
            hash: vi.fn(),
            compare: vi.fn().mockResolvedValue(true),
        };
        totpProvider = new OtpAuthTotpProvider();

        const setups = new Map<string, string>();
        const challenges = new Map<string, TwoFactorChallengeState>();
        const challengeAttempts = new Map<string, number>();
        const usedCounters = new Set<string>();

        stateProvider = {
            savePendingSetup: vi.fn(async (userId, secret) => {
                setups.set(userId, secret);
            }),
            getPendingSetup: vi.fn(async (userId) => setups.get(userId) ?? null),
            deletePendingSetup: vi.fn(async (userId) => {
                setups.delete(userId);
            }),
            saveLoginChallenge: vi.fn(async (hash, state) => {
                challenges.set(hash, state);
                challengeAttempts.delete(hash);
            }),
            getLoginChallenge: vi.fn(async (hash) => challenges.get(hash) ?? null),
            incrementChallengeAttempts: vi.fn(async (hash) => {
                const next = (challengeAttempts.get(hash) ?? 0) + 1;
                challengeAttempts.set(hash, next);
                return next;
            }),
            consumeLoginChallenge: vi.fn(async (hash) => {
                const existed = challenges.delete(hash);
                challengeAttempts.delete(hash);
                return existed;
            }),
            deleteLoginChallenge: vi.fn(async (hash) => {
                challenges.delete(hash);
                challengeAttempts.delete(hash);
            }),
            tryMarkTotpCounterUsed: vi.fn(async (userId, counter) => {
                const key = `${userId}:${counter}`;
                if (usedCounters.has(key)) return false;
                usedCounters.add(key);
                return true;
            }),
        };

        service = new TwoFactorService(usersRepository, backupCodesRepository, trustedDevicesRepository, hashProvider, totpProvider, stateProvider);
    });

    it('setup + confirm: deve criptografar o segredo, ativar 2FA e gerar 8 códigos de recuperação hasheados', async () => {
        const user = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));

        const setupRes = await service.setup(user.id);
        expect(setupRes.otpauthUrl).toContain('otpauth://totp/');
        expect(setupRes.manualEntryKey).toBeTypeOf('string');

        // Enquanto não confirma, o usuário continua com 2FA desativado no banco
        expect((await usersRepository.findById(user.id))?.isTwoFactorEnabled).toBe(false);

        const validCode = new OTPAuth.TOTP({
            algorithm: 'SHA1',
            digits: 6,
            period: 30,
            secret: OTPAuth.Secret.fromBase32(setupRes.manualEntryKey),
        }).generate();

        const confirmRes = await service.confirm(user.id, validCode);

        expect(confirmRes.backupCodes).toHaveLength(8);
        expect(confirmRes.backupCodes[0]).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{2}$/);

        const updatedUser = await usersRepository.findById(user.id);
        expect(updatedUser?.isTwoFactorEnabled).toBe(true);
        // Segredo armazenado criptografado (nunca igual ao Base32 puro)
        expect(updatedUser?.totpSecret).not.toBe(setupRes.manualEntryKey);
        expect(backupCodesRepository.items).toHaveLength(8);
        // Códigos armazenados como hash (nunca texto puro)
        expect(backupCodesRepository.items.some((item) => confirmRes.backupCodes.includes(item.codeHash))).toBe(false);
    });

    it('confirm: deve rejeitar com 400 se o código TOTP for inválido ou o setup tiver expirado', async () => {
        const user = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));

        await expect(service.confirm(user.id, '123456')).rejects.toMatchObject({ statusCode: 400 });

        await service.setup(user.id);
        await expect(service.confirm(user.id, '000000')).rejects.toMatchObject({ statusCode: 400 });
    });

    it('disable: deve exigir senha correta (400 se errada), limpar segredo, backup codes e trusted devices', async () => {
        const user = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));
        await usersRepository.updateTwoFactor(user.id, 'encrypted-secret', true);
        await backupCodesRepository.replaceForUser(user.id, ['hash-1', 'hash-2']);
        await trustedDevicesRepository.create({
            userId: user.id,
            tokenHash: hashToken('device-raw-1'),
            expiresAt: new Date(Date.now() + 60_000),
            ipAddress: '127.0.0.1',
            browser: 'Chrome',
            os: 'Windows',
            deviceType: 'desktop',
        });

        vi.spyOn(hashProvider, 'compare').mockResolvedValueOnce(false);
        await expect(service.disable(user.id, 'wrong-pass')).rejects.toMatchObject({
            statusCode: 400,
            message: 'A senha atual está errada.',
        });

        await service.disable(user.id, 'correct-pass');

        const updatedUser = await usersRepository.findById(user.id);
        expect(updatedUser?.isTwoFactorEnabled).toBe(false);
        expect(updatedUser?.totpSecret).toBeNull();
        expect(backupCodesRepository.items).toHaveLength(0);
        expect(await trustedDevicesRepository.findActiveByUserId(user.id)).toHaveLength(0);
    });

    it('regenerateBackupCodes: deve substituir os códigos antigos e devolver 8 novos', async () => {
        const user = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));
        await usersRepository.updateTwoFactor(user.id, 'encrypted-secret', true);
        await backupCodesRepository.replaceForUser(user.id, ['old-hash']);

        const { backupCodes } = await service.regenerateBackupCodes(user.id, 'correct-pass');

        expect(backupCodes).toHaveLength(8);
        expect(backupCodesRepository.items).toHaveLength(8);
        expect(backupCodesRepository.items.some((item) => item.codeHash === 'old-hash')).toBe(false);
    });

    it('trustedDevices: deve listar marcando isCurrent sem expor tokenHash e permitir revogar um dispositivo', async () => {
        const user = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));
        const currentRaw = 'trusted-raw-current';
        const d1 = await trustedDevicesRepository.create({
            userId: user.id,
            tokenHash: hashToken(currentRaw),
            expiresAt: new Date(Date.now() + 60_000),
            ipAddress: '127.0.0.1',
            browser: 'Chrome',
            os: 'Windows',
            deviceType: 'desktop',
        });
        const d2 = await trustedDevicesRepository.create({
            userId: user.id,
            tokenHash: hashToken('other-device'),
            expiresAt: new Date(Date.now() + 60_000),
            ipAddress: '127.0.0.1',
            browser: 'Safari',
            os: 'iOS',
            deviceType: 'mobile',
        });

        const list = await service.listTrustedDevices(user.id, currentRaw);
        expect(list).toHaveLength(2);
        expect(list.every((d) => !('tokenHash' in d))).toBe(true);
        expect(list.find((d) => d.id === d1.id)?.isCurrent).toBe(true);
        expect(list.find((d) => d.id === d2.id)?.isCurrent).toBe(false);

        const rev2 = await service.revokeTrustedDevice(user.id, d2.id, currentRaw);
        expect(rev2.isCurrentDevice).toBe(false);
        expect(await service.listTrustedDevices(user.id, currentRaw)).toHaveLength(1);

        const rev1 = await service.revokeTrustedDevice(user.id, d1.id, currentRaw);
        expect(rev1.isCurrentDevice).toBe(true);
        expect(await service.listTrustedDevices(user.id, currentRaw)).toHaveLength(0);
    });

    it('getStatus: deve retornar status consolidado de 2FA, backup codes restantes e total de dispositivos ativos', async () => {
        const user = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));
        expect(await service.getStatus(user.id)).toEqual({
            isTwoFactorEnabled: false,
            remainingBackupCodes: 0,
            trustedDevicesCount: 0,
        });

        await usersRepository.updateTwoFactor(user.id, 'encrypted-secret', true);
        await backupCodesRepository.replaceForUser(user.id, ['h1', 'h2', 'h3']);
        await backupCodesRepository.consumeByHash(user.id, 'h1');
        await trustedDevicesRepository.create({
            userId: user.id,
            tokenHash: hashToken('d1'),
            expiresAt: new Date(Date.now() + 60_000),
            ipAddress: '127.0.0.1',
            browser: 'Chrome',
            os: 'Windows',
            deviceType: 'desktop',
        });

        expect(await service.getStatus(user.id)).toEqual({
            isTwoFactorEnabled: true,
            remainingBackupCodes: 2,
            trustedDevicesCount: 1,
        });
    });
});
