import { boolean, index, inet, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';

// Tabela de Usuários
export const users = pgTable('users', {
    id: uuid('id').defaultRandom().primaryKey(),

    // Dados Pessoais
    firstName: varchar('first_name', { length: 100 }).notNull(),
    lastName: varchar('last_name', { length: 100 }).notNull(),
    phone: varchar('phone', { length: 30 }),

    // Credenciais
    email: varchar('email', { length: 255 }).notNull().unique(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),

    // Segurança Adicional Planejada (LGPD / Auth)
    isEmailConfirmed: boolean('is_email_confirmed').default(false).notNull(),
    isSuperUser: boolean('is_super_user').default(false).notNull(),
    totpSecret: varchar('totp_secret', { length: 255 }), // Nulo se 2FA desativado
    isTwoFactorEnabled: boolean('is_two_factor_enabled').default(false).notNull(),
    tokensRevokedAt: timestamp('tokens_revoked_at', { withTimezone: true }),

    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
});

// Tabela de Tokens de Atualização (Sessões)
export const refreshTokens = pgTable(
    'refresh_tokens',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        hashedToken: varchar('hashed_token', { length: 255 }).notNull().unique(),

        // Relacionamento com a tabela users
        userId: uuid('user_id')
            .notNull()
            .references(() => users.id, { onDelete: 'cascade' }), // Cascade garante estabilidade dos dados

        // Controle de Rotação e Validade
        expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
        isPersistent: boolean('is_persistent').default(true).notNull(),
        revokedAt: timestamp('revoked_at', { withTimezone: true }),

        // Identificação
        ipAddress: inet('ip_address').notNull(),
        city: text('city'),
        region: text('region'),
        country: text('country'),
        browser: text('browser'),
        os: text('os'),
        deviceType: text('device_type'),

        createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [index('refresh_tokens_user_id_idx').on(table.userId)], // 👇 Criamos um índice B-Tree na coluna user_id para otimizar buscas e revogações por usuário
);

// Tabela de Códigos de Recuperação 2FA (uso único, armazenados apenas como HMAC-SHA256)
export const userBackupCodes = pgTable(
    'user_backup_codes',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        userId: uuid('user_id')
            .notNull()
            .references(() => users.id, { onDelete: 'cascade' }),
        codeHash: varchar('code_hash', { length: 255 }).notNull(),
        usedAt: timestamp('used_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [index('user_backup_codes_user_id_idx').on(table.userId)],
);

// Tabela de Dispositivos Confiáveis (dispensa 2FA por 30 dias via cookie httpOnly dedicado)
export const trustedDevices = pgTable(
    'trusted_devices',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        userId: uuid('user_id')
            .notNull()
            .references(() => users.id, { onDelete: 'cascade' }),
        tokenHash: varchar('token_hash', { length: 255 }).notNull().unique(),
        expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
        revokedAt: timestamp('revoked_at', { withTimezone: true }),
        lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
        ipAddress: inet('ip_address').notNull(),
        browser: text('browser'),
        os: text('os'),
        deviceType: text('device_type'),
        createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [index('trusted_devices_user_id_idx').on(table.userId)],
);

export const loginAttemptsStatus = pgEnum('login_attempt_status', ['success', 'fail']);
export const loginAttempts = pgTable(
    'login_attempts',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        status: loginAttemptsStatus('status').notNull(),
        ipAddress: inet('ip_address').notNull(),

        // Identificação
        email: varchar('email', { length: 255 }),
        userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
        city: text('city'),
        region: text('region'),
        country: text('country'),
        browser: text('browser'),
        os: text('os'),
        deviceType: text('device_type'),

        createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [index('login_attempts_user_id_idx').on(table.userId)],
);

export const departments = pgTable('departments', {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 100 }).notNull().unique(),
    description: text('description'),
    createdById: uuid('created_by_id').references(() => users.id, { onDelete: 'set null' }),
    updatedById: uuid('updated_by_id').references(() => users.id, { onDelete: 'set null' }),

    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const userDepartments = pgTable(
    'user_departments',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        userId: uuid('user_id')
            .references(() => users.id, { onDelete: 'cascade' })
            .notNull(),
        departmentId: uuid('department_id')
            .references(() => departments.id, { onDelete: 'cascade' })
            .notNull(),
        grantedById: uuid('granted_by_id').references(() => users.id, { onDelete: 'set null' }),

        createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [uniqueIndex('user_departments_user_id_department_id_idx').on(table.userId, table.departmentId)],
);

export const permissions = pgTable('permissions', {
    id: uuid('id').defaultRandom().primaryKey(),
    code: varchar('code', { length: 150 }).unique().notNull(),
    description: text('description').notNull(),

    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const userPermissions = pgTable(
    'user_permissions',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        userId: uuid('user_id')
            .references(() => users.id, { onDelete: 'cascade' })
            .notNull(),
        permissionId: uuid('permission_id')
            .references(() => permissions.id, { onDelete: 'cascade' })
            .notNull(),
        grantedById: uuid('granted_by_id').references(() => users.id, { onDelete: 'set null' }),

        createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [uniqueIndex('user_permissions_user_id_permission_id_idx').on(table.userId, table.permissionId)],
);

export const departmentPermissions = pgTable(
    'department_permissions',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        departmentId: uuid('department_id')
            .references(() => departments.id, { onDelete: 'cascade' })
            .notNull(),
        permissionId: uuid('permission_id')
            .references(() => permissions.id, { onDelete: 'cascade' })
            .notNull(),

        createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [uniqueIndex('department_permissions_department_id_permission_id_idx').on(table.departmentId, table.permissionId)],
);

export const userDeniedPermissions = pgTable(
    'user_denied_permissions',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        userId: uuid('user_id')
            .references(() => users.id, { onDelete: 'cascade' })
            .notNull(),
        permissionId: uuid('permission_id')
            .references(() => permissions.id, { onDelete: 'cascade' })
            .notNull(),
        deniedById: uuid('denied_by_id').references(() => users.id, { onDelete: 'set null' }),

        createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [uniqueIndex('user_denied_permissions_user_id_permission_id_idx').on(table.userId, table.permissionId)],
);

// Tabela de Registro de Consentimentos e Termos (LGPD Art. 8º & Art. 18, IX)
export const consentType = pgEnum('consent_type', ['terms_of_service', 'privacy_policy', 'marketing', 'data_processing']);
export const userConsents = pgTable(
    'user_consents',
    {
        id: uuid('id').defaultRandom().primaryKey(),
        userId: uuid('user_id')
            .notNull()
            .references(() => users.id, { onDelete: 'cascade' }),
        type: consentType('type').notNull(),
        version: varchar('version', { length: 50 }).notNull(),
        ipAddress: inet('ip_address').notNull(),
        userAgent: text('user_agent'),
        acceptedAt: timestamp('accepted_at', { withTimezone: true }).defaultNow().notNull(),
        revokedAt: timestamp('revoked_at', { withTimezone: true }),
    },
    (table) => [index('user_consents_user_id_type_idx').on(table.userId, table.type)],
);
