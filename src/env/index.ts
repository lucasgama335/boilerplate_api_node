import 'dotenv/config'; // Garante que o .env foi lido antes da validação
import { z } from 'zod';

const emptyToUndefined = <T extends z.ZodTypeAny>(schema: T) => z.preprocess((val) => (val === '' ? undefined : val), schema);

const envSchema = z.object({
    // Configurações do Servidor
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    SERVER_PORT: z.coerce.number().default(3333),
    TRUST_PROXY_HOPS: emptyToUndefined(z.coerce.number().int().min(0).default(0)),
    FRONTEND_URL: z.url('A URL do frontend deve ser uma URL válida'),
    LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
    SENTRY_DSN: emptyToUndefined(z.url().optional()),
    SENTRY_TRACES_SAMPLE_RATE: emptyToUndefined(z.coerce.number().min(0, 'Deve ser no mínimo 0').max(1, 'Deve ser no máximo 1').optional()), // Sem valor definido, o app.ts decide o default certo por ambiente / (baixo em produção pra economizar quota, alto em dev/test pra ver tudo).
    AUTH_ROUTE_PREFIX: z.string({
        error: 'O prefixo das rotas de autenticação não foi definido.',
    }),
    COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('strict'),
    DUMMY_HASH: z.string().default('$argon2id$v=19$m=65536,p=4,t=3$ov2rVR+AcpuDLmUn6skwHg$trsz7jJNUnKjVWSAz862t7wFWgcT1Z19LgXgITvZH7c'),
    GRACE_PERIOD_SECONDS: z.coerce.number().default(20),

    // Banco de Dados
    DATABASE_URL: z.url('A URL do banco de dados deve ser uma URL válida'),

    // Autenticação e Segurança
    JWT_SECRET: z.string().min(16, 'O JWT_SECRET deve ter no mínimo 16 caracteres para ser seguro'),
    ACCESS_TOKEN_EXPIRES_AT: z.string().default('15m'),
    REFRESH_TOKEN_EXPIRES_AT: z.coerce.number().default(7),
    EPHEMERAL_REFRESH_TOKEN_EXPIRES_HOURS: z.coerce.number().default(12),
    RESET_PASSWORD_TOKEN_EXPIRES_AT: z.string().default('30m'),
    CONFIRM_EMAIL_TOKEN_EXPIRES_AT: z.string().default('30m'),

    // Autenticação em Dois Fatores (2FA)
    TWO_FACTOR_ENCRYPTION_KEY: z.string().min(32, 'A TWO_FACTOR_ENCRYPTION_KEY deve ter no mínimo 32 caracteres para ser segura'),
    TOTP_ISSUER: z.string().default('Vértice'),
    TWO_FACTOR_SETUP_TTL_SECONDS: z.coerce.number().default(600), // 10 min para ler o QR e confirmar
    TWO_FACTOR_CHALLENGE_TTL_SECONDS: z.coerce.number().default(300), // 5 min para digitar o código no login
    TRUSTED_DEVICE_EXPIRES_DAYS: z.coerce.number().default(30),

    // Redis
    REDIS_HOST: z.string().default('localhost'),
    REDIS_PORT: z.coerce.number().default(6379),
    REDIS_PASSWORD: z.string().optional(),

    // Mail
    SMTP_HOST: z.string().default('smtp.example.com'),
    SMTP_PORT: z.coerce.number().default(587),
    SMTP_SECURE: z.enum(['true', 'false']).default('false'),
    SMTP_USER: z.string().default('user@example.com'),
    SMTP_PASS: z.string().default('password'),
    SMTP_FROM: z.string().default('noreply@example.com'),
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
    console.error('❌ Erro Crítico: Variáveis de ambiente inválidas ou ausentes.');
    console.error(_env.error.format());
    process.exit(1); // Derruba a aplicação instantaneamente
}

export const env = _env.data;
