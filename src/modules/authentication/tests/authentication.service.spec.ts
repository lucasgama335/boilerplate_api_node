import { AppError } from '@/common/exceptions/AppError';
import { IGeolocationProvider } from '@/common/infra/providers/geo-location.provider';
import { IHashProvider } from '@/common/infra/providers/hash.provider';
import { ITokenProvider } from '@/common/infra/providers/token.provider';
import { IUserAgentProvider } from '@/common/infra/providers/user-agent.provider';
import { hashToken } from '@/common/utils/hash-token';
import { env } from '@/env';
import { IUserSessionsRevocationProvider } from '@/modules/authentication/providers/authentication.provider';
import { makeCreateUser } from '@/modules/users/tests/factories/users.factory';
import { InMemoryUsersRepository } from '@/modules/users/tests/repositories/in-memory-users.repository';
import * as OTPAuth from 'otpauth';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IAuthRateLimiter } from '../authentication.limiters';
import { AuthenticationService } from '../authentication.service';
import { GraceRotationEntry, IRefreshGraceCacheProvider } from '../providers/refresh-grace-cache.provider';
import { OtpAuthTotpProvider } from '../providers/totp.provider';
import { ITwoFactorStateProvider, TwoFactorChallengeState } from '../providers/two-factor-state.provider';
import { AuthenticateUserDTO } from '../schemas/authentication.schemas';
import { InMemoryLoginAttemptsRepository } from './repositories/in-memory-login-attempts.repository';
import { InMemoryRefreshTokensRepository } from './repositories/in-memory-refresh-tokens.repository';
import { InMemoryTrustedDevicesRepository } from './repositories/in-memory-trusted-devices.repository';
import { InMemoryUserBackupCodesRepository } from './repositories/in-memory-user-backup-codes.repository';

const IP = '203.0.113.10';
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
const LOCATION_INFO = { city: 'São Paulo', region: 'SP', country: 'BR' };
const DEVICE_INFO = { browser: 'Chrome', os: 'Windows', deviceType: 'desktop' };
const loginDTO: AuthenticateUserDTO = { email: 'ghost@example.com', password: 'password123' };

describe('AuthenticationService', () => {
    let authenticationService: AuthenticationService;

    let usersRepository: InMemoryUsersRepository;
    let refreshTokensRepository: InMemoryRefreshTokensRepository;
    let loginAttemptsRepository: InMemoryLoginAttemptsRepository;
    let userBackupCodesRepository: InMemoryUserBackupCodesRepository;
    let trustedDevicesRepository: InMemoryTrustedDevicesRepository;

    let hashProvider: IHashProvider;
    let tokenProvider: ITokenProvider;
    let geolocationProvider: IGeolocationProvider;
    let userAgentProvider: IUserAgentProvider;
    let userSessionsRevocationProvider: IUserSessionsRevocationProvider;
    let authRateLimiter: IAuthRateLimiter;
    let refreshGraceCacheProvider: IRefreshGraceCacheProvider;
    let totpProvider: OtpAuthTotpProvider;
    let twoFactorStateProvider: ITwoFactorStateProvider;

    beforeEach(() => {
        usersRepository = new InMemoryUsersRepository();
        refreshTokensRepository = new InMemoryRefreshTokensRepository();
        loginAttemptsRepository = new InMemoryLoginAttemptsRepository();
        userBackupCodesRepository = new InMemoryUserBackupCodesRepository();
        trustedDevicesRepository = new InMemoryTrustedDevicesRepository();

        const graceCacheStore = new Map<string, GraceRotationEntry>();
        refreshGraceCacheProvider = {
            get: vi.fn(async (key: string) => graceCacheStore.get(key) ?? null),
            set: vi.fn(async (key: string, entry: GraceRotationEntry) => {
                graceCacheStore.set(key, entry);
            }),
            del: vi.fn(async (key: string) => {
                graceCacheStore.delete(key);
            }),
        };

        totpProvider = new OtpAuthTotpProvider();
        const pendingSetups = new Map<string, string>();
        const loginChallenges = new Map<string, TwoFactorChallengeState>();
        const challengeAttempts = new Map<string, number>();
        const usedTotpCounters = new Set<string>();

        twoFactorStateProvider = {
            savePendingSetup: vi.fn(async (userId: string, secret: string) => {
                pendingSetups.set(userId, secret);
            }),
            getPendingSetup: vi.fn(async (userId: string) => pendingSetups.get(userId) ?? null),
            deletePendingSetup: vi.fn(async (userId: string) => {
                pendingSetups.delete(userId);
            }),
            saveLoginChallenge: vi.fn(async (hash: string, state: TwoFactorChallengeState) => {
                loginChallenges.set(hash, state);
                challengeAttempts.delete(hash);
            }),
            getLoginChallenge: vi.fn(async (hash: string) => loginChallenges.get(hash) ?? null),
            incrementChallengeAttempts: vi.fn(async (hash: string) => {
                const next = (challengeAttempts.get(hash) ?? 0) + 1;
                challengeAttempts.set(hash, next);
                return next;
            }),
            consumeLoginChallenge: vi.fn(async (hash: string) => {
                const existed = loginChallenges.delete(hash);
                challengeAttempts.delete(hash);
                return existed;
            }),
            deleteLoginChallenge: vi.fn(async (hash: string) => {
                loginChallenges.delete(hash);
                challengeAttempts.delete(hash);
            }),
            tryMarkTotpCounterUsed: vi.fn(async (userId: string, counter: number) => {
                const key = `${userId}:${counter}`;
                if (usedTotpCounters.has(key)) return false;
                usedTotpCounters.add(key);
                return true;
            }),
        };

        hashProvider = {
            hash: vi.fn(),
            compare: vi.fn(),
        };
        tokenProvider = {
            decode: vi.fn(),
            verify: vi.fn(),
            generate: vi.fn(),
            generateEmailConfirmationToken: vi.fn(),
            generatePasswordResetToken: vi.fn(),
            verifyEmailConfirmationToken: vi.fn(),
            verifyPasswordResetToken: vi.fn(),
        };
        geolocationProvider = {
            lookup: vi.fn().mockReturnValue(LOCATION_INFO),
        };
        userAgentProvider = {
            parse: vi.fn().mockReturnValue(DEVICE_INFO),
        };
        userSessionsRevocationProvider = {
            getRevokedAt: vi.fn(),
            revokeAllTokens: vi.fn(),
            revokeSession: vi.fn(),
            isSessionRevoked: vi.fn().mockResolvedValue(false),
        };
        authRateLimiter = {
            resetLoginLimits: vi.fn(),
        };

        authenticationService = new AuthenticationService(
            usersRepository,
            refreshTokensRepository,
            loginAttemptsRepository,
            hashProvider,
            tokenProvider,
            geolocationProvider,
            userAgentProvider,
            userSessionsRevocationProvider,
            authRateLimiter,
            refreshGraceCacheProvider,
            userBackupCodesRepository,
            trustedDevicesRepository,
            totpProvider,
            twoFactorStateProvider,
        );
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe('[method]: #loginUser', () => {
        it('deve consultar geolocalização e dispositivo mesmo quando o usuário não existe', async () => {
            const spyGeo = vi.spyOn(geolocationProvider, 'lookup');
            const spyUserAgent = vi.spyOn(userAgentProvider, 'parse');

            await expect(authenticationService.loginUser(loginDTO, IP, USER_AGENT)).rejects.toThrow(AppError);
            expect(spyGeo).toHaveBeenCalledWith(IP);
            expect(spyUserAgent).toHaveBeenCalledWith(USER_AGENT);
        });

        it('deve comparar contra o DUMMY_HASH (mitigação de timing attack) quando o usuário não existe', async () => {
            const spyHash = vi.spyOn(hashProvider, 'compare');
            await expect(authenticationService.loginUser(loginDTO, IP, USER_AGENT)).rejects.toThrow(AppError);
            expect(spyHash).toHaveBeenCalledWith(loginDTO.password, env.DUMMY_HASH);
        });

        it('deve registrar tentativa de falha e lançar 401 quando o usuário não existe', async () => {
            const spyLoginAttempt = vi.spyOn(loginAttemptsRepository, 'generateAttempt');
            await expect(authenticationService.loginUser(loginDTO, IP, USER_AGENT)).rejects.toThrow(AppError);
            await expect(authenticationService.loginUser(loginDTO, IP, USER_AGENT)).rejects.toMatchObject({
                statusCode: 401,
                message: 'E-mail ou senha inválidos.',
            });
            expect(spyLoginAttempt).toHaveBeenCalledWith(
                'fail',
                IP,
                LOCATION_INFO.city,
                LOCATION_INFO.region,
                LOCATION_INFO.country,
                DEVICE_INFO.os,
                DEVICE_INFO.deviceType,
                'ghost@example.com',
                undefined,
            );
        });

        it('deve registrar tentativa de falha e lançar 401 quando a senha está incorreta', async () => {
            const createdUser = await usersRepository.create({ firstName: 'Jhon', lastName: 'Doe', email: 'ghost@example.com', passwordHash: 'any-password' });

            await expect(authenticationService.loginUser({ email: createdUser.email, password: 'wrong-password' }, IP, USER_AGENT)).rejects.toThrow(AppError);
            await expect(authenticationService.loginUser({ email: createdUser.email, password: 'wrong-password' }, IP, USER_AGENT)).rejects.toMatchObject({
                statusCode: 401,
                message: 'E-mail ou senha inválidos.',
            });
        });

        it('deve usar a mesma mensagem de erro para usuário inexistente e senha errada (anti user-enumeration)', async () => {
            const createdUser = await usersRepository.create({ firstName: 'Jhon', lastName: 'Doe', email: 'test@example.com', passwordHash: 'any-password' });

            await expect(authenticationService.loginUser(loginDTO, IP, USER_AGENT)).rejects.toThrow(AppError);
            await expect(authenticationService.loginUser(loginDTO, IP, USER_AGENT)).rejects.toMatchObject({
                statusCode: 401,
                message: 'E-mail ou senha inválidos.',
            });

            await expect(authenticationService.loginUser({ email: createdUser.email, password: 'wrong-password' }, IP, USER_AGENT)).rejects.toThrow(AppError);
            await expect(authenticationService.loginUser({ email: createdUser.email, password: 'wrong-password' }, IP, USER_AGENT)).rejects.toMatchObject({
                statusCode: 401,
                message: 'E-mail ou senha inválidos.',
            });
        });

        it('deve lançar 401 quando a senha confere mas o e-mail não está confirmado, sem registrar tentativa', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);

            await expect(authenticationService.loginUser({ email: createdUser.email, password: 'any-password' }, IP, USER_AGENT)).rejects.toThrow(AppError);
            await expect(authenticationService.loginUser({ email: createdUser.email, password: 'any-password' }, IP, USER_AGENT)).rejects.toMatchObject({
                statusCode: 401,
                message: 'E-mail ou senha inválidos.',
            });

            expect(loginAttemptsRepository.items).toHaveLength(0);
        });

        it('deve efetuar login com sucesso: gerar tokens, atualizar lastLogin, registrar sucesso e resetar rate limit', async () => {
            const createdUser = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));

            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);
            vi.spyOn(tokenProvider, 'generate').mockReturnValue('access-token-123');
            const spyTokenGenerate = vi.spyOn(tokenProvider, 'generate');
            const spyRefreshTokenRepository = vi.spyOn(refreshTokensRepository, 'create');
            const spyUsersRepository = vi.spyOn(usersRepository, 'updateLastLogin');
            const spyLoginAttemptsRepository = vi.spyOn(loginAttemptsRepository, 'generateAttempt');
            const spyAuthRateLimiter = vi.spyOn(authRateLimiter, 'resetLoginLimits');

            const result = await authenticationService.loginUser({ email: createdUser.email, password: 'any-password' }, IP, USER_AGENT);

            expect(result.requiresTwoFactor).toBe(false);
            if (result.requiresTwoFactor) throw new Error('Esperava login direto sem 2FA');

            expect(spyTokenGenerate).toHaveBeenCalledWith(createdUser.id, expect.any(String));
            expect(spyRefreshTokenRepository).toHaveBeenCalledWith(
                createdUser.id,
                expect.any(String),
                expect.any(Date),
                IP,
                LOCATION_INFO.city,
                LOCATION_INFO.region,
                LOCATION_INFO.country,
                DEVICE_INFO.os,
                DEVICE_INFO.deviceType,
                undefined,
                true,
            );
            expect(spyUsersRepository).toHaveBeenCalledWith(createdUser.id, expect.any(Date));
            expect(spyLoginAttemptsRepository).toHaveBeenCalledWith(
                'success',
                IP,
                LOCATION_INFO.city,
                LOCATION_INFO.region,
                LOCATION_INFO.country,
                DEVICE_INFO.os,
                DEVICE_INFO.deviceType,
                createdUser.email,
                createdUser.id,
            );
            expect(spyAuthRateLimiter).toHaveBeenCalledWith(IP, createdUser.email);
            expect(result.accessToken).toBe('access-token-123');
            expect(result.refreshToken).toEqual(expect.any(String));
            expect(result.refreshTokenExpiresAt).toBeInstanceOf(Date);
        });

        it('não deve incluir passwordHash nem totpSecret no usuário retornado após login', async () => {
            const createdUser = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));

            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);

            const result = await authenticationService.loginUser({ email: createdUser.email, password: 'any-password' }, IP, USER_AGENT);

            expect(result.requiresTwoFactor).toBe(false);
            if (result.requiresTwoFactor) throw new Error('Esperava login direto sem 2FA');

            expect(result.user).not.toHaveProperty('passwordHash');
            expect(result.user).not.toHaveProperty('totpSecret');
        });

        it('deve calcular refreshTokenExpiresAt como REFRESH_TOKEN_EXPIRES_AT dias a partir de agora', async () => {
            const now = new Date('2026-03-10T12:00:00.000Z');
            vi.useFakeTimers();
            vi.setSystemTime(now);

            const createdUser = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));

            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);

            const result = await authenticationService.loginUser({ email: createdUser.email, password: 'any-password' }, IP, USER_AGENT);

            expect(result.requiresTwoFactor).toBe(false);
            if (result.requiresTwoFactor) throw new Error('Esperava login direto sem 2FA');

            const expected = new Date(now);
            expected.setDate(expected.getDate() + env.REFRESH_TOKEN_EXPIRES_AT);
            expect(result.refreshTokenExpiresAt).toEqual(expected);
            expect(result.isPersistent).toBe(true);
        });

        it('deve criar sessão efêmera (isPersistent = false) com expiração curta em horas quando rememberMe for false', async () => {
            const now = new Date('2026-03-10T12:00:00.000Z');
            vi.useFakeTimers();
            vi.setSystemTime(now);

            const createdUser = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);

            const result = await authenticationService.loginUser({ email: createdUser.email, password: 'any-password', rememberMe: false }, IP, USER_AGENT);

            expect(result.requiresTwoFactor).toBe(false);
            if (result.requiresTwoFactor) throw new Error('Esperava login direto sem 2FA');

            const expected = new Date(now);
            expected.setHours(expected.getHours() + env.EPHEMERAL_REFRESH_TOKEN_EXPIRES_HOURS);
            expect(result.isPersistent).toBe(false);
            expect(result.refreshTokenExpiresAt).toEqual(expected);
            expect(refreshTokensRepository.items[0].isPersistent).toBe(false);
        });
    });

    describe('[method]: #loginUser & #verifyTwoFactorLogin (2FA)', () => {
        async function createUserWithTwoFactor() {
            const user = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));
            const { secretBase32 } = totpProvider.generateSecret(user.email);
            const encryptedSecret = totpProvider.encryptSecret(secretBase32);
            await usersRepository.updateTwoFactor(user.id, encryptedSecret, true);
            return { user, secretBase32 };
        }

        function generateValidOtp(secretBase32: string): string {
            return new OTPAuth.TOTP({
                algorithm: 'SHA1',
                digits: 6,
                period: 30,
                secret: OTPAuth.Secret.fromBase32(secretBase32),
            }).generate();
        }

        it('deve exigir 2FA e emitir challengeToken sem criar sessão quando usuário tem 2FA ativo e sem dispositivo confiável', async () => {
            const { user } = await createUserWithTwoFactor();
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);

            const result = await authenticationService.loginUser({ email: user.email, password: 'any-password', rememberMe: false }, IP, USER_AGENT);

            expect(result.requiresTwoFactor).toBe(true);
            if (!result.requiresTwoFactor) throw new Error('Esperava challenge 2FA');
            expect(result.challengeToken).toBeTypeOf('string');
            expect(refreshTokensRepository.items).toHaveLength(0);
            expect(authRateLimiter.resetLoginLimits).not.toHaveBeenCalled();
        });

        it('deve concluir login via TOTP, emitir trustedDevice por 30 dias e pular 2FA no próximo login', async () => {
            const { user, secretBase32 } = await createUserWithTwoFactor();
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);
            vi.spyOn(tokenProvider, 'generate').mockReturnValue('access-after-2fa');

            const step1 = await authenticationService.loginUser({ email: user.email, password: 'any-password', rememberMe: true }, IP, USER_AGENT);
            if (!step1.requiresTwoFactor) throw new Error('Esperava challenge 2FA');

            const validOtp = generateValidOtp(secretBase32);
            const step2 = await authenticationService.verifyTwoFactorLogin({ challengeToken: step1.challengeToken, code: validOtp, trustDevice: true }, IP, USER_AGENT);

            expect(step2.accessToken).toBe('access-after-2fa');
            expect(step2.trustedDeviceToken).toBeTypeOf('string');
            expect(step2.trustedDeviceExpiresAt).toBeInstanceOf(Date);
            expect(step2.user).not.toHaveProperty('totpSecret');
            expect(refreshTokensRepository.items).toHaveLength(1);
            expect(trustedDevicesRepository.items).toHaveLength(1);

            // Próximo login enviando o cookie trustedDevice deve pular o 2FA direto
            const nextLogin = await authenticationService.loginUser({ email: user.email, password: 'any-password' }, IP, USER_AGENT, step2.trustedDeviceToken);
            expect(nextLogin.requiresTwoFactor).toBe(false);
        });

        it('ANTI-REPLAY: deve rejeitar reuso do mesmo código TOTP na mesma janela de tempo', async () => {
            const { user, secretBase32 } = await createUserWithTwoFactor();
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);
            vi.spyOn(tokenProvider, 'generate').mockReturnValue('access-after-2fa');

            const validOtp = generateValidOtp(secretBase32);

            const login1 = await authenticationService.loginUser({ email: user.email, password: 'any-password' }, IP, USER_AGENT);
            if (!login1.requiresTwoFactor) throw new Error('Esperava challenge 2FA');
            await authenticationService.verifyTwoFactorLogin({ challengeToken: login1.challengeToken, code: validOtp, trustDevice: false }, IP, USER_AGENT);

            // Novo login tentando reutilizar o mesmo código dentro da mesma janela de 30s
            const login2 = await authenticationService.loginUser({ email: user.email, password: 'any-password' }, IP, USER_AGENT);
            if (!login2.requiresTwoFactor) throw new Error('Esperava challenge 2FA');

            await expect(
                authenticationService.verifyTwoFactorLogin({ challengeToken: login2.challengeToken, code: validOtp, trustDevice: false }, IP, USER_AGENT),
            ).rejects.toMatchObject({
                statusCode: 400,
                message: 'Este código já foi utilizado. Aguarde a geração de um novo código.',
            });
        });

        it('deve permitir login com código de recuperação uma única vez e rejeitar reuso', async () => {
            const { user } = await createUserWithTwoFactor();
            const [recoveryCode] = totpProvider.generateBackupCodes(1);
            await userBackupCodesRepository.replaceForUser(user.id, [totpProvider.hashBackupCode(user.id, recoveryCode)]);
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);
            vi.spyOn(tokenProvider, 'generate').mockReturnValue('access-via-backup');

            const step1 = await authenticationService.loginUser({ email: user.email, password: 'any-password' }, IP, USER_AGENT);
            if (!step1.requiresTwoFactor) throw new Error('Esperava challenge 2FA');

            const verified = await authenticationService.verifyTwoFactorLogin({ challengeToken: step1.challengeToken, recoveryCode, trustDevice: false }, IP, USER_AGENT);
            expect(verified.accessToken).toBe('access-via-backup');

            const step2 = await authenticationService.loginUser({ email: user.email, password: 'any-password' }, IP, USER_AGENT);
            if (!step2.requiresTwoFactor) throw new Error('Esperava challenge 2FA');

            await expect(
                authenticationService.verifyTwoFactorLogin({ challengeToken: step2.challengeToken, recoveryCode, trustDevice: false }, IP, USER_AGENT),
            ).rejects.toMatchObject({
                statusCode: 400,
                message: 'Código de recuperação inválido ou já utilizado.',
            });
        });

        it('deve invalidar o challenge com 401 após 5 tentativas inválidas seguidas', async () => {
            const { user } = await createUserWithTwoFactor();
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);

            const step1 = await authenticationService.loginUser({ email: user.email, password: 'any-password' }, IP, USER_AGENT);
            if (!step1.requiresTwoFactor) throw new Error('Esperava challenge 2FA');

            for (let i = 0; i < 4; i++) {
                await expect(
                    authenticationService.verifyTwoFactorLogin({ challengeToken: step1.challengeToken, code: '000000', trustDevice: false }, IP, USER_AGENT),
                ).rejects.toMatchObject({ statusCode: 400 });
            }

            await expect(
                authenticationService.verifyTwoFactorLogin({ challengeToken: step1.challengeToken, code: '000000', trustDevice: false }, IP, USER_AGENT),
            ).rejects.toMatchObject({
                statusCode: 401,
                message: 'Muitas tentativas inválidas. Faça login novamente.',
            });
        });

        it('deve lançar 401 quando o challengeToken for inexistente ou expirado', async () => {
            await expect(authenticationService.verifyTwoFactorLogin({ challengeToken: 'a'.repeat(64), code: '123456', trustDevice: false }, IP, USER_AGENT)).rejects.toMatchObject({
                statusCode: 401,
                message: 'Sessão de verificação expirada ou inválida. Faça login novamente.',
            });
        });

        it('SEGURANÇA: deve invalidar challengeToken pendente se o usuário redefinir/trocar a senha antes da conclusão do 2FA', async () => {
            const { user, secretBase32 } = await createUserWithTwoFactor();
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);

            const step1 = await authenticationService.loginUser({ email: user.email, password: 'old-password' }, IP, USER_AGENT);
            if (!step1.requiresTwoFactor) throw new Error('Esperava challenge 2FA');

            // Usuário troca ou redefine a senha enquanto o challenge de 5 min estava aberto
            await usersRepository.updatePassword(user.id, 'brand-new-argon2-hash');

            const validOtp = generateValidOtp(secretBase32);
            await expect(
                authenticationService.verifyTwoFactorLogin({ challengeToken: step1.challengeToken, code: validOtp, trustDevice: false }, IP, USER_AGENT),
            ).rejects.toMatchObject({
                statusCode: 401,
                message: 'Sessão de verificação expirada ou inválida. Faça login novamente.',
            });
            expect(refreshTokensRepository.items).toHaveLength(0);
        });

        it('SEGURANÇA: deve invalidar challengeToken pendente se houver revogação global de sessões (logout-all) após emissão do challenge', async () => {
            const { user, secretBase32 } = await createUserWithTwoFactor();
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);

            const step1 = await authenticationService.loginUser({ email: user.email, password: 'any-password' }, IP, USER_AGENT);
            if (!step1.requiresTwoFactor) throw new Error('Esperava challenge 2FA');

            vi.mocked(userSessionsRevocationProvider.getRevokedAt).mockResolvedValue(new Date(Date.now() + 100));

            const validOtp = generateValidOtp(secretBase32);
            await expect(
                authenticationService.verifyTwoFactorLogin({ challengeToken: step1.challengeToken, code: validOtp, trustDevice: false }, IP, USER_AGENT),
            ).rejects.toMatchObject({
                statusCode: 401,
                message: 'Sessão de verificação expirada ou inválida. Faça login novamente.',
            });
            expect(refreshTokensRepository.items).toHaveLength(0);
        });

        it('CONCORRÊNCIA: deve bloquear rajada paralela acima de 5 tentativas no mesmo challengeToken', async () => {
            const { user } = await createUserWithTwoFactor();
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);

            const step1 = await authenticationService.loginUser({ email: user.email, password: 'any-password' }, IP, USER_AGENT);
            if (!step1.requiresTwoFactor) throw new Error('Esperava challenge 2FA');

            const results = await Promise.allSettled(
                Array.from({ length: 10 }, () =>
                    authenticationService.verifyTwoFactorLogin({ challengeToken: step1.challengeToken, code: '000000', trustDevice: false }, IP, USER_AGENT),
                ),
            );

            const rejectedStatuses = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected').map((r) => r.reason.statusCode);
            expect(rejectedStatuses).toHaveLength(10);
            expect(rejectedStatuses.filter((s) => s === 400)).toHaveLength(4);
            expect(rejectedStatuses.filter((s) => s === 401)).toHaveLength(6);
            // Apenas as 5 primeiras tentativas puderam ser avaliadas e registradas em login_attempts
            expect(loginAttemptsRepository.items).toHaveLength(5);
        });

        it('CONCORRÊNCIA: deve emitir apenas 1 sessão se duas requisições paralelas enviarem o mesmo código TOTP válido', async () => {
            const { user, secretBase32 } = await createUserWithTwoFactor();
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);
            vi.spyOn(tokenProvider, 'generate').mockReturnValue('access-after-2fa');

            const step1 = await authenticationService.loginUser({ email: user.email, password: 'any-password' }, IP, USER_AGENT);
            if (!step1.requiresTwoFactor) throw new Error('Esperava challenge 2FA');

            const validOtp = generateValidOtp(secretBase32);
            const results = await Promise.allSettled([
                authenticationService.verifyTwoFactorLogin({ challengeToken: step1.challengeToken, code: validOtp, trustDevice: true }, IP, USER_AGENT),
                authenticationService.verifyTwoFactorLogin({ challengeToken: step1.challengeToken, code: validOtp, trustDevice: true }, IP, USER_AGENT),
            ]);

            const fulfilled = results.filter((r) => r.status === 'fulfilled');
            const rejected = results.filter((r) => r.status === 'rejected');

            expect(fulfilled).toHaveLength(1);
            expect(rejected).toHaveLength(1);
            expect(refreshTokensRepository.items).toHaveLength(1);
            expect(trustedDevicesRepository.items).toHaveLength(1);
        });
    });

    describe('[method]: #refresh', () => {
        it('deve lançar 401 quando o token bruto está vazio', async () => {
            await expect(authenticationService.refresh('', IP, USER_AGENT)).rejects.toMatchObject({
                message: 'Refresh token não encontrado.',
                statusCode: 401,
            });
        });

        it('deve lançar 401 quando o token não é encontrado no repositório', async () => {
            vi.spyOn(refreshTokensRepository, 'findByTokenHash').mockResolvedValue(null);

            await expect(authenticationService.refresh('raw-token', IP, USER_AGENT)).rejects.toMatchObject({
                message: 'Refresh token não encontrado.',
                statusCode: 401,
            });
        });

        it('deve lançar 401 quando o token já foi revogado concorrentemente dentro da transação (TOCTOU)', async () => {
            const rawToken = 'raw-token-concurrent';
            const hashedToken = hashToken(rawToken);
            await refreshTokensRepository.create('user-1', hashedToken, new Date(Date.now() + 100000), IP, null, null, null, null, null);

            vi.spyOn(refreshTokensRepository, 'revokeToken').mockResolvedValue(false);

            await expect(authenticationService.refresh(rawToken, IP, USER_AGENT)).rejects.toMatchObject({
                message: 'Refresh token inválido ou já utilizado.',
                statusCode: 401,
            });
        });

        it('deve lançar 401 quando o token está expirado', async () => {
            const now = new Date('2026-03-10T12:00:00.000Z');
            vi.useFakeTimers();
            vi.setSystemTime(now);

            const expiredDate = new Date(now.getTime() - 1000);
            const rawToken = 'raw-token-123';
            const hashedToken = hashToken(rawToken);

            await refreshTokensRepository.create('user-1', hashedToken, expiredDate, IP, null, null, null, null, null);

            await expect(authenticationService.refresh(rawToken, IP, USER_AGENT)).rejects.toMatchObject({
                statusCode: 401,
                message: 'Refresh token expirado.',
            });
        });

        it('não deve lançar erro de expiração quando expiresAt é exatamente igual a agora (limite não expirado)', async () => {
            const now = new Date('2026-05-01T10:00:00.000Z');
            vi.useFakeTimers();
            vi.setSystemTime(now);

            const rawToken = 'raw-token-123';
            const hashedToken = hashToken(rawToken);
            await refreshTokensRepository.create('user-1', hashedToken, now, IP, null, null, null, null, null);

            await expect(authenticationService.refresh(rawToken, IP, USER_AGENT)).resolves.toBeDefined();
        });

        it('REUSE DETECTION: deve revogar TODAS as sessões e lançar 401 se o token foi revogado e PASSOU do Grace Period', async () => {
            const now = new Date('2026-03-10T12:00:00.000Z');
            vi.useFakeTimers();
            vi.setSystemTime(now);

            const expDate = new Date(now.getTime() + 100000);
            const rawToken = 'raw-token-123';
            const hashedToken = hashToken(rawToken);
            await refreshTokensRepository.create('user-1', hashedToken, expDate, IP, null, null, null, null, null);

            const thirtySecondsAgo = new Date(now.getTime() - 30 * 1000);
            refreshTokensRepository.items[0].revokedAt = thirtySecondsAgo;

            const spyRevokeAll = vi.spyOn(refreshTokensRepository, 'revokeAllTokensByUser');
            const spySessionRevoke = vi.spyOn(userSessionsRevocationProvider, 'revokeAllTokens');

            await expect(authenticationService.refresh(rawToken, IP, USER_AGENT)).rejects.toMatchObject({
                statusCode: 401,
                message: 'Sessão comprometida. Faça login novamente.',
            });

            expect(spyRevokeAll).toHaveBeenCalledWith('user-1');
            expect(spySessionRevoke).toHaveBeenCalledWith('user-1');
        });

        it('GRACE PERIOD: deve suprimir rotação (retornar newRawRefreshToken null) se o token foi revogado HÁ POUCOS SEGUNDOS (corrida de rede)', async () => {
            const now = new Date('2026-03-10T12:00:00.000Z');
            vi.useFakeTimers();
            vi.setSystemTime(now);

            const expDate = new Date(now.getTime() + 100000);
            const rawToken = 'raw-token-123';
            const hashedToken = hashToken(rawToken);
            await refreshTokensRepository.create('user-1', hashedToken, expDate, IP, null, null, null, null, null);

            const fiveSecondsAgo = new Date(now.getTime() - 5 * 1000);
            refreshTokensRepository.items[0].revokedAt = fiveSecondsAgo;

            vi.spyOn(tokenProvider, 'generate').mockReturnValue('new-access-token');

            const result = await authenticationService.refresh(rawToken, IP, USER_AGENT);

            expect(result.accessToken).toBe('new-access-token');
            expect(result.refreshToken).toBeNull();
            expect(result.expiresAt).toBeNull();
        });

        it('GRACE PERIOD: deve tolerar reuso exatamente no limite do grace period (diffInSeconds === GRACE_PERIOD_SECONDS)', async () => {
            const now = new Date('2026-03-10T12:00:00.000Z');
            vi.useFakeTimers();
            vi.setSystemTime(now);

            const expDate = new Date(now.getTime() + 100000);
            const rawToken = 'raw-token-123';
            const hashedToken = hashToken(rawToken);
            await refreshTokensRepository.create('user-1', hashedToken, expDate, IP, null, null, null, null, null);

            const fiveSecondsAgo = new Date(now.getTime() - env.GRACE_PERIOD_SECONDS * 1000);
            refreshTokensRepository.items[0].revokedAt = fiveSecondsAgo;

            vi.spyOn(tokenProvider, 'generate').mockReturnValue('new-access-token');

            const result = await authenticationService.refresh(rawToken, IP, USER_AGENT);

            expect(result.accessToken).toBe('new-access-token');
            expect(result.refreshToken).toBeNull();
            expect(result.expiresAt).toBeNull();
        });

        it('deve realizar a rotação de tokens com sucesso em um cenário normal, executando a transação atômica', async () => {
            const expDate = new Date();
            expDate.setDate(expDate.getDate() + 7);

            const rawToken = 'raw-token-123';
            const hashedToken = hashToken(rawToken);
            const tokenId = await refreshTokensRepository.create('user-1', hashedToken, expDate, IP, null, null, null, null, null);

            vi.spyOn(tokenProvider, 'generate').mockReturnValue('new-access-token');
            const spyRevokeToken = vi.spyOn(refreshTokensRepository, 'revokeToken');
            const spyCreateToken = vi.spyOn(refreshTokensRepository, 'create');

            const result = await authenticationService.refresh(rawToken, IP, USER_AGENT);

            expect(spyRevokeToken).toHaveBeenCalledWith(tokenId, expect.anything());
            expect(spyCreateToken).toHaveBeenCalledWith(
                'user-1',
                expect.any(String),
                expect.any(Date),
                IP,
                LOCATION_INFO.city,
                LOCATION_INFO.region,
                LOCATION_INFO.country,
                DEVICE_INFO.os,
                DEVICE_INFO.deviceType,
                expect.anything(),
                true,
            );

            expect(result.accessToken).toBe('new-access-token');
            expect(result.refreshToken).toBeTypeOf('string');
            expect(result.expiresAt).toBeInstanceOf(Date);
        });

        it('deve calcular a expiração do novo refresh token como REFRESH_TOKEN_EXPIRES_AT dias a partir de agora, na rotação', async () => {
            const now = new Date('2026-06-15T08:00:00.000Z');
            vi.useFakeTimers();
            vi.setSystemTime(now);

            const expDate = new Date(now.getTime() + 1000 * 60 * 60);
            await refreshTokensRepository.create('user-1', hashToken('raw-token-123'), expDate, IP, null, null, null, null, null);
            const result = await authenticationService.refresh('raw-token-123', IP, USER_AGENT);

            const expected = new Date(now);
            expected.setDate(expected.getDate() + env.REFRESH_TOKEN_EXPIRES_AT);
            expect(result.expiresAt).toEqual(expected);
            expect(result.isPersistent).toBe(true);
        });

        it('deve herdar isPersistent = false na rotação e manter expiração curta em horas', async () => {
            const now = new Date('2026-06-15T08:00:00.000Z');
            vi.useFakeTimers();
            vi.setSystemTime(now);

            const expDate = new Date(now.getTime() + 1000 * 60 * 60);
            await refreshTokensRepository.create('user-1', hashToken('ephemeral-raw-token'), expDate, IP, null, null, null, null, null, undefined, false);

            const result = await authenticationService.refresh('ephemeral-raw-token', IP, USER_AGENT);

            const expected = new Date(now);
            expected.setHours(expected.getHours() + env.EPHEMERAL_REFRESH_TOKEN_EXPIRES_HOURS);
            expect(result.isPersistent).toBe(false);
            expect(result.expiresAt).toEqual(expected);
            expect(refreshTokensRepository.items[1].isPersistent).toBe(false);
        });

        it('GRACE PERIOD: deve negar acesso e limpar o cache se a sessão substituta (RT2) já tiver sido revogada', async () => {
            const rawToken = 'raw-token-rt1';
            await refreshTokensRepository.create('user-1', hashToken(rawToken), new Date(Date.now() + 60_000), IP, null, null, null, null, null);
            vi.spyOn(tokenProvider, 'generate').mockReturnValue('access-token-rt2');

            await authenticationService.refresh(rawToken, IP, USER_AGENT);
            const replacementToken = refreshTokensRepository.items[1];

            await refreshTokensRepository.revokeToken(replacementToken.id, undefined, true);

            await expect(authenticationService.refresh(rawToken, IP, USER_AGENT)).rejects.toMatchObject({
                statusCode: 401,
                message: 'Sessão revogada. Faça login novamente.',
            });
            expect(refreshGraceCacheProvider.del).toHaveBeenCalledWith(hashToken(rawToken));
        });

        it('CONCORRÊNCIA (F5 rápido): duas requisições simultâneas com o mesmo token devem devolver a mesma rotação e deixar apenas 1 token ativo', async () => {
            const rawToken = 'raw-token-f5-race';
            await refreshTokensRepository.create('user-1', hashToken(rawToken), new Date(Date.now() + 60_000), IP, null, null, null, null, null);

            vi.spyOn(tokenProvider, 'generate').mockImplementation((_userId, sid) => `access-${sid}`);

            const [res1, res2] = await Promise.all([authenticationService.refresh(rawToken, IP, USER_AGENT), authenticationService.refresh(rawToken, IP, USER_AGENT)]);

            expect(res1.refreshToken).toBeTypeOf('string');
            expect(res2.refreshToken).toBe(res1.refreshToken);
            expect(res2.accessToken).toBe(res1.accessToken);

            const activeTokens = refreshTokensRepository.items.filter((t) => t.revokedAt === null);
            expect(activeTokens).toHaveLength(1);
            expect(refreshTokensRepository.items).toHaveLength(2);
        });
    });

    describe('createResetPassword', () => {
        it('deve pagar o custo do hash (simulateHashDelay) mesmo quando o e-mail não existe', async () => {
            await authenticationService.createResetPassword('ghost@example.com');

            expect(hashProvider.hash).toHaveBeenCalledWith(env.DUMMY_HASH);
        });

        it('não deve gerar token de reset quando o e-mail não existe, retornando silenciosamente', async () => {
            await expect(authenticationService.createResetPassword('ghost@example.com')).resolves.toBeUndefined();
            expect(tokenProvider.generatePasswordResetToken).not.toHaveBeenCalled();
        });

        it('deve pagar o custo do hash e gerar o token de reset quando o e-mail existe', async () => {
            const createdUser = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));

            await authenticationService.createResetPassword(createdUser.email);

            expect(hashProvider.hash).toHaveBeenCalledWith(env.DUMMY_HASH);
            expect(tokenProvider.generatePasswordResetToken).toHaveBeenCalledWith(createdUser.id, createdUser.passwordHash, createdUser.lastLoginAt);
        });

        it('deve logar o token no console apenas em ambiente de desenvolvimento', async () => {
            const createdUser = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));

            const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
            (env as { NODE_ENV: string }).NODE_ENV = 'development';
            await authenticationService.createResetPassword(createdUser.email);
            expect(logSpy).toHaveBeenCalled();

            logSpy.mockClear();

            (env as { NODE_ENV: string }).NODE_ENV = 'production';
            await authenticationService.createResetPassword(createdUser.email);
            expect(logSpy).not.toHaveBeenCalled();
        });
    });

    describe('resetPassword', () => {
        it('deve lançar 401 quando o usuário do token decodificado não existe (evita enumeração de userId)', async () => {
            vi.spyOn(tokenProvider, 'decode').mockReturnValue({ sub: 'missing-user' });
            const spyUsersRepository = vi.spyOn(usersRepository, 'findById');

            await expect(authenticationService.resetPassword('token', 'NewPass@123')).rejects.toMatchObject({
                message: 'Token inválido e/ou expirado. Faça uma nova solicitação de token.',
                statusCode: 401,
            });

            expect(spyUsersRepository).toHaveBeenCalledWith('missing-user');
        });

        it('deve lançar 401 quando a verificação do token de reset falha (assinatura/expiração)', async () => {
            const createdUser = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));

            vi.spyOn(tokenProvider, 'decode').mockReturnValue({ sub: createdUser.id });
            vi.spyOn(tokenProvider, 'verifyPasswordResetToken').mockImplementation(() => {
                throw new Error('jwt expired');
            });

            await expect(authenticationService.resetPassword('token', 'NewPass@123')).rejects.toMatchObject({
                message: 'Token inválido e/ou expirado. Faça uma nova solicitação de token.',
                statusCode: 401,
            });
        });

        it('deve verificar o token com o passwordHash e lastLoginAt atuais do usuário', async () => {
            const createdUser = await usersRepository.create(
                makeCreateUser({ passwordHash: 'any-password', isEmailConfirmed: true, lastLoginAt: new Date('2026-02-01T00:00:00.000Z') }),
            );

            vi.spyOn(tokenProvider, 'decode').mockReturnValue({ sub: createdUser.id });
            vi.spyOn(usersRepository, 'findById').mockResolvedValue(createdUser);
            await authenticationService.resetPassword('reset-token', 'NewPass@123');

            expect(tokenProvider.verifyPasswordResetToken).toHaveBeenCalledWith('reset-token', 'any-password', createdUser.lastLoginAt);
        });

        it('deve atualizar a senha e revogar todas as sessões, refresh tokens e dispositivos confiáveis do usuário com sucesso', async () => {
            const createdUser = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));
            await usersRepository.updateLastLogin(createdUser.id, new Date('2026-02-01T00:00:00.000Z'));

            vi.spyOn(tokenProvider, 'decode').mockReturnValue({ sub: createdUser.id });
            vi.spyOn(tokenProvider, 'verifyPasswordResetToken').mockReturnValue({ sub: createdUser.id });
            vi.spyOn(hashProvider, 'hash').mockResolvedValue('new-hashed-password');

            const spyUpdatePassword = vi.spyOn(usersRepository, 'updatePassword');
            const spyRevokeAccess = vi.spyOn(userSessionsRevocationProvider, 'revokeAllTokens');
            const spyRevokeRefresh = vi.spyOn(refreshTokensRepository, 'revokeAllTokensByUser');
            const spyRevokeTrustedDevices = vi.spyOn(trustedDevicesRepository, 'revokeAllByUser');

            await authenticationService.resetPassword('reset-token', 'NewPass@123');

            expect(hashProvider.hash).toHaveBeenCalledWith('NewPass@123');
            expect(spyUpdatePassword).toHaveBeenCalledWith(createdUser.id, 'new-hashed-password', createdUser.isEmailConfirmed);
            expect(spyRevokeAccess).toHaveBeenCalledWith(createdUser.id);
            expect(spyRevokeRefresh).toHaveBeenCalledWith(createdUser.id);
            expect(spyRevokeTrustedDevices).toHaveBeenCalledWith(createdUser.id);
        });
    });

    describe('changeAuthenticatedUserPassword', () => {
        it('deve lançar 401 quando o usuário autenticado não é encontrado no banco', async () => {
            await expect(authenticationService.changeAuthenticatedUserPassword('user-1', 'NewPass@123', 'refresh-token', 'oldPass')).rejects.toMatchObject({
                message: 'E-mail ou senha inválidos.',
                statusCode: 401,
            });
        });

        it('deve lançar 400 quando a senha atual estiver errada', async () => {
            const createdUser = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));

            vi.spyOn(usersRepository, 'findById').mockResolvedValue(createdUser);
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(false);

            await expect(authenticationService.changeAuthenticatedUserPassword(createdUser.id, createdUser.passwordHash, 'refresh-token', 'oldPass')).rejects.toMatchObject({
                message: 'A senha atual está errada.',
                statusCode: 400,
            });
        });

        it('deve revogar todas as sessões, exceto a atual, quando currentRefreshToken é informado', async () => {
            const createdUser = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));

            vi.spyOn(usersRepository, 'findById').mockResolvedValue(createdUser);
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);

            const spyuserSessionsRevocationProvider = vi.spyOn(userSessionsRevocationProvider, 'revokeAllTokens');
            const spyRefreshTokensRepository = vi.spyOn(refreshTokensRepository, 'revokeAllTokensByUser');
            await authenticationService.changeAuthenticatedUserPassword(createdUser.id, 'NewPass@123', 'my-current-refresh-token', 'correct-old-password');

            expect(spyuserSessionsRevocationProvider).toHaveBeenCalledWith(createdUser.id);
            expect(spyRefreshTokensRepository).toHaveBeenCalledWith(createdUser.id, expect.any(String));
        });

        it('deve revogar literalmente todas as sessões quando currentRefreshToken não é informado', async () => {
            const createdUser = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));

            vi.spyOn(usersRepository, 'findById').mockResolvedValue(createdUser);
            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);

            const spyRefreshTokensRepository = vi.spyOn(refreshTokensRepository, 'revokeAllTokensByUser');
            await authenticationService.changeAuthenticatedUserPassword(createdUser.id, 'NewPass@123', '', 'correct-old-password');

            expect(spyRefreshTokensRepository).toHaveBeenCalledWith(createdUser.id);
            expect(spyRefreshTokensRepository).not.toHaveBeenCalledWith(createdUser.id, expect.any(String));
        });

        it('deve atualizar a senha sem forçar isEmailConfirmed, revogar sessões antigas e retornar o usuário atualizado com novo access token', async () => {
            const createdUser = await usersRepository.create(makeCreateUser({ isEmailConfirmed: true }));

            vi.spyOn(hashProvider, 'compare').mockResolvedValue(true);
            const spyHashProvider = vi.spyOn(hashProvider, 'hash').mockResolvedValue('new-hashed-password');
            const spyTokenProvider = vi.spyOn(tokenProvider, 'generate').mockReturnValue('new-access-token-after-change');

            const spyUsersRepository = vi.spyOn(usersRepository, 'updatePassword');
            const spyRevokeAccess = vi.spyOn(userSessionsRevocationProvider, 'revokeAllTokens');
            const spyRevokeRefresh = vi.spyOn(refreshTokensRepository, 'revokeAllTokensByUser');

            const currentRawToken = 'refresh-token-atual';
            const result = await authenticationService.changeAuthenticatedUserPassword(createdUser.id, 'NewPass@123', currentRawToken, 'correct-old-password');

            expect(spyHashProvider).toHaveBeenCalledWith('NewPass@123');
            expect(spyUsersRepository).toHaveBeenCalledWith(createdUser.id, 'new-hashed-password');
            expect(spyTokenProvider).toHaveBeenCalledWith(createdUser.id);

            expect(spyRevokeAccess).toHaveBeenCalledWith(createdUser.id);
            expect(spyRevokeRefresh).toHaveBeenCalledWith(createdUser.id, expect.any(String));

            expect(result.accessToken).toBe('new-access-token-after-change');
            expect(result.user.id).toBe(createdUser.id);
            expect(result.user).not.toHaveProperty('passwordHash');
        });
    });

    describe('[method]: #revokeByRawToken', () => {
        it('deve lançar 401 quando o token pertence a outro usuário (proteção contra revogação cruzada no logout)', async () => {
            const rawToken = 'raw-token-other-user';
            const hashedToken = hashToken(rawToken);
            await refreshTokensRepository.create('user-owner', hashedToken, new Date(Date.now() + 100000), IP, null, null, null, null, null);

            const spyRevokeToken = vi.spyOn(refreshTokensRepository, 'revokeToken');

            await expect(authenticationService.revokeByRawToken(rawToken, 'attacker-user')).rejects.toMatchObject({
                message: 'Refresh token não encontrado.',
                statusCode: 401,
            });

            expect(spyRevokeToken).not.toHaveBeenCalled();
        });

        it('deve lançar 401 quando o token não é encontrado', async () => {
            await expect(authenticationService.revokeByRawToken('raw-token-fake')).rejects.toMatchObject({
                message: 'Refresh token não encontrado.',
                statusCode: 401,
            });
        });

        it('deve revogar o token normalmente quando ele ainda está ativo (fluxo padrão de logout)', async () => {
            const rawToken = 'raw-token-123';
            const hashedToken = hashToken(rawToken);
            const tokenId = await refreshTokensRepository.create('user-1', hashedToken, new Date(), IP, null, null, null, null, null);

            const spyRevokeToken = vi.spyOn(refreshTokensRepository, 'revokeToken');
            const spyRevokeAllTokensByUser = vi.spyOn(refreshTokensRepository, 'revokeAllTokensByUser');

            await authenticationService.revokeByRawToken(rawToken);

            expect(spyRevokeToken).toHaveBeenCalledWith(tokenId, undefined, true);
            expect(spyRevokeAllTokensByUser).not.toHaveBeenCalled();
        });

        it('não deve re-revogar (nem lançar erro) quando o token já revogado está dentro do grace period', async () => {
            const now = new Date('2026-07-01T09:00:00.000Z');
            vi.useFakeTimers();
            vi.setSystemTime(now);

            const rawToken = 'raw-token-123';
            const hashedToken = hashToken(rawToken);
            await refreshTokensRepository.create('user-1', hashedToken, new Date(now.getTime() + 100000), IP, null, null, null, null, null);
            refreshTokensRepository.items[0].revokedAt = new Date(now.getTime() - 5 * 1000);

            const spyRevokeToken = vi.spyOn(refreshTokensRepository, 'revokeToken');
            const spyRevokeAllTokensByUser = vi.spyOn(refreshTokensRepository, 'revokeAllTokensByUser');

            await expect(authenticationService.revokeByRawToken(rawToken)).resolves.toBeUndefined();

            expect(spyRevokeToken).not.toHaveBeenCalled();
            expect(spyRevokeAllTokensByUser).not.toHaveBeenCalled();
        });

        it('deve tolerar exatamente no limite do grace period (diffInSeconds === GRACE_PERIOD_SECONDS)', async () => {
            const now = new Date('2026-07-01T09:00:00.000Z');
            vi.useFakeTimers();
            vi.setSystemTime(now);

            const rawToken = 'raw-token-123';
            const hashedToken = hashToken(rawToken);
            await refreshTokensRepository.create('user-1', hashedToken, new Date(now.getTime() + 100000), IP, null, null, null, null, null);

            refreshTokensRepository.items[0].revokedAt = new Date(now.getTime() - env.GRACE_PERIOD_SECONDS * 1000);

            const spyRevokeToken = vi.spyOn(refreshTokensRepository, 'revokeToken');
            const spyRevokeAllTokensByUser = vi.spyOn(refreshTokensRepository, 'revokeAllTokensByUser');

            await expect(authenticationService.revokeByRawToken(rawToken)).resolves.toBeUndefined();

            expect(spyRevokeToken).not.toHaveBeenCalled();
            expect(spyRevokeAllTokensByUser).not.toHaveBeenCalled();
        });

        it('deve revogar todas as sessões do usuário e lançar 401 quando o reuso ocorre além do grace period', async () => {
            const now = new Date('2026-07-01T09:00:00.000Z');
            vi.useFakeTimers();
            vi.setSystemTime(now);

            const rawToken = 'raw-token-123';
            const hashedToken = hashToken(rawToken);
            await refreshTokensRepository.create('user-stolen', hashedToken, new Date(now.getTime() + 100000), IP, null, null, null, null, null);

            refreshTokensRepository.items[0].revokedAt = new Date(now.getTime() - (env.GRACE_PERIOD_SECONDS + 1) * 1000);

            const spyRevokeToken = vi.spyOn(refreshTokensRepository, 'revokeToken');
            const spyRevokeAllTokensByUser = vi.spyOn(refreshTokensRepository, 'revokeAllTokensByUser');
            const spyRevokeAllAccessTokens = vi.spyOn(userSessionsRevocationProvider, 'revokeAllTokens');
            const spyRevokeTrustedDevices = vi.spyOn(trustedDevicesRepository, 'revokeAllByUser');

            await expect(authenticationService.revokeByRawToken(rawToken)).rejects.toMatchObject({
                message: 'Refresh token inválido ou já utilizado.',
                statusCode: 401,
            });

            expect(spyRevokeAllTokensByUser).toHaveBeenCalledWith('user-stolen');
            expect(spyRevokeAllAccessTokens).toHaveBeenCalledWith('user-stolen');
            expect(spyRevokeTrustedDevices).toHaveBeenCalledWith('user-stolen');
            expect(spyRevokeToken).not.toHaveBeenCalled();
        });

        it('GRACE PERIOD: deve revogar também a sessão substituta (RT2) e limpar o cache ao fazer logout com RT1 recém-rotacionado', async () => {
            const rawToken = 'raw-token-rt1-logout';
            await refreshTokensRepository.create('user-1', hashToken(rawToken), new Date(Date.now() + 60_000), IP, null, null, null, null, null);
            vi.spyOn(tokenProvider, 'generate').mockReturnValue('access-token-rt2');

            await authenticationService.refresh(rawToken, IP, USER_AGENT);
            const replacementSession = refreshTokensRepository.items[1];

            await authenticationService.revokeByRawToken(rawToken, 'user-1');

            expect(replacementSession.revokedAt).not.toBeNull();
            expect(userSessionsRevocationProvider.revokeSession).toHaveBeenCalledWith(replacementSession.id);
            expect(refreshGraceCacheProvider.del).toHaveBeenCalledWith(hashToken(rawToken));
        });
    });

    describe('revokeSessionsService', () => {
        it('deve sempre revogar todos os access tokens (sessões) do usuário primeiro, independentemente dos parâmetros', async () => {
            const spyRevokeAllAccessTokens = vi.spyOn(userSessionsRevocationProvider, 'revokeAllTokens');
            await authenticationService.revokeSessionsService('user-1', false);

            expect(spyRevokeAllAccessTokens).toHaveBeenCalledWith('user-1');
        });

        it('deve manter apenas a sessão e o trustedDevice atuais vivos quando keepCurrentSession=true e os tokens são informados', async () => {
            const spyTokenProvider = vi.spyOn(tokenProvider, 'generate').mockReturnValue('preserved-session-token');
            const spyRefreshTokenRepository = vi.spyOn(refreshTokensRepository, 'revokeAllTokensByUser');
            const spyRevokeTrustedDevices = vi.spyOn(trustedDevicesRepository, 'revokeAllByUser');

            const result = await authenticationService.revokeSessionsService('user-1', true, 'current-raw-refresh-token', 'current-trusted-device');

            expect(spyRefreshTokenRepository).toHaveBeenCalledWith('user-1', hashToken('current-raw-refresh-token'));
            expect(spyRevokeTrustedDevices).toHaveBeenCalledWith('user-1', hashToken('current-trusted-device'));
            expect(spyTokenProvider).toHaveBeenCalledWith('user-1');
            expect(result).toEqual({ accessToken: 'preserved-session-token' });
        });

        it('deve cair no logout global quando keepCurrentSession=true mas currentRefreshToken não é informado', async () => {
            const spyRefreshTokenRepository = vi.spyOn(refreshTokensRepository, 'revokeAllTokensByUser');
            const spyRevokeTrustedDevices = vi.spyOn(trustedDevicesRepository, 'revokeAllByUser');
            const spyTokenProvider = vi.spyOn(tokenProvider, 'generate');

            const result = await authenticationService.revokeSessionsService('user-1', true, undefined);

            expect(spyRefreshTokenRepository).toHaveBeenCalledWith('user-1');
            expect(spyRevokeTrustedDevices).toHaveBeenCalledWith('user-1');
            expect(spyTokenProvider).not.toHaveBeenCalledWith('user-1', expect.any(String));
            expect(tokenProvider.generate).not.toHaveBeenCalled();
            expect(result).toEqual({ accessToken: null });
        });

        it('deve destruir todos os refresh tokens e dispositivos confiáveis quando keepCurrentSession=false, mesmo se currentRefreshToken for informado', async () => {
            const spyRefreshTokenRepository = vi.spyOn(refreshTokensRepository, 'revokeAllTokensByUser');
            const spyRevokeTrustedDevices = vi.spyOn(trustedDevicesRepository, 'revokeAllByUser');
            const spyTokenProvider = vi.spyOn(tokenProvider, 'generate');

            const result = await authenticationService.revokeSessionsService('user-1', false, 'some-refresh-token');

            expect(spyRefreshTokenRepository).toHaveBeenCalledWith('user-1');
            expect(spyRevokeTrustedDevices).toHaveBeenCalledWith('user-1');
            expect(spyTokenProvider).not.toHaveBeenCalledWith('user-1', expect.any(String));
            expect(tokenProvider.generate).not.toHaveBeenCalled();
            expect(result).toEqual({ accessToken: null });
        });
    });

    describe('[methods]: #listActiveSessions, #revokeSessionById & #listLoginAttempts', () => {
        it('deve listar apenas sessões ativas do usuário sem expor hashedToken e marcando isCurrent', async () => {
            const future = new Date(Date.now() + 60_000 * 60);
            const past = new Date(Date.now() - 60_000);
            const currentRaw = 'current-session-raw';

            await refreshTokensRepository.create('user-1', hashToken(currentRaw), future, IP, null, null, null, 'Windows', 'desktop');
            await refreshTokensRepository.create('user-1', hashToken('other-session'), future, IP, null, null, null, 'iOS', 'mobile');
            await refreshTokensRepository.create('user-1', hashToken('expired-session'), past, IP, null, null, null, 'Linux', 'desktop');
            await refreshTokensRepository.create('user-2', hashToken('another-user'), future, IP, null, null, null, 'Linux', 'desktop');

            const sessions = await authenticationService.listActiveSessions('user-1', currentRaw);

            expect(sessions).toHaveLength(2);
            expect(sessions.every((s) => !('hashedToken' in s))).toBe(true);
            expect(sessions.filter((s) => s.isCurrent)).toHaveLength(1);
        });

        it('deve revogar uma sessão específica pertencente ao usuário, invalidar seu sid e impedir refresh mesmo dentro do grace period', async () => {
            const future = new Date(Date.now() + 60_000 * 60);
            const rawTarget = 's1-raw-token';
            const sessionId = await refreshTokensRepository.create('user-1', hashToken(rawTarget), future, IP, null, null, null, null, null);
            const otherSessionId = await refreshTokensRepository.create('user-2', hashToken('s2'), future, IP, null, null, null, null, null);
            const spyRevokeSession = vi.spyOn(userSessionsRevocationProvider, 'revokeSession');

            await authenticationService.revokeSessionById('user-1', sessionId);
            const revokedRecord = await refreshTokensRepository.findById(sessionId);
            expect(revokedRecord?.revokedAt).not.toBeNull();
            expect(spyRevokeSession).toHaveBeenCalledWith(sessionId);

            await expect(authenticationService.refresh(rawTarget, IP, USER_AGENT)).rejects.toMatchObject({
                statusCode: 401,
            });

            await expect(authenticationService.revokeSessionById('user-1', otherSessionId)).rejects.toMatchObject({
                statusCode: 404,
            });
        });

        it('deve listar o histórico paginado de login_attempts do usuário', async () => {
            await loginAttemptsRepository.generateAttempt('success', IP, null, null, null, 'Windows', 'desktop', 'u1@example.com', 'user-1');
            await loginAttemptsRepository.generateAttempt('fail', IP, null, null, null, 'Windows', 'desktop', 'u1@example.com', 'user-1');
            await loginAttemptsRepository.generateAttempt('success', IP, null, null, null, 'Linux', 'desktop', 'u2@example.com', 'user-2');

            const result = await authenticationService.listLoginAttempts('user-1', 1, 10);

            expect(result.attempts).toHaveLength(2);
            expect(result.meta).toEqual({ page: 1, limit: 10, total: 2, totalPages: 1 });
        });
    });
});
