import { describe, expect, it } from 'vitest';
import { confirmTwoFactorSchema, twoFactorPasswordSchema, verifyTwoFactorLoginSchema } from '../schemas/two-factor.schemas';

describe('[UNIT TEST]: Schemas de 2FA (two-factor.schemas)', () => {
    describe('confirmTwoFactorSchema', () => {
        it('deve aceitar código numérico de 6 dígitos (fazendo trim)', () => {
            const parsed = confirmTwoFactorSchema.parse({ code: ' 123456 ' });
            expect(parsed.code).toBe('123456');
        });

        it('deve rejeitar códigos com letras ou tamanho diferente de 6', () => {
            expect(confirmTwoFactorSchema.safeParse({ code: '12345' }).success).toBe(false);
            expect(confirmTwoFactorSchema.safeParse({ code: '12345a' }).success).toBe(false);
            expect(confirmTwoFactorSchema.safeParse({}).success).toBe(false);
        });
    });

    describe('twoFactorPasswordSchema', () => {
        it('deve aceitar senha não vazia até 128 caracteres', () => {
            expect(twoFactorPasswordSchema.safeParse({ password: 'MyPassword@123' }).success).toBe(true);
        });

        it('deve rejeitar senha vazia ou acima de 128 caracteres', () => {
            expect(twoFactorPasswordSchema.safeParse({ password: '' }).success).toBe(false);
            expect(twoFactorPasswordSchema.safeParse({ password: 'a'.repeat(129) }).success).toBe(false);
        });
    });

    describe('verifyTwoFactorLoginSchema', () => {
        const validChallengeToken = 'c'.repeat(64);

        it('deve aceitar login com código TOTP de 6 dígitos (mesmo com recoveryCode enviado como string vazia)', () => {
            const parsed = verifyTwoFactorLoginSchema.parse({
                challengeToken: validChallengeToken,
                code: '654321',
                recoveryCode: '',
            });

            expect(parsed).toEqual({
                challengeToken: validChallengeToken,
                code: '654321',
                recoveryCode: undefined,
                trustDevice: false,
            });
        });

        it('deve aceitar login com código de recuperação (mesmo com code enviado como string vazia)', () => {
            const parsed = verifyTwoFactorLoginSchema.parse({
                challengeToken: validChallengeToken,
                code: '   ',
                recoveryCode: 'ABCD-EFGH-23',
                trustDevice: true,
            });

            expect(parsed).toEqual({
                challengeToken: validChallengeToken,
                code: undefined,
                recoveryCode: 'ABCD-EFGH-23',
                trustDevice: true,
            });
        });

        it('deve rejeitar quando nem code nem recoveryCode forem informados (ou ambos vazios)', () => {
            const emptyBoth = verifyTwoFactorLoginSchema.safeParse({
                challengeToken: validChallengeToken,
                code: '',
                recoveryCode: '',
            });
            expect(emptyBoth.success).toBe(false);

            const omittedBoth = verifyTwoFactorLoginSchema.safeParse({
                challengeToken: validChallengeToken,
            });
            expect(omittedBoth.success).toBe(false);
        });

        it('deve rejeitar quando code e recoveryCode forem enviados simultaneamente', () => {
            const bothProvided = verifyTwoFactorLoginSchema.safeParse({
                challengeToken: validChallengeToken,
                code: '123456',
                recoveryCode: 'ABCD-EFGH-23',
            });
            expect(bothProvided.success).toBe(false);
        });
    });
});
