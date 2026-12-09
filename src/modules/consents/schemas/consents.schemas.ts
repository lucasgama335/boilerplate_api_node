import z from 'zod';

export const CONSENT_TYPES = ['terms_of_service', 'privacy_policy', 'marketing', 'data_processing'] as const;

export const registerConsentSchema = z.object({
    type: z.enum(CONSENT_TYPES, {
        message: 'Tipo de consentimento inválido. Valores aceitos: terms_of_service, privacy_policy, marketing, data_processing.',
    }),
    version: z
        .string('A versão do termo/consentimento é obrigatória.')
        .trim()
        .min(1, 'A versão do termo/consentimento não pode estar vazia.')
        .max(50, 'A versão deve ter no máximo 50 caracteres.'),
});

export const consentTypeParamSchema = z.object({
    type: z.enum(CONSENT_TYPES, {
        message: 'Tipo de consentimento inválido. Valores aceitos: terms_of_service, privacy_policy, marketing, data_processing.',
    }),
});

export type RegisterConsentDTO = z.infer<typeof registerConsentSchema>;
export type ConsentTypeParamDTO = z.infer<typeof consentTypeParamSchema>;
