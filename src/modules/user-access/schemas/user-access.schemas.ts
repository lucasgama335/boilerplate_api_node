import z from 'zod';

export const setUserPermissionsDTOSchema = z.object({
    permissions: z.array(z.uuid('Cada ID de permissão deve ser um UUID válido.')).max(100, 'Máximo de 100 permissões permitidas.'),
});

export const setUserDeniedPermissionsDTOSchema = z.object({
    permissions: z.array(z.uuid('Cada ID de permissão deve ser um UUID válido.')).max(100, 'Máximo de 100 permissões permitidas.'),
});
