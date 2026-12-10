# File: .env

```bash
# SERVER
NODE_ENV='development'
SERVER_PORT='3333'
TRUST_PROXY_HOPS='0'
FRONTEND_URL='http://localhost:3000'

# LOG
LOG_LEVEL='error'
SENTRY_DSN='https://1894f810703dce19538f2db12643836e@o4511790972469248.ingest.us.sentry.io/4511790978564096'
SENTRY_TRACES_SAMPLE_RATE=

# AUTHENTICATION CONFIG
AUTH_ROUTE_PREFIX='/api/auth'
COOKIE_SAME_SITE='strict'
DUMMY_HASH = '$argon2id$v=19$m=65536,p=4,t=3$ov2rVR+AcpuDLmUn6skwHg$trsz7jJNUnKjVWSAz862t7wFWgcT1Z19LgXgITvZH7c'
GRACE_PERIOD_SECONDS = '20'
TOTP_ISSUER = 'Vértice'
TWO_FACTOR_SETUP_TTL_SECONDS='600' # 10 min para ler o QR e confirmar
TWO_FACTOR_CHALLENGE_TTL_SECONDS='300' # 5 min para digitar o
TRUSTED_DEVICE_EXPIRES_DAYS='30'

# DATABASE
DATABASE_URL='postgresql://postgres:root@localhost:5432/boilerplate_api'

# CRYPTOGRAPH
JWT_SECRET='olfkaoskcuacpçsacs5a84d89@'
TWO_FACTOR_ENCRYPTION_KEY='be3bcd1d7a74c658c5ae12d0d381be26399da05e7247a87a55928eee84d5a42a'
ACCESS_TOKEN_EXPIRES_AT='15m'
REFRESH_TOKEN_EXPIRES_AT='7'
RESET_PASSWORD_TOKEN_EXPIRES_AT='30m'

# REDIS
REDIS_HOST='localhost'
REDIS_PORT='6379'
REDIS_PASSWORD=''

# MAIL
SMTP_HOST='smtp.ethereal.email'
SMTP_PORT='587'
SMTP_SECURE='false' # true | false (development)
SMTP_USER='destin.moore74@ethereal.email'
SMTP_PASS='cQcAfWhfXJNCMF1Sma'
```

# File: .env.example

```bash
# SERVER
NODE_ENV='development'
SERVER_PORT='3333'
TRUST_PROXY_HOPS='0' # Em produção atrás de proxy reverso (Nginx/Cloudflare/ALB), defina o nº exato de saltos (ex: 1)
FRONTEND_URL='http://localhost:3000'

# LOG
LOG_LEVEL='info'
SENTRY_DSN='YOUR_SENTRY_URL'
SENTRY_TRACES_SAMPLE_RATE= # Opcional. Se não definida, usa 0.2 em produção e 1.0 nos demais ambientes.

# AUTHENTICATION CONFIG
AUTH_ROUTE_PREFIX='/api/auth'
COOKIE_SAME_SITE='strict' # strict | lax | none
DUMMY_HASH = 'GENERATE_A_HASH_WITH_ARGON2_AND_PUT_HERE'
GRACE_PERIOD_SECONDS = '20'
TOTP_ISSUER = 'Vértice'
TWO_FACTOR_SETUP_TTL_SECONDS='600' # 10 min para ler o QR e confirmar
TWO_FACTOR_CHALLENGE_TTL_SECONDS='300' # 5 min para digitar o código no login
TRUSTED_DEVICE_EXPIRES_DAYS='30'

# DATABASE
DATABASE_URL='postgresql://postgres:user@password:port/db_name'

# CRYPTOGRAPH
JWT_SECRET='YOUR_JWT_SECRET'
TWO_FACTOR_ENCRYPTION_KEY='YOUR_2FA_ENCRYPTION_KEY_MIN_32_CHARS'
ACCESS_TOKEN_EXPIRES_AT='15m'
REFRESH_TOKEN_EXPIRES_AT=7
EPHEMERAL_REFRESH_TOKEN_EXPIRES_HOURS=12
RESET_PASSWORD_TOKEN_EXPIRES_AT='30m'

# REDIS
REDIS_HOST='localhost'
REDIS_PORT='6379'
REDIS_PASSWORD=''

# MAIL
SMTP_HOST='smtp.example.com'
SMTP_PORT='587'
SMTP_SECURE='false' # true | false
SMTP_USER='user@example.com'
SMTP_PASS='password'
```

# File: .prettierrc

```
{
    "semi": true,
    "trailingComma": "all",
    "singleQuote": true,
    "printWidth": 180,
    "tabWidth": 4
}

```

# File: docker-compose.yml

```yaml
version: '3.8'

services:
    postgres:
        image: postgres:16-alpine
        container_name: boilerplate_postgres
        restart: unless-stopped
        ports:
            - '5432:5432'
        environment:
            POSTGRES_USER: ${DB_USER:-admin}
            POSTGRES_PASSWORD: ${DB_PASSWORD:-admin123}
            POSTGRES_DB: ${DB_NAME:-boilerplate_db}
        volumes:
            - postgres_data:/var/lib/postgresql/data

    redis:
        image: redis:7-alpine
        container_name: boilerplate_redis
        restart: unless-stopped
        ports:
            - '6379:6379'
        volumes:
            - redis_data:/data
        # Inicia o redis com persistência básica (Append Only File)
        command: redis-server --appendonly yes

# Definimos os volumes fora dos serviços para que o Docker os gerencie
# Isso garante que você não perca os dados se desligar os containers
volumes:
    postgres_data:
    redis_data:

```

# File: drizzle.config.ts

```typescript
import { env } from '@/env';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
    schema: './src/database/schema.ts',
    out: './drizzle', // Pasta onde os arquivos SQL das migrações serão gerados
    dialect: 'postgresql',
    dbCredentials: {
        url: env.DATABASE_URL as string,
    },
});

```

# File: eslint.config.mjs

```javascript
import eslint from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    eslint.configs.recommended,
    ...tseslint.configs.recommended,
    eslintConfigPrettier, // Deve vir sempre por último para sobrescrever regras visuais
    {
        rules: {
            // Aqui você pode endurecer ou afrouxar regras.
            // Como queremos um código seguro, vamos proibir o "any":
            '@typescript-eslint/no-explicit-any': 'error',

            // Avisa se houver variáveis declaradas e não usadas (ajuda a limpar o código)
            '@typescript-eslint/no-unused-vars': [
                'error',
                {
                    argsIgnorePattern: '^_',
                    varsIgnorePattern: '^_',
                    caughtErrorsIgnorePattern: '^_',
                },
            ],
        },
    },
    {
        // Ignora a pasta de build para o linter não analisar código compilado
        ignores: ['dist/', 'node_modules/'],
    },
);

```

# File: package.json

```json
{
    "name": "boilerplate-api",
    "version": "1.0.0",
    "description": "",
    "main": "index.js",
    "scripts": {
        "dev": "tsx watch src/server.ts",
        "build": "tsc && tsc-alias",
        "start": "node dist/src/server.js",
        "db:generate": "drizzle-kit generate",
        "db:push": "drizzle-kit push",
        "db:studio": "drizzle-kit studio",
        "db:migrate": "drizzle-kit migrate",
        "test": "vitest run",
        "test:watch": "vitest",
        "test:coverage": "vitest run --coverage",
        "lint": "eslint src/",
        "format": "prettier --write \"src/**/*.ts\"",
        "gen:module": "tsx scripts/generate-module.ts"
    },
    "keywords": [],
    "type": "commonjs",
    "dependencies": {
        "argon2": "^0.45.2",
        "cookie-parser": "^1.4.7",
        "cors": "^2.8.6",
        "dotenv": "^18.0.10",
        "drizzle-orm": "^0.45.4",
        "express": "^5.3.0",
        "express-rate-limit": "^8.7.5",
        "geoip-lite": "^2.0.3",
        "helmet": "^9.0.0",
        "ioredis": "^6.1.1",
        "jsonwebtoken": "^9.0.3",
        "nodemailer": "^10.6.6",
        "otpauth": "^9.6.0",
        "pg": "^8.23.1",
        "pino": "^10.4.0",
        "pino-http": "^11.0.0",
        "pino-roll": "^4.0.0",
        "rate-limit-redis": "^6.0.2",
        "ua-parser-js": "^2.0.11",
        "zod": "^4.6.7"
    },
    "devDependencies": {
        "@eslint/js": "^10.0.1",
        "@sentry/node": "^11.25.0",
        "@types/cookie-parser": "^1.4.10",
        "@types/cors": "^2.8.19",
        "@types/express": "^5.0.6",
        "@types/geoip-lite": "^1.4.4",
        "@types/jsonwebtoken": "^9.0.10",
        "@types/node": "^26.6.11",
        "@types/pg": "^8.23.1",
        "@types/supertest": "^7.2.1",
        "@types/ua-parser-js": "^0.7.39",
        "drizzle-kit": "^0.31.11",
        "eslint": "^10.16.0",
        "eslint-config-prettier": "^10.2.0",
        "pino-pretty": "^13.2.0",
        "prettier": "^3.10.2",
        "supertest": "^7.3.2",
        "tsc-alias": "^1.9.12",
        "tsx": "^4.23.15",
        "typescript": "~6.0.0",
        "typescript-eslint": "^8.75.0",
        "vitest": "^5.1.2"
    }
}

```

# File: src\@types\express.d.ts

```typescript
// Aqui estamos falando para o typescript que todas as
// requisições agora conterão um objeto usuário que terá um parâmetro id, ou seja,
// estamos expandindo as tipagens padrão do express
declare namespace Express {
    export interface Request {
        user: {
            id: string;
        };
    }
}

```

# File: src\common\app.ts

```typescript
import { env } from '@/env';
import * as Sentry from '@sentry/node';

// Inicialize o Sentry o mais cedo possível
const defaultTracesSampleRate = env.NODE_ENV === 'production' ? 0.2 : 1.0;
Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV || 'development',
    tracesSampleRate: env.SENTRY_TRACES_SAMPLE_RATE ?? defaultTracesSampleRate,
});

import { redisClient } from '@/common/infra/redis-client.provider';
import { logger } from '@/common/utils/logger';
import { testDatabaseConnection } from '@/database';
import { routes } from '@/routes';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { createHealthCheckHandler } from './http/health-check';
import { ensureTrustedOriginMiddleware } from './http/middlewares/ensure-trusted-origin-middleware';
import { errorHandler } from './http/middlewares/error-handler-middleware';

export const app = express();

app.set('trust proxy', env.TRUST_PROXY_HOPS); // Número reais de proxys que batem na API
app.use(helmet()); // Camada de segurança que modifica os headers
app.use(
    // Loga toda requisição (método, rota, status, duração). Antes só existia log quando dava erro — não tinha como ver tráfego normal nem correlacionar uma reclamação de usuário com o que aconteceu no servidor.
    pinoHttp({
        logger,
        customLogLevel: (_req, res, err) => {
            // classifica a gravidade dos erros a partir do status code
            if (err || res.statusCode >= 500) return 'error';
            if (res.statusCode >= 400) return 'warn';
            return 'info';
        },
    }),
);
app.use(
    cors({
        origin: env.FRONTEND_URL, // nunca '*' quando usa cookies/credentials
        credentials: true, // permite o navegador enviar/receber cookies
    }),
);
app.use(cookieParser());
app.use(ensureTrustedOriginMiddleware(env.FRONTEND_URL));
app.use(express.json()); // Permite que o Express entenda JSON no body da requisição
app.get(
    '/health',
    createHealthCheckHandler({
        checkDatabase: testDatabaseConnection,
        checkRedis: () => redisClient.ping(),
    }),
);
app.use('/api', routes); // Pluga o nosso Hub Central de rotas na aplicação com o prefixo '/api'
app.use(errorHandler); // O interceptador de erros sempre no final!

```

# File: src\common\composition-root.ts

```typescript
import { ensureAuthenticatedMiddleware } from '@/common/http/middlewares/ensure-authenticated-middleware';
import { GeoipLiteProvider } from '@/common/infra/providers/geo-location.provider';
import { Argon2Provider } from '@/common/infra/providers/hash.provider';
import { JsonWebTokenProvider } from '@/common/infra/providers/token.provider';
import { UaParserJsProvider } from '@/common/infra/providers/user-agent.provider';
import { redisClient } from '@/common/infra/redis-client.provider';
import { refreshTokenRepository, userDepartmentsRepository, userPermissionsRepository, userRepository } from '@/database/repositories';
import { OtpAuthTotpProvider } from '@/modules/authentication/providers/totp.provider';
import { TwoFactorStateProvider } from '@/modules/authentication/providers/two-factor-state.provider';
import { UserSessionsRevocationProvider } from '../modules/authentication/providers/authentication.provider';
import { RefreshGraceCacheProvider } from '../modules/authentication/providers/refresh-grace-cache.provider';
import { UserPermissionsProvider } from '../modules/user-access/providers/user-access.provider';
import { ensureAuthorizedMiddleware } from './http/middlewares/ensure-authorized-middleware';
import { ensureEmailConfirmedMiddleware } from './http/middlewares/ensure-email-confirmed-middleware';
import { createRateLimiterFactory } from './http/middlewares/rate-limiter.middleware';
import { MailProvider, mailTransporter } from './infra/providers/mail.provider';

export const hashProvider = new Argon2Provider();
export const tokenProvider = new JsonWebTokenProvider();
export const geolocationProvider = new GeoipLiteProvider();
export const userAgentProvider = new UaParserJsProvider();
export const userSessionRevocationProvider = new UserSessionsRevocationProvider(userRepository, redisClient, refreshTokenRepository);
export const userPermissionsProvider = new UserPermissionsProvider(userPermissionsRepository, userDepartmentsRepository, redisClient);
export const totpProvider = new OtpAuthTotpProvider();
export const mailProvider = new MailProvider(mailTransporter());

export const createRateLimiter = createRateLimiterFactory(redisClient);
export const authMiddleware = ensureAuthenticatedMiddleware(tokenProvider, userSessionRevocationProvider);
export const emailConfirmationMiddleware = ensureEmailConfirmedMiddleware(userRepository);
export const authorize = (requiredPermissions: string[]) => ensureAuthorizedMiddleware(userPermissionsProvider, requiredPermissions);

export const refreshGraceCacheProvider = new RefreshGraceCacheProvider(redisClient);
export const twoFactorStateProvider = new TwoFactorStateProvider(redisClient);

```

# File: src\common\exceptions\AppError.ts

```typescript
export class AppError extends Error {
    public readonly statusCode: number;

    constructor(message: string, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;

        // Boa prática: renomear o erro para facilitar a leitura no console
        this.name = 'AppError';
    }
}

```

# File: src\common\http\health-check.ts

```typescript
import { Request, Response } from 'express';

export interface HealthCheckDeps {
    checkDatabase: () => Promise<void>;
    checkRedis: () => Promise<string>;
}

export function createHealthCheckHandler({ checkDatabase, checkRedis }: HealthCheckDeps) {
    return async (_req: Request, res: Response): Promise<Response> => {
        const [dbResult, redisResult] = await Promise.allSettled([checkDatabase(), checkRedis()]);

        const databaseStatus = dbResult.status === 'fulfilled' ? 'up' : 'down';
        const redisStatus = redisResult.status === 'fulfilled' ? 'up' : 'down';

        const status = databaseStatus === 'down' ? 'error' : redisStatus === 'down' ? 'degraded' : 'ok';
        const httpStatus = databaseStatus === 'down' ? 503 : 200;

        return res.status(httpStatus).json({
            status,
            uptime: Math.floor(process.uptime()),
            timestamp: new Date().toISOString(),
            services: {
                database: databaseStatus,
                redis: redisStatus,
            },
        });
    };
}

```

# File: src\common\http\middlewares\ensure-authenticated-middleware.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { ITokenProvider } from '@/common/infra/providers/token.provider';
import { IUserSessionsRevocationProvider } from '@/modules/authentication/providers/authentication.provider';
import { NextFunction, Request, Response } from 'express';

interface TokenPayload {
    sub: string;
    sid?: string;
    iat: number;
    iatMs?: number;
    exp: number;
}

export function ensureAuthenticatedMiddleware(tokenProvider: ITokenProvider, userSessionRevocationProvider: IUserSessionsRevocationProvider) {
    return async (req: Request, _res: Response, next: NextFunction) => {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            throw new AppError('Token JWT não informado.', 401);
        }

        const [, token] = authHeader.split(' ');
        // 1. Tenta decodificar o token. Se falhar (expirado, assinatura inválida, etc),
        // o catch captura e retorna o erro correto.
        let decoded: TokenPayload;
        try {
            decoded = tokenProvider.verify(token) as TokenPayload;
        } catch {
            throw new AppError('Token JWT inválido ou expirado.', 401);
        }

        // 2. Agora fazemos a checagem de revogação FORA do try/catch.
        // Se disparar o AppError aqui, ele vai direto para o handler global de erros da API.
        const revokedAt = await userSessionRevocationProvider.getRevokedAt(decoded.sub);

        if (revokedAt) {
            const tokenIssuedAtMs = typeof decoded.iatMs === 'number' ? decoded.iatMs : decoded.iat * 1000;
            if (tokenIssuedAtMs <= revokedAt.getTime()) {
                throw new AppError('Sessão revogada. Faça login novamente.', 401);
            }
        }

        if (decoded.sid && (await userSessionRevocationProvider.isSessionRevoked(decoded.sid))) {
            throw new AppError('Sessão revogada. Faça login novamente.', 401);
        }

        // 3. Tudo certo! Passou em todas as validações, podemos injetar o user na Request.
        req.user = { id: decoded.sub };

        return next();
    };
}

```

# File: src\common\http\middlewares\ensure-authorized-middleware.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { IUserPermissionsProvider } from '@/modules/user-access/providers/user-access.provider';
import { NextFunction, Request, Response } from 'express';

export function ensureAuthorizedMiddleware(permissionsProvider: IUserPermissionsProvider, requiredPermissions: string[]) {
    return async (req: Request, _res: Response, next: NextFunction) => {
        const userId = req.user?.id;

        // Fallback de segurança caso o desenvolvedor esqueça de colocar
        // o authMiddleware antes deste middleware na rota.
        if (!userId) {
            throw new AppError('Usuário não autenticado.', 401);
        }

        // Se a rota não exige nenhuma permissão, passa direto
        if (requiredPermissions.length === 0) {
            return next();
        }

        // 1. Busca as permissões em 1ms no Redis (ou no banco se der Cache Miss)
        const userPermissions = await permissionsProvider.getPermissions(userId);

        // Se o Redis devolveu o curinga, é Super Admin! Passa direto.
        if (userPermissions.includes('*')) {
            return next();
        }

        // 2. Verifica se o usuário tem TODAS as permissões exigidas no Array (Lógica AND)
        const hasAllPermissions = requiredPermissions.every((required) => userPermissions.includes(required));

        if (!hasAllPermissions) {
            throw new AppError('Acesso negado. Você não possui permissão para realizar esta ação.', 403);
        }

        return next();
    };
}

```

# File: src\common\http\middlewares\ensure-email-confirmed-middleware.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { IUsersRepository } from '@/modules/users/repositories/users.repository';
import { NextFunction, Request, Response } from 'express';

export function ensureEmailConfirmedMiddleware(userRepository: IUsersRepository) {
    return async (req: Request, _res: Response, next: NextFunction) => {
        const userId = req.user?.id;

        if (!userId) {
            throw new AppError('Token JWT não informado ou inválido.', 401);
        }

        // Busca o usuário no banco para verificar o status atual de confirmação
        const user = await userRepository.findById(userId);

        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        if (!user.isEmailConfirmed) {
            throw new AppError('Acesso negado. Por favor, confirme seu e-mail para realizar esta ação.', 403);
        }

        return next();
    };
}

```

# File: src\common\http\middlewares\ensure-trusted-origin-middleware.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { NextFunction, Request, Response } from 'express';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function parseOrigin(urlValue: string): string | null {
    try {
        return new URL(urlValue).origin;
    } catch {
        return null;
    }
}

/**
 * Defesa em profundidade contra CSRF para requisições mutáveis (POST/PUT/PATCH/DELETE),
 * especialmente crítica caso COOKIE_SAME_SITE seja configurado como 'lax' ou 'none'.
 */
export function ensureTrustedOriginMiddleware(allowedFrontendUrl: string) {
    const allowedOrigin = parseOrigin(allowedFrontendUrl);
    if (!allowedOrigin) {
        throw new Error(`FRONTEND_URL inválida para validação de origem: ${allowedFrontendUrl}`);
    }

    return (req: Request, _res: Response, next: NextFunction) => {
        if (SAFE_METHODS.has(req.method.toUpperCase())) {
            return next();
        }

        const originHeader = req.headers.origin;
        if (typeof originHeader === 'string' && originHeader.length > 0) {
            if (parseOrigin(originHeader) !== allowedOrigin) {
                throw new AppError('Origem da requisição não autorizada.', 403);
            }
            return next();
        }

        const refererHeader = req.headers.referer;
        if (typeof refererHeader === 'string' && refererHeader.length > 0) {
            if (parseOrigin(refererHeader) !== allowedOrigin) {
                throw new AppError('Origem da requisição não autorizada.', 403);
            }
            return next();
        }

        const secFetchSite = req.headers['sec-fetch-site'];
        if (secFetchSite === 'cross-site') {
            throw new AppError('Origem da requisição não autorizada.', 403);
        }

        if (secFetchSite === 'same-origin' || secFetchSite === 'same-site') {
            return next();
        }

        // Sem Origin, Referer ou Sec-Fetch-Site: se houver cookies sensíveis anexados,
        // exige prova de chamada programática (bloqueia <form method="POST"> com Referrer-Policy: no-referrer).
        const hasAuthCookies = Boolean(req.cookies?.refreshToken || req.cookies?.trustedDevice);
        if (hasAuthCookies) {
            const hasCustomHeader = Boolean(req.headers['x-requested-with'] || req.headers.authorization);
            const contentType = typeof req.headers['content-type'] === 'string' ? req.headers['content-type'].toLowerCase() : '';
            const isJsonRequest = contentType.includes('application/json');

            if (!hasCustomHeader && !isJsonRequest) {
                throw new AppError('Origem da requisição não autorizada.', 403);
            }
        }

        return next();
    };
}

```

# File: src\common\http\middlewares\error-handler-middleware.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { logger } from '@/common/utils/logger';
import { sanitizeBody } from '@/common/utils/sanitize-body';
import { env } from '@/env';
import * as Sentry from '@sentry/node';
import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

// Códigos SQLSTATE do Postgres que representam violação de integridade — não são bugs,
// são a constraint fazendo o trabalho dela (ex: corrida entre duas requisições tentando
// inserir o mesmo registro). Não vão pro Sentry por esse motivo.
const KNOWN_POSTGRES_ERROR_CODES: Record<string, { status: number; message: string }> = {
    '23505': { status: 409, message: 'Esse registro já existe.' },
    '23503': { status: 400, message: 'Um dos itens referenciados não existe.' },
    '23502': { status: 400, message: 'Um campo obrigatório não foi informado.' },
    '22P02': { status: 400, message: 'Um dos valores enviados tem formato inválido.' },
};

interface PostgresError extends Error {
    code?: string;
    detail?: string;
    constraint?: string;
}

function isPostgresError(err: unknown): err is PostgresError {
    return err instanceof Error && typeof (err as PostgresError).code === 'string' && /^[0-9A-Z]{5}$/.test((err as PostgresError).code!);
}

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
    // 1. É um erro operacional previsto pelas nossas regras de negócio?
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({ status: 'error', message: err.message });
    }

    // 2. SE FOR UM ERRO GERADO PELO ZOD (Validação de Schema)
    if (err instanceof ZodError) {
        return res.status(400).json({
            status: 'error',
            message: 'Erro de validação nos campos enviados.',
            errors: err.issues.map((issue) => ({
                field: issue.path.join('.'),
                message: issue.message,
            })),
        });
    }

    // 3. ERROS DE SYNTAX
    if (err instanceof SyntaxError && 'body' in err) {
        return res.status(400).json({
            status: 'error',
            message: 'O JSON enviado possui uma sintaxe inválida. Verifique vírgulas sobrantes ou aspas.',
        });
    }

    // 4. Erro de integridade do Postgres (constraint fazendo seu trabalho, não um bug)
    if (isPostgresError(err)) {
        // Registra o erro real internamente com todos os detalhes
        logger.warn(
            {
                code: err.code,
                detail: err.detail,
                constraint: err.constraint,
            },
            'Database Error',
        );

        // Se for um erro conhecido (ex: FK não encontrada, Unique Constraint),
        // devolve a mensagem opaca de cliente com o status correto (400 ou 409)
        // independentemente do ambiente de execução.
        if (err.code && KNOWN_POSTGRES_ERROR_CODES[err.code]) {
            const { status, message } = KNOWN_POSTGRES_ERROR_CODES[err.code];
            return res.status(status).json({
                status: 'error',
                message: message,
            });
        }

        const safeBody = sanitizeBody(req.body);
        const safeQuery = sanitizeBody(req.query);
        const sentryExtra = env.NODE_ENV === 'production' ? { params: req.params, query: safeQuery } : { body: safeBody, params: req.params, query: safeQuery };

        Sentry.captureException(err, {
            extra: sentryExtra,
            user: req.user ? { id: req.user.id } : undefined,
            tags: { route: req.originalUrl, method: req.method },
        });

        // Retorno genérico para qualquer outro erro de banco (foreign key, syntax, etc)
        return res.status(500).json({
            status: 'error',
            message: 'Erro interno no processamento de dados.',
        });
    }

    // 5. Erros não tratados (Bugs inesperados de código, falha no banco, etc.)
    const safeBody = sanitizeBody(req.body);
    const safeQuery = sanitizeBody(req.query);
    const sentryExtra = env.NODE_ENV === 'production' ? { params: req.params, query: safeQuery } : { body: safeBody, params: req.params, query: safeQuery };

    Sentry.captureException(err, {
        extra: sentryExtra,
        user: req.user ? { id: req.user.id } : undefined,
        tags: { route: req.originalUrl, method: req.method },
    });

    logger.error({ err, method: req.method, path: req.originalUrl, body: safeBody, userId: req.user?.id }, 'Unhandled Server Error');

    if (env.NODE_ENV === 'development') {
        console.error('🚨 [Unhandled Error]:', err); // Debug no terminal
    }

    return res.status(500).json({
        status: 'error',
        message: 'Ocorreu um erro interno no servidor. Nossa equipe já foi notificada.',
    });
}

```

# File: src\common\http\middlewares\rate-limiter.middleware.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { logger } from '@/common/utils/logger';
import { Request, RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { RedisStore, SendCommandFn } from 'rate-limit-redis';
import { withFailOpen } from './with-fail-open';

export interface IRedisCaller {
    call(command: string, ...args: string[]): Promise<unknown>;
}

export type RateLimiterScope = 'ip' | 'email' | 'userId';

export interface RateLimiterPolicy {
    scope: RateLimiterScope;
    windowMs: number;
    max: number;
    prefix: string;
    name?: string;
}

export interface FailOpenRateLimiter {
    middleware: RequestHandler;
    resetKey(key: string): Promise<void>;
}

export const getAccountKey = (email: string) => email.trim().toLowerCase();

const rateLimitHandlerIP = () => {
    throw new AppError('Muitas tentativas excedidas a partir deste IP. Tente novamente mais tarde.', 429);
};

const rateLimitHandlerAccount = () => {
    throw new AppError('Muitas tentativas excedidas desta conta. Tente novamente mais tarde.', 429);
};

const emailKeyGenerator = (req: Request) => {
    const email = typeof req.body?.email === 'string' ? req.body.email : 'unknown';
    return getAccountKey(email);
};

const userIdKeyGenerator = (req: Request) => req.user?.id ?? 'unknown';

const SCOPE_CONFIG: Record<RateLimiterScope, { handler: () => void; keyGenerator?: (req: Request) => string }> = {
    ip: { handler: rateLimitHandlerIP },
    email: { handler: rateLimitHandlerAccount, keyGenerator: emailKeyGenerator },
    userId: { handler: rateLimitHandlerAccount, keyGenerator: userIdKeyGenerator },
};

function createRedisSendCommand(client: IRedisCaller): SendCommandFn {
    return (async (...args: string[]) => {
        const [command, ...rest] = args;
        try {
            return await client.call(command!, ...rest);
        } catch (error: unknown) {
            if (command?.toUpperCase() === 'SCRIPT') {
                return 'dummy-sha-to-bypass-init-error';
            }
            throw error;
        }
    }) as SendCommandFn;
}

/**
 * Cria um factory de rate limiters (Redis + fallback em memória com fail-open)
 * desacoplado da instância concreta do Redis, facilitando testes e manutenção.
 */
export function createRateLimiterFactory(client: IRedisCaller) {
    const sendCommand = createRedisSendCommand(client);

    return function createRateLimiter(policy: RateLimiterPolicy): FailOpenRateLimiter {
        const scopeConfig = SCOPE_CONFIG[policy.scope];
        const limiterName = policy.name ?? policy.prefix.replace(/^rl:/, '').replace(/:$/, '').replaceAll(':', '-');

        const baseOptions = {
            windowMs: policy.windowMs,
            max: policy.max,
            standardHeaders: true,
            legacyHeaders: false,
            keyGenerator: scopeConfig.keyGenerator,
            handler: scopeConfig.handler,
        };

        const redisLimiter = rateLimit({
            ...baseOptions,
            store: new RedisStore({
                sendCommand,
                prefix: policy.prefix,
            }),
        });

        const memoryLimiter = rateLimit(baseOptions);

        return {
            middleware: withFailOpen(redisLimiter, memoryLimiter, limiterName),
            async resetKey(key: string): Promise<void> {
                try {
                    await redisLimiter.resetKey(key);
                } catch (error) {
                    logger.warn({ err: error, limiter: limiterName }, '[RateLimiter] Erro ao resetar chave no Redis (silenciado)');
                }

                try {
                    await memoryLimiter.resetKey(key);
                } catch (error) {
                    logger.warn({ err: error, limiter: limiterName }, '[RateLimiter] Erro ao resetar chave no Fallback (silenciado)');
                }
            },
        };
    };
}

```

# File: src\common\http\middlewares\validate-data-middleware.ts

```typescript
import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

export const validateDataMiddleware = <T extends z.ZodTypeAny>(schema: T) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        try {
            req.body = await schema.parseAsync(req.body);
            // Se passou com sucesso, o fluxo continua para o Controller
            return next();
        } catch (error) {
            // Se o Zod falhar, o erro (ZodError) é passado para o next(error).
            // O Express vai capturá-lo e enviá-lo direto para o nosso errorHandler global!
            return next(error);
        }
    };
};

```

# File: src\common\http\middlewares\validate-params-middleware.ts

```typescript
import { NextFunction, Request, Response } from 'express';
import { ParamsDictionary } from 'express-serve-static-core';
import { z } from 'zod';

export const validateParamsMiddleware = <T extends z.ZodTypeAny>(schema: T) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        try {
            // O Zod faz o parse e garantimos a compatibilidade com o ParamsDictionary do Express
            const parsedParams = await schema.parseAsync(req.params);
            req.params = parsedParams as ParamsDictionary;

            return next();
        } catch (error) {
            return next(error);
        }
    };
};

```

# File: src\common\http\middlewares\validate-query-middleware.ts

```typescript
import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

export const validateQueryMiddleware = <T extends z.ZodTypeAny>(schema: T) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        try {
            const parsedQuery = await schema.parseAsync(req.query);

            // No Express 5, req.query é um getter no prototype que re-parseia a URL a cada acesso.
            // Definir a propriedade diretamente na instância de req preserva os tipos convertidos
            // pelo Zod (boolean, number, Date, defaults) e remove campos não declarados.
            Object.defineProperty(req, 'query', {
                value: parsedQuery,
                writable: true,
                enumerable: true,
                configurable: true,
            });

            return next();
        } catch (error) {
            return next(error);
        }
    };
};

```

# File: src\common\http\middlewares\with-fail-open.ts

```typescript
// src/common/http/middlewares/with-fail-open.ts
import { AppError } from '@/common/exceptions/AppError';
import { logger } from '@/common/utils/logger';
import * as Sentry from '@sentry/node';
import { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Envolve um rate limiter para que, se o STORE (Redis) falhar por motivo de
 * infraestrutura, a requisição passe direto (fail-open) em vez de travar
 * o endpoint inteiro. Um 429 legítimo (limite realmente excedido) continua
 * sendo bloqueado normalmente, porque é um AppError intencional.
 */

const REPORT_INTERVAL_MS = 60_000;

export function withFailOpen(primary: RequestHandler, fallback: RequestHandler, limiterName: string): RequestHandler {
    // Throttle por instância de limiter: numa queda prolongada do Redis, evita
    // disparar centenas de eventos repetidos no Sentry em poucos minutos.
    let lastReportedAt = 0;

    return (req: Request, res: Response, next: NextFunction) => {
        primary(req, res, (err?: unknown) => {
            if (!err) {
                return next();
            }

            if (err instanceof AppError) {
                // Limite realmente excedido - erro intencional, repassa
                return next(err);
            }

            // Qualquer outro erro (ex: Redis fora do ar) = falha de infraestrutura
            const error = err as Error;
            logger.warn({ err: error, limiter: limiterName }, `[RateLimiter:${limiterName}] Store indisponível, aplicando fail-open`);

            const now = Date.now();
            if (now - lastReportedAt > REPORT_INTERVAL_MS) {
                lastReportedAt = now;
                Sentry.captureException(error, { tags: { component: 'rate-limiter', limiter: limiterName } });
            }

            return fallback(req, res, next);
        });
    };
}

```

# File: src\common\infra\providers\geo-location.provider.ts

```typescript
import geoip from 'geoip-lite';

export interface LocationInfo {
    city: string | null;
    region: string | null;
    country: string | null;
}

export interface IGeolocationProvider {
    lookup(ip: string): LocationInfo;
}

export class GeoipLiteProvider implements IGeolocationProvider {
    lookup(ip: string): LocationInfo {
        const result = geoip.lookup(ip);

        if (!result) {
            return { city: null, region: null, country: null }; // IP local (ex: ::1 em dev) não resolve
        }

        return {
            city: result.city || null,
            region: result.region || null,
            country: result.country || null,
        };
    }
}

```

# File: src\common\infra\providers\hash.provider.ts

```typescript
import argon2 from 'argon2';

export interface IHashProvider {
    hash(plainText: string): Promise<string>;
    compare(plainText: string, hashedValue: string): Promise<boolean>;
}

export class Argon2Provider implements IHashProvider {
    hash(plainText: string): Promise<string> {
        return argon2.hash(plainText);
    }

    compare(plainText: string, hashedValue: string): Promise<boolean> {
        return argon2.verify(hashedValue, plainText);
    }
}

```

# File: src\common\infra\providers\mail.provider.ts

```typescript
import { logger } from '@/common/utils/logger';
import { env } from '@/env';
import nodemailer from 'nodemailer';

export interface IMailProvider {
    sendMail(to: string, subject: string, body: string): Promise<void>;
}

export const mailTransporter = () => {
    return nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE === 'true' || false, // true for 465, false for other ports
        auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
        },
    });
};

export class MailProvider implements IMailProvider {
    constructor(private transporter: ReturnType<typeof mailTransporter>) {}

    async checkConnection(): Promise<boolean> {
        try {
            await this.transporter.verify();
            if (process.env.NODE_ENV === 'development') console.log('Conexão SMTP bem-sucedida.');
            return true;
        } catch (error) {
            if (process.env.NODE_ENV === 'development') console.error('Falha ao conectar ao servidor SMTP:', error);
            logger.info({ error }, 'Falha ao conectar ao servidor SMTP.');
            return false;
        }
    }

    async sendMail(to: string, subject: string, body: string): Promise<void> {
        if (await this.checkConnection()) {
            try {
                const mailResponse = await this.transporter.sendMail({
                    from: process.env.SMTP_FROM || 'Email Provider',
                    to,
                    subject,
                    html: body,
                });
                if (process.env.NODE_ENV === 'development') {
                    console.log('Email enviado:', mailResponse);
                    // Preview URL is only available when using an Ethereal test account
                    console.log('URL de Pre-visualização: %s', nodemailer.getTestMessageUrl(mailResponse));
                }
            } catch (error) {
                if (process.env.NODE_ENV === 'development') console.error('Erro ao enviar email:', error);
                logger.info({ error }, 'Erro ao enviar email. Verifique as configurações do servidor SMTP.');
                throw error;
            }
        }
    }
}

```

# File: src\common\infra\providers\token.provider.ts

```typescript
import { env } from '@/env';
import jwt, { SignOptions } from 'jsonwebtoken';

export interface ITokenProvider {
    generate(userId: string, sessionId?: string): string;
    generatePasswordResetToken(userId: string, passwordHash: string, lastLoginAt: Date | null): string;
    generateEmailConfirmationToken(userId: string, isEmailConfirmed: boolean): string;
    verify(token: string): { sub: string; sid?: string; iatMs?: number };
    verifyPasswordResetToken(token: string, passwordHash: string, lastLoginAt: Date | null): { sub: string };
    verifyEmailConfirmationToken(token: string, isEmailConfirmed: boolean): { sub: string };
    decode(token: string): { sub: string; sid?: string };
}

export class JsonWebTokenProvider implements ITokenProvider {
    generate(userId: string, sessionId?: string): string {
        const iatMs = Date.now();
        const payload = sessionId ? { sub: userId, sid: sessionId, iatMs } : { sub: userId, iatMs };
        return jwt.sign(payload, env.JWT_SECRET, {
            expiresIn: env.ACCESS_TOKEN_EXPIRES_AT as SignOptions['expiresIn'],
            algorithm: 'HS256',
        });
    }

    generatePasswordResetToken(userId: string, passwordHash: string, lastLoginAt: Date | null): string {
        const loginTimestamp = lastLoginAt ? lastLoginAt.getTime() : 0;
        const dynamicSecret = `${env.JWT_SECRET}-${passwordHash}-${loginTimestamp}`;

        return jwt.sign({ sub: userId }, dynamicSecret, {
            expiresIn: env.RESET_PASSWORD_TOKEN_EXPIRES_AT as SignOptions['expiresIn'],
            algorithm: 'HS256',
        });
    }

    generateEmailConfirmationToken(userId: string, isEmailConfirmed: boolean): string {
        const dynamicSecret = `${env.JWT_SECRET}-${isEmailConfirmed}`;

        return jwt.sign({ sub: userId, purpose: 'email-confirmation' }, dynamicSecret, {
            expiresIn: env.CONFIRM_EMAIL_TOKEN_EXPIRES_AT as SignOptions['expiresIn'], // Expira em 24 horas
            algorithm: 'HS256',
        });
    }

    verify(token: string): { sub: string; sid?: string; iatMs?: number } {
        const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
        return decoded as { sub: string; sid?: string; iatMs?: number };
    }

    verifyPasswordResetToken(token: string, passwordHash: string, lastLoginAt: Date | null): { sub: string } {
        const loginTimestamp = lastLoginAt ? lastLoginAt.getTime() : 0;
        const dynamicSecret = `${env.JWT_SECRET}-${passwordHash}-${loginTimestamp}`;

        const decoded = jwt.verify(token, dynamicSecret, { algorithms: ['HS256'] });
        return decoded as { sub: string };
    }

    verifyEmailConfirmationToken(token: string, isEmailConfirmed: boolean): { sub: string } {
        const dynamicSecret = `${env.JWT_SECRET}-${isEmailConfirmed}`;
        const decoded = jwt.verify(token, dynamicSecret, { algorithms: ['HS256'] });
        return decoded as { sub: string };
    }

    decode(token: string): { sub: string } {
        const decoded = jwt.decode(token);
        return decoded as { sub: string };
    }
}

```

# File: src\common\infra\providers\user-agent.provider.ts

```typescript
import { UAParser } from 'ua-parser-js';

export interface DeviceInfo {
    browser: string | null;
    os: string | null;
    deviceType: string | null;
}

export interface IUserAgentProvider {
    parse(userAgentString: string): DeviceInfo;
}

export class UaParserJsProvider implements IUserAgentProvider {
    parse(userAgentString: string): DeviceInfo {
        const result = UAParser(userAgentString);
        return {
            browser: result.browser.name ?? null,
            os: result.os.name ?? null,
            deviceType: result.device.type ?? 'desktop', // sem tipo definido geralmente é desktop
        };
    }
}

```

# File: src\common\infra\redis-client.provider.ts

```typescript
import { logger } from '@/common/utils/logger';
import { env } from '@/env';
import * as Sentry from '@sentry/node';
import Redis from 'ioredis';

export const redisClient = new Redis({
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD,
    lazyConnect: true,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => Math.min(times * 200, 2000),
});

// O ioredis reconecta sozinho (retryStrategy acima), então numa queda prolongada
// este handler dispara com muita frequência. Throttle simples pra não estourar
// quota do Sentry — o log continua registrando toda ocorrência, só o alerta é espaçado.
let lastReportedAt = 0;
const REPORT_INTERVAL_MS = 60_000;

redisClient.on('error', (err) => {
    logger.error({ err }, 'Erro de conexão com o Redis');

    const now = Date.now();
    if (now - lastReportedAt > REPORT_INTERVAL_MS) {
        lastReportedAt = now;
        Sentry.captureException(err, { tags: { component: 'redis-client' } });
    }
});

```

# File: src\common\jobs\session-cleanup.job.ts

```typescript
import { logger } from '@/common/utils/logger';
import { ILoginAttemptsRepository } from '@/modules/authentication/repositories/login-attempts.repository';
import { IRefreshTokensRepository } from '@/modules/authentication/repositories/refresh-tokens.repository';
import { ITrustedDevicesRepository } from '@/modules/authentication/repositories/trusted-devices.repository';

export interface SessionCleanupDeps {
    refreshTokenRepository: IRefreshTokensRepository;
    loginAttemptsRepository: ILoginAttemptsRepository;
    trustedDevicesRepository?: ITrustedDevicesRepository;
    revokedTokenRetentionDays?: number;
    loginAttemptsRetentionDays?: number;
}

const DEFAULT_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 horas
const DEFAULT_REVOKED_RETENTION_DAYS = 7;
const DEFAULT_LOGIN_ATTEMPTS_RETENTION_DAYS = 90;

export async function runSessionCleanup({
    refreshTokenRepository,
    loginAttemptsRepository,
    trustedDevicesRepository,
    revokedTokenRetentionDays = DEFAULT_REVOKED_RETENTION_DAYS,
    loginAttemptsRetentionDays = DEFAULT_LOGIN_ATTEMPTS_RETENTION_DAYS,
}: SessionCleanupDeps): Promise<{ deletedRefreshTokens: number; deletedLoginAttempts: number; deletedTrustedDevices: number }> {
    const revokedBefore = new Date();
    revokedBefore.setDate(revokedBefore.getDate() - revokedTokenRetentionDays);

    const attemptsBefore = new Date();
    attemptsBefore.setDate(attemptsBefore.getDate() - loginAttemptsRetentionDays);

    const [deletedRefreshTokens, deletedLoginAttempts, deletedTrustedDevices] = await Promise.all([
        refreshTokenRepository.deleteExpiredOrOldRevoked(revokedBefore),
        loginAttemptsRepository.deleteOlderThan(attemptsBefore),
        trustedDevicesRepository ? trustedDevicesRepository.deleteExpiredOrOldRevoked(revokedBefore) : Promise.resolve(0),
    ]);

    logger.info({ deletedRefreshTokens, deletedLoginAttempts, deletedTrustedDevices }, '[SessionCleanup] Limpeza periódica concluída');

    return { deletedRefreshTokens, deletedLoginAttempts, deletedTrustedDevices };
}

export function startSessionCleanupJob(deps: SessionCleanupDeps, intervalMs = DEFAULT_INTERVAL_MS): NodeJS.Timeout {
    const execute = async () => {
        try {
            await runSessionCleanup(deps);
        } catch (error) {
            logger.error({ err: error }, '[SessionCleanup] Falha ao executar rotina de limpeza periódica');
        }
    };

    const timer = setInterval(() => {
        void execute();
    }, intervalMs);

    // Não impede o encerramento gracioso do processo Node.js
    timer.unref();

    return timer;
}

```

# File: src\common\schemas\common.schemas.ts

```typescript
import z from 'zod';

export const idParamSchema = z.object({
    id: z.uuid('O ID informado não é um UUID válido.'),
});

export const createPaginationSchema = (defaultLimit = 20, maxLimit = 100) => {
    return z.object({
        page: z.coerce.number().min(1, 'A página deve ser maior ou igual a 1').default(1),
        limit: z.coerce.number().min(1, 'O limite mínimo por página é 1').max(maxLimit, `O limite máximo por página é ${maxLimit}`).default(defaultLimit),
    });
};

```

# File: src\common\utils\hash-token.ts

```typescript
import crypto from 'node:crypto';

export function hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
}

```

# File: src\common\utils\logger.ts

```typescript
import { env } from '@/env';
import pino from 'pino';

const isProduction = env.NODE_ENV === 'production';

export const logger = pino({
    level: env.LOG_LEVEL,

    // Camada extra de segurança: mesmo que algum código novo esqueça de sanitizar
    // o payload manualmente, isso impede que header de auth/cookie ou body.password
    // vazem pro log.
    redact: {
        paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            'res.headers["set-cookie"]',
            'body.password',
            'body.passwordConfirmation',
            'body.oldPassword',
            'body.newPassword',
            'body.resetPasswordToken',
            'body.token',
            'body.email',
            'body.firstName',
            'body.lastName',
            'body.cpf',
            'body.phone',
            'body.code',
            'body.recoveryCode',
            'body.challengeToken',
        ],
        censor: '[REDACTED]',
    },

    transport: {
        targets: [
            // Em produção: NDJSON puro no stdout, pra Datadog/CloudWatch conseguirem parsear.
            // Em dev: pino-pretty, legível no terminal.
            isProduction ? { target: 'pino/file', options: { destination: 1 }, level: 'info' } : { target: 'pino-pretty', options: { colorize: true }, level: 'info' },

            // Salva em Arquivo com Rotação (Log Rotation) e retenção máxima de 30 arquivos (LGPD)
            {
                target: 'pino-roll',
                options: {
                    file: './logs/error',
                    dateFormat: 'yyyy-MM-dd',
                    extension: '.log',
                    frequency: 'daily',
                    size: '10m',
                    mkdir: true,
                    limit: {
                        count: 30,
                        removeOtherLogFiles: true,
                    },
                },
                level: 'error',
            },
        ],
    },
});

```

# File: src\common\utils\sanitize-body.ts

```typescript
// Lista de chaves que nunca devem ir pra um log ou pro Sentry, mesmo em caso de erro.
// Inclui credenciais/tokens e dados pessoais identificáveis (PII - LGPD).
// A comparação é case-insensitive (todas as chaves aqui estão em minúsculas).
const SENSITIVE_KEYS = new Set([
    // Credenciais e tokens
    'password',
    'passwordconfirmation',
    'newpassword',
    'currentpassword',
    'oldpassword',
    'token',
    'refreshtoken',
    'resetpasswordtoken',
    'totpsecret',
    'code',
    'recoverycode',
    'backupcode',
    'backupcodes',
    'challengetoken',
    'manualentrykey',
    'otpauthurl',
    // Dados pessoais (PII - LGPD)
    'email',
    'firstname',
    'lastname',
    'cpf',
    'cnpj',
    'rg',
    'phone',
    'cellphone',
    'telephone',
    'birthdate',
    'address',
    'street',
    'zipcode',
    'cep',
]);

export function sanitizeBody(body: unknown): unknown {
    if (!body || typeof body !== 'object') return body;
    if (Array.isArray(body)) return body.map(sanitizeBody);

    return Object.fromEntries(
        Object.entries(body as Record<string, unknown>).map(([key, value]) => {
            if (SENSITIVE_KEYS.has(key.toLowerCase())) return [key, '[REDACTED]'];
            return [key, typeof value === 'object' ? sanitizeBody(value) : value];
        }),
    );
}

```

# File: src\common\utils\set-refresh-token-cookie.ts

```typescript
import { env } from '@/env';
import { CookieOptions, Response } from 'express';

export function getRefreshTokenCookieOptions(): CookieOptions {
    return {
        httpOnly: true, // Impede acesso via JavaScript (XSS)
        secure: env.NODE_ENV === 'production' || env.COOKIE_SAME_SITE === 'none', // Navegadores exigem secure: true quando sameSite === 'none'
        sameSite: env.COOKIE_SAME_SITE, // Proteção contra CSRF configurável via .env
        path: env.AUTH_ROUTE_PREFIX, // Escopo reduzido: o cookie só é enviado para a rota que precisa dele
    };
}

export function setRefreshTokenCookie(res: Response, token: string, expiresAt?: Date | null) {
    const options: CookieOptions = {
        ...getRefreshTokenCookieOptions(),
    };

    // Quando expiresAt é omitido (rememberMe = false), o navegador trata como session cookie
    if (expiresAt) {
        options.expires = expiresAt;
    }

    res.cookie('refreshToken', token, options);
}

export function clearRefreshTokenCookie(res: Response) {
    res.clearCookie('refreshToken', getRefreshTokenCookieOptions());
}

```

# File: src\common\utils\set-trusted-device-cookie.ts

```typescript
import { env } from '@/env';
import { CookieOptions, Response } from 'express';

export const TRUSTED_DEVICE_COOKIE_NAME = 'trustedDevice';

export function getTrustedDeviceCookieOptions(): CookieOptions {
    return {
        httpOnly: true,
        secure: env.NODE_ENV === 'production' || env.COOKIE_SAME_SITE === 'none',
        sameSite: env.COOKIE_SAME_SITE,
        path: env.AUTH_ROUTE_PREFIX,
    };
}

export function setTrustedDeviceCookie(res: Response, token: string, expiresAt: Date): void {
    res.cookie(TRUSTED_DEVICE_COOKIE_NAME, token, {
        ...getTrustedDeviceCookieOptions(),
        expires: expiresAt,
    });
}

export function clearTrustedDeviceCookie(res: Response): void {
    res.clearCookie(TRUSTED_DEVICE_COOKIE_NAME, getTrustedDeviceCookieOptions());
}

```

# File: src\common\utils\simulate-hash-delay.ts

```typescript
import { IHashProvider } from '@/common/infra/providers/hash.provider';
import { env } from '@/env';

// Roda um hash argon2 descartável só para gastar CPU. Precisa ser chamado
// INCONDICIONALMENTE (usuário existindo ou não), nunca só no ramo "não existe" —
// esse era o bug: o ramo "existe" normalmente não faz nenhum hash (só assina um JWT,
// ~100x mais rápido que um argon2.hash), então só equalizar o ramo falso não fecha
// a diferença de tempo, ela só troca de sinal.
export async function simulateHashDelay(hashProvider: IHashProvider): Promise<void> {
    await hashProvider.hash(env.DUMMY_HASH);
}

```

# File: src\database\index.ts

```typescript
import { env } from '@/env';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

// Cria o pool de conexões com o banco
const pool = new Pool({
    connectionString: env.DATABASE_URL,
});

export const databaseInstance = drizzle(pool, { schema });

export type DatabaseType = typeof databaseInstance;
export type TransactionClient = Parameters<Parameters<DatabaseType['transaction']>[0]>[0];
export const testDatabaseConnection = async (): Promise<void> => {
    await pool.query('SELECT 1');
};

export const closeDatabaseConnection = async (): Promise<void> => {
    await pool.end();
};

```

# File: src\database\repositories.ts

```typescript
import { DrizzleLoginAttemptsRepository } from '@/modules/authentication/repositories/login-attempts.repository';
import { DrizzleRefreshsTokenRepository } from '@/modules/authentication/repositories/refresh-tokens.repository';
import { DrizzleTrustedDevicesRepository } from '@/modules/authentication/repositories/trusted-devices.repository';
import { DrizzleUserBackupCodesRepository } from '@/modules/authentication/repositories/user-backup-codes.repository';
import { DrizzleConsentsRepository } from '@/modules/consents/repositories/consents.repository';
import { DrizzleDepartmentPermissionsRepository } from '@/modules/departments/repositories/department-permissions.repository';
import { DrizzleDepartmentsRepository } from '@/modules/departments/repositories/departments.repository';
import { DrizzleUserDepartmentsRepository } from '@/modules/departments/repositories/user-departments.repository';
import { DrizzlePermissionsRepository } from '@/modules/permissions/repositories/permissions.repository';
import { DrizzleUserDeniedPermissionsRepository } from '@/modules/user-access/repositories/user-denied-permissions.repository';
import { DrizzleUserPermissionsRepository } from '@/modules/user-access/repositories/user-permissions.repository';
import { DrizzleUsersRepository } from '@/modules/users/repositories/users.repository';
import { databaseInstance } from './index';

// Instanciamos todos os repositórios em um lugar neutro e sem dependências externas
export const userRepository = new DrizzleUsersRepository(databaseInstance);
export const refreshTokenRepository = new DrizzleRefreshsTokenRepository(databaseInstance);
export const loginAttemptRepository = new DrizzleLoginAttemptsRepository(databaseInstance);
export const permissionsRepository = new DrizzlePermissionsRepository(databaseInstance);
export const departmentsRepository = new DrizzleDepartmentsRepository(databaseInstance);
export const userPermissionsRepository = new DrizzleUserPermissionsRepository(databaseInstance);
export const userDeniedPermissionsRepository = new DrizzleUserDeniedPermissionsRepository(databaseInstance);
export const departmentPermissionsRepository = new DrizzleDepartmentPermissionsRepository(databaseInstance);
export const userDepartmentsRepository = new DrizzleUserDepartmentsRepository(databaseInstance);
export const consentsRepository = new DrizzleConsentsRepository(databaseInstance);
export const userBackupCodesRepository = new DrizzleUserBackupCodesRepository(databaseInstance);
export const trustedDevicesRepository = new DrizzleTrustedDevicesRepository(databaseInstance);

```

# File: src\database\schema.ts

```typescript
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

```

# File: src\env\index.ts

```typescript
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
});

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
    console.error('❌ Erro Crítico: Variáveis de ambiente inválidas ou ausentes.');
    console.error(_env.error.format());
    process.exit(1); // Derruba a aplicação instantaneamente
}

export const env = _env.data;

```

# File: src\modules\authentication\authentication.composition.ts

```typescript
import {
    geolocationProvider,
    hashProvider,
    mailProvider,
    refreshGraceCacheProvider,
    tokenProvider,
    totpProvider,
    twoFactorStateProvider,
    userAgentProvider,
    userSessionRevocationProvider,
} from '@/common/composition-root';

import { loginAttemptRepository, refreshTokenRepository, trustedDevicesRepository, userBackupCodesRepository, userRepository } from '@/database/repositories';
import { AuthenticationController } from './authentication.controller';
import { authRateLimiter } from './authentication.limiters';
import { AuthenticationService } from './authentication.service';

const authenticateService = new AuthenticationService(
    userRepository,
    refreshTokenRepository,
    loginAttemptRepository,
    hashProvider,
    tokenProvider,
    geolocationProvider,
    userAgentProvider,
    userSessionRevocationProvider,
    authRateLimiter,
    refreshGraceCacheProvider,
    userBackupCodesRepository,
    trustedDevicesRepository,
    totpProvider,
    twoFactorStateProvider,
    mailProvider,
);

export const authenticationController = new AuthenticationController(authenticateService);

```

# File: src\modules\authentication\authentication.controller.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { logger } from '@/common/utils/logger';
import { clearRefreshTokenCookie, setRefreshTokenCookie } from '@/common/utils/set-refresh-token-cookie';
import { clearTrustedDeviceCookie, setTrustedDeviceCookie, TRUSTED_DEVICE_COOKIE_NAME } from '@/common/utils/set-trusted-device-cookie';
import { Request, Response } from 'express';
import { AuthenticationService } from './authentication.service';

export class AuthenticationController {
    constructor(private readonly authenticationService: AuthenticationService) {}

    loginUser = async (req: Request, res: Response): Promise<Response> => {
        const { email, password, rememberMe } = req.body;
        const ipAddress = req.ip || req.socket.remoteAddress || '0.0.0.0';
        const userAgentString = req.headers['user-agent'] ?? 'unknown';
        const trustedDeviceToken = req.cookies?.[TRUSTED_DEVICE_COOKIE_NAME] as string | undefined;

        const result = await this.authenticationService.loginUser({ email, password, rememberMe }, ipAddress, userAgentString, trustedDeviceToken);

        if (result.requiresTwoFactor) {
            return res.status(200).json({
                requiresTwoFactor: true,
                challengeToken: result.challengeToken,
            });
        }

        setRefreshTokenCookie(res, result.refreshToken, result.isPersistent !== false ? result.refreshTokenExpiresAt : undefined);

        return res.status(200).json({ user: result.user, accessToken: result.accessToken });
    };

    verifyTwoFactorLogin = async (req: Request, res: Response): Promise<Response> => {
        const ipAddress = req.ip || req.socket.remoteAddress || '0.0.0.0';
        const userAgentString = req.headers['user-agent'] ?? 'unknown';

        const { user, accessToken, refreshToken, refreshTokenExpiresAt, isPersistent, trustedDeviceToken, trustedDeviceExpiresAt } =
            await this.authenticationService.verifyTwoFactorLogin(req.body, ipAddress, userAgentString);

        setRefreshTokenCookie(res, refreshToken, isPersistent !== false ? refreshTokenExpiresAt : undefined);

        if (trustedDeviceToken && trustedDeviceExpiresAt) {
            setTrustedDeviceCookie(res, trustedDeviceToken, trustedDeviceExpiresAt);
        }

        return res.status(200).json({ user, accessToken });
    };

    refreshToken = async (req: Request, res: Response): Promise<Response> => {
        const userSessionRefreshToken = req.cookies?.refreshToken;
        if (!userSessionRefreshToken) {
            throw new AppError('Refresh token não encontrado.', 401);
        }

        const ipAddress = req.ip || req.socket.remoteAddress || '0.0.0.0';
        const userAgentString = req.headers['user-agent'] ?? 'unknown';

        const { accessToken, refreshToken, expiresAt, isPersistent } = await this.authenticationService.refresh(userSessionRefreshToken, ipAddress, userAgentString);

        if (refreshToken && expiresAt) {
            setRefreshTokenCookie(res, refreshToken, isPersistent !== false ? expiresAt : undefined);
        }

        return res.status(200).json({ accessToken });
    };

    logout = async (req: Request, res: Response): Promise<Response> => {
        const refreshToken = req.cookies?.refreshToken;
        const userId = req.user.id;

        if (refreshToken) {
            try {
                await this.authenticationService.revokeByRawToken(refreshToken, userId);
            } catch (error) {
                // Não travamos o logout do usuário por isso, mas registramos —
                // foi justamente um erro silencioso desse tipo que escondeu o bug crítico anterior.
                logger.warn({ err: error }, 'Falha ao revogar refresh token durante logout');
            }
        }

        clearRefreshTokenCookie(res);
        return res.status(204).send();
    };

    forgotPassword = async (req: Request, res: Response): Promise<Response> => {
        const { email } = req.body;

        await this.authenticationService.createResetPassword(email);

        return res.status(200).send();
    };

    resetPassword = async (req: Request, res: Response): Promise<Response> => {
        const { resetPasswordToken, password } = req.body;

        await this.authenticationService.resetPassword(resetPasswordToken, password);

        return res.status(200).json({ message: 'Operação realizada com sucesso.' });
    };

    changeAuthenticatedUserPassword = async (req: Request, res: Response): Promise<Response> => {
        const userId = req.user.id;
        const refreshToken = req.cookies?.refreshToken;
        const trustedDeviceToken = req.cookies?.[TRUSTED_DEVICE_COOKIE_NAME] as string | undefined;
        const { oldPassword, newPassword } = req.body;

        const user = await this.authenticationService.changeAuthenticatedUserPassword(userId, newPassword, refreshToken, oldPassword, trustedDeviceToken);

        return res.status(200).json(user);
    };

    revokeAllUserTokens = async (req: Request, res: Response): Promise<Response> => {
        const userId = req.user.id;
        const keepCurrentSession = req.body.keepCurrentSession; // Zod agarante que esse valor chegará aqui

        // Recupera o Refresh Token e o Trusted Device atuais dos cookies
        const refreshTokenString = req.cookies?.refreshToken;
        const trustedDeviceToken = req.cookies?.[TRUSTED_DEVICE_COOKIE_NAME] as string | undefined;

        // Executa o caso de uso
        const { accessToken } = await this.authenticationService.revokeSessionsService(userId, keepCurrentSession, refreshTokenString, trustedDeviceToken);

        // Se 'accessToken' é nulo, significa que foi um LOGOUT GLOBAL.
        if (!accessToken) {
            clearRefreshTokenCookie(res);
            clearTrustedDeviceCookie(res);
            return res.json({ message: 'Você foi desconectado de todos os dispositivos.' });
        }

        // Se há um token novo, a sessão atual foi preservada.
        return res.json({
            message: 'Todos os outros dispositivos foram desconectados. Sua sessão atual foi mantida.',
            accessToken,
        });
    };

    listActiveSessions = async (req: Request, res: Response): Promise<Response> => {
        const userId = req.user.id;
        const currentRefreshToken = req.cookies?.refreshToken;

        const sessions = await this.authenticationService.listActiveSessions(userId, currentRefreshToken);

        return res.status(200).json({ sessions });
    };

    revokeSession = async (req: Request, res: Response): Promise<Response> => {
        const userId = req.user.id;
        const { id } = req.params as { id: string };

        await this.authenticationService.revokeSessionById(userId, id);

        return res.status(204).send();
    };

    listLoginAttempts = async (req: Request, res: Response): Promise<Response> => {
        const userId = req.user.id;
        const { page, limit } = req.query as unknown as { page: number; limit: number };

        const result = await this.authenticationService.listLoginAttempts(userId, page, limit);

        return res.status(200).json(result);
    };
}

```

# File: src\modules\authentication\authentication.limiters.ts

```typescript
import { createRateLimiter } from '@/common/composition-root';
import { FailOpenRateLimiter, getAccountKey } from '@/common/http/middlewares/rate-limiter.middleware';

const WINDOW_MS = 15 * 60 * 1000;

export const authLimiters = {
    loginIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 10, prefix: 'rl:auth:ip:login:' }),
    loginEmail: createRateLimiter({ scope: 'email', windowMs: WINDOW_MS, max: 5, prefix: 'rl:auth:email:login:' }),
    refreshIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 30, prefix: 'rl:auth:ip:refresh:' }),
    forgotPasswordIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 5, prefix: 'rl:auth:ip:forgot-password:' }),
    forgotPasswordEmail: createRateLimiter({ scope: 'email', windowMs: WINDOW_MS * 4, max: 3, prefix: 'rl:auth:email:forgot-password:' }),
    resetPasswordIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 10, prefix: 'rl:auth:ip:reset-password:' }),
    changePasswordId: createRateLimiter({ scope: 'userId', windowMs: WINDOW_MS, max: 5, prefix: 'rl:users:user_id:change-password:' }),
    twoFactorSetupUser: createRateLimiter({ scope: 'userId', windowMs: WINDOW_MS, max: 10, prefix: 'rl:auth:user_id:2fa-setup:' }),
    twoFactorConfirmUser: createRateLimiter({ scope: 'userId', windowMs: WINDOW_MS, max: 10, prefix: 'rl:auth:user_id:2fa-confirm:' }),
    twoFactorSensitiveUser: createRateLimiter({ scope: 'userId', windowMs: WINDOW_MS, max: 5, prefix: 'rl:auth:user_id:2fa-sensitive:' }),
    twoFactorVerifyIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 15, prefix: 'rl:auth:ip:2fa-verify:' }),
} as const;

/**
 * Limpa o contador de tentativas de login da conta após um login efetuado com sucesso.
 * O limite por IP não é resetado para evitar bypass de força bruta contra múltiplas contas.
 */
export interface IAuthRateLimiter {
    resetLoginLimits(ip: string, email: string): Promise<void>;
}

export function createAuthRateLimiterAdapter(loginEmailLimiter: FailOpenRateLimiter): IAuthRateLimiter {
    return {
        async resetLoginLimits(_ip: string, email: string): Promise<void> {
            await loginEmailLimiter.resetKey(getAccountKey(email));
        },
    };
}

export const authRateLimiter: IAuthRateLimiter = createAuthRateLimiterAdapter(authLimiters.loginEmail);

```

# File: src\modules\authentication\authentication.routes.ts

```typescript
import { Router } from 'express';

import { authMiddleware, emailConfirmationMiddleware } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { validateQueryMiddleware } from '@/common/http/middlewares/validate-query-middleware';
import { createPaginationSchema, idParamSchema } from '@/common/schemas/common.schemas';
import { authenticationController } from './authentication.composition';
import { authLimiters } from './authentication.limiters';
import { authenticateUserSchema, changePasswordUserSchema, forgotPasswordSchema, logoutAllDevicesSchema, resetPasswordSchema } from './schemas/authentication.schemas';
import { confirmTwoFactorSchema, twoFactorPasswordSchema, verifyTwoFactorLoginSchema } from './schemas/two-factor.schemas';
import { twoFactorController } from './two-factor.composition';

export const authRoutes = Router();

authRoutes.post('/login', authLimiters.loginIp.middleware, authLimiters.loginEmail.middleware, validateDataMiddleware(authenticateUserSchema), authenticationController.loginUser);
authRoutes.post('/refresh', authLimiters.refreshIp.middleware, authenticationController.refreshToken);
authRoutes.post(
    '/forgot-password',
    authLimiters.forgotPasswordIp.middleware,
    authLimiters.forgotPasswordEmail.middleware,
    validateDataMiddleware(forgotPasswordSchema),
    authenticationController.forgotPassword,
);
authRoutes.post('/reset-password', authLimiters.resetPasswordIp.middleware, validateDataMiddleware(resetPasswordSchema), authenticationController.resetPassword);
authRoutes.post(
    '/change-password',
    authMiddleware,
    emailConfirmationMiddleware,
    authLimiters.changePasswordId.middleware,
    validateDataMiddleware(changePasswordUserSchema),
    authenticationController.changeAuthenticatedUserPassword,
);
authRoutes.post('/logout', authMiddleware, authenticationController.logout);
authRoutes.post('/logout-all-devices', authMiddleware, validateDataMiddleware(logoutAllDevicesSchema), authenticationController.revokeAllUserTokens);
authRoutes.get('/sessions', authMiddleware, emailConfirmationMiddleware, authenticationController.listActiveSessions);
authRoutes.delete('/sessions/:id', authMiddleware, emailConfirmationMiddleware, validateParamsMiddleware(idParamSchema), authenticationController.revokeSession);
authRoutes.get('/login-attempts', authMiddleware, emailConfirmationMiddleware, validateQueryMiddleware(createPaginationSchema()), authenticationController.listLoginAttempts);
// Gestão de 2FA (TOTP + códigos de recuperação)
authRoutes.post('/2fa/verify', authLimiters.twoFactorVerifyIp.middleware, validateDataMiddleware(verifyTwoFactorLoginSchema), authenticationController.verifyTwoFactorLogin);
authRoutes.get('/2fa/status', authMiddleware, emailConfirmationMiddleware, twoFactorController.status);
authRoutes.post('/2fa/setup', authMiddleware, emailConfirmationMiddleware, authLimiters.twoFactorSetupUser.middleware, twoFactorController.setup);
authRoutes.post(
    '/2fa/confirm',
    authMiddleware,
    emailConfirmationMiddleware,
    authLimiters.twoFactorConfirmUser.middleware,
    validateDataMiddleware(confirmTwoFactorSchema),
    twoFactorController.confirm,
);
authRoutes.post(
    '/2fa/disable',
    authMiddleware,
    emailConfirmationMiddleware,
    authLimiters.twoFactorSensitiveUser.middleware,
    validateDataMiddleware(twoFactorPasswordSchema),
    twoFactorController.disable,
);
authRoutes.post(
    '/2fa/backup-codes/regenerate',
    authMiddleware,
    emailConfirmationMiddleware,
    authLimiters.twoFactorSensitiveUser.middleware,
    validateDataMiddleware(twoFactorPasswordSchema),
    twoFactorController.regenerateBackupCodes,
);

// Dispositivos confiáveis (30 dias)
authRoutes.get('/trusted-devices', authMiddleware, emailConfirmationMiddleware, twoFactorController.listTrustedDevices);
authRoutes.delete('/trusted-devices', authMiddleware, emailConfirmationMiddleware, twoFactorController.revokeAllTrustedDevices);
authRoutes.delete('/trusted-devices/:id', authMiddleware, emailConfirmationMiddleware, validateParamsMiddleware(idParamSchema), twoFactorController.revokeTrustedDevice);

```

# File: src\modules\authentication\authentication.service.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { IGeolocationProvider } from '@/common/infra/providers/geo-location.provider';
import { IHashProvider } from '@/common/infra/providers/hash.provider';
import { IMailProvider } from '@/common/infra/providers/mail.provider';
import { ITokenProvider } from '@/common/infra/providers/token.provider';
import { IUserAgentProvider } from '@/common/infra/providers/user-agent.provider';
import { hashToken } from '@/common/utils/hash-token';
import { logger } from '@/common/utils/logger';
import { simulateHashDelay } from '@/common/utils/simulate-hash-delay';
import { env } from '@/env';
import { IUserSessionsRevocationProvider } from '@/modules/authentication/providers/authentication.provider';
import { IUsersRepository } from '@/modules/users/repositories/users.repository';
import crypto from 'node:crypto';
import { SafeUser, toSafeUser, User } from '../users/types/users.types';
import { IAuthRateLimiter } from './authentication.limiters';
import { IRefreshGraceCacheProvider } from './providers/refresh-grace-cache.provider';
import { ITotpProvider } from './providers/totp.provider';
import { ITwoFactorStateProvider } from './providers/two-factor-state.provider';
import { ILoginAttemptsRepository } from './repositories/login-attempts.repository';
import { IRefreshTokensRepository } from './repositories/refresh-tokens.repository';
import { ITrustedDevicesRepository } from './repositories/trusted-devices.repository';
import { IUserBackupCodesRepository } from './repositories/user-backup-codes.repository';
import { AuthenticateUserDTO } from './schemas/authentication.schemas';
import { VerifyTwoFactorLoginDTO } from './schemas/two-factor.schemas';
import { PaginatedLoginAttemptsResponse, RefreshToken, SafeSession } from './types/authentication.types';

const MAX_TWO_FACTOR_CHALLENGE_ATTEMPTS = 5;

export interface IssuedSessionResult {
    user: SafeUser;
    accessToken: string;
    refreshToken: string;
    refreshTokenExpiresAt: Date;
    isPersistent: boolean;
}

export type LoginUserResult =
    | {
          requiresTwoFactor: true;
          challengeToken: string;
      }
    | ({
          requiresTwoFactor: false;
      } & IssuedSessionResult);

export type VerifyTwoFactorLoginResult = IssuedSessionResult & {
    trustedDeviceToken?: string;
    trustedDeviceExpiresAt?: Date;
};

export class AuthenticationService {
    constructor(
        private readonly userRepository: IUsersRepository,
        private readonly refreshTokenRepository: IRefreshTokensRepository,
        private readonly loginAttemptsRepository: ILoginAttemptsRepository,
        private readonly hashProvider: IHashProvider,
        private readonly tokenProvider: ITokenProvider,
        private readonly geolocationProvider: IGeolocationProvider,
        private readonly userAgentProvider: IUserAgentProvider,
        private readonly userSessionRevocationProvider: IUserSessionsRevocationProvider,
        private readonly authRateLimiter: IAuthRateLimiter,
        private readonly refreshGraceCacheProvider: IRefreshGraceCacheProvider,
        private readonly userBackupCodesRepository: IUserBackupCodesRepository,
        private readonly trustedDevicesRepository: ITrustedDevicesRepository,
        private readonly totpProvider: ITotpProvider,
        private readonly twoFactorStateProvider: ITwoFactorStateProvider,
        private readonly mailProvider: IMailProvider,
    ) {}

    private calculateRefreshTokenExpiration(isPersistent: boolean): Date {
        const expiresAt = new Date();
        if (isPersistent) {
            expiresAt.setDate(expiresAt.getDate() + env.REFRESH_TOKEN_EXPIRES_AT);
        } else {
            expiresAt.setHours(expiresAt.getHours() + env.EPHEMERAL_REFRESH_TOKEN_EXPIRES_HOURS);
        }
        return expiresAt;
    }

    async loginUser(data: AuthenticateUserDTO, ipAddress: string, userAgentString: string, trustedDeviceToken?: string): Promise<LoginUserResult> {
        const { email, password, rememberMe = true } = data;

        const user = await this.userRepository.findByEmail(email);
        const location = this.geolocationProvider.lookup(ipAddress);
        const device = this.userAgentProvider.parse(userAgentString);
        const passwordMatch = await this.hashProvider.compare(password, user ? user.passwordHash : env.DUMMY_HASH); // 🛡️ Segurança contra time attacking

        if (!user || !passwordMatch) {
            await this.loginAttemptsRepository.generateAttempt('fail', ipAddress, location.city, location.region, location.country, device.os, device.deviceType, email, user?.id);
            throw new AppError('E-mail ou senha inválidos.', 401);
        }
        if (!user.isEmailConfirmed) {
            throw new AppError('E-mail ou senha inválidos.', 401);
        }

        // Se o usuário tem 2FA ativo, checa se o cookie de dispositivo confiável dispensa o segundo fator
        if (user.isTwoFactorEnabled) {
            if (trustedDeviceToken) {
                const trustedDevice = await this.trustedDevicesRepository.findValidByTokenHash(user.id, hashToken(trustedDeviceToken));
                if (trustedDevice) {
                    await this.trustedDevicesRepository.touchLastUsed(trustedDevice.id);
                    const session = await this.issueAuthenticatedSession(user, rememberMe, ipAddress, userAgentString);
                    return { requiresTwoFactor: false, ...session };
                }
            }

            const challengeToken = crypto.randomBytes(32).toString('hex');
            await this.twoFactorStateProvider.saveLoginChallenge(
                hashToken(challengeToken),
                {
                    userId: user.id,
                    rememberMe,
                    createdAt: Date.now(),
                    passwordFingerprint: hashToken(user.passwordHash),
                },
                env.TWO_FACTOR_CHALLENGE_TTL_SECONDS,
            );

            return {
                requiresTwoFactor: true,
                challengeToken,
            };
        }

        const session = await this.issueAuthenticatedSession(user, rememberMe, ipAddress, userAgentString);
        return { requiresTwoFactor: false, ...session };
    }

    async verifyTwoFactorLogin(data: VerifyTwoFactorLoginDTO, ipAddress: string, userAgentString: string): Promise<VerifyTwoFactorLoginResult> {
        const challengeHash = hashToken(data.challengeToken);
        const challenge = await this.twoFactorStateProvider.getLoginChallenge(challengeHash);

        if (!challenge) {
            throw new AppError('Sessão de verificação expirada ou inválida. Faça login novamente.', 401);
        }

        // Incrementa atomicamente no Redis ANTES de validar para impedir bypass por concorrência
        const attemptNumber = await this.twoFactorStateProvider.incrementChallengeAttempts(challengeHash, env.TWO_FACTOR_CHALLENGE_TTL_SECONDS);
        if (attemptNumber > MAX_TWO_FACTOR_CHALLENGE_ATTEMPTS) {
            await this.twoFactorStateProvider.deleteLoginChallenge(challengeHash);
            throw new AppError('Muitas tentativas inválidas. Faça login novamente.', 401);
        }

        const user = await this.userRepository.findById(challenge.userId);
        if (!user || !user.isEmailConfirmed || !user.isTwoFactorEnabled || !user.totpSecret) {
            await this.twoFactorStateProvider.deleteLoginChallenge(challengeHash);
            throw new AppError('Sessão de verificação expirada ou inválida. Faça login novamente.', 401);
        }

        const revokedAt = (await this.userSessionRevocationProvider.getRevokedAt(user.id)) ?? user.tokensRevokedAt;
        const passwordChangedSinceChallenge = Boolean(challenge.passwordFingerprint) && challenge.passwordFingerprint !== hashToken(user.passwordHash);
        const revokedSinceChallenge = Boolean(revokedAt && challenge.createdAt <= revokedAt.getTime());

        if (passwordChangedSinceChallenge || revokedSinceChallenge) {
            await this.twoFactorStateProvider.deleteLoginChallenge(challengeHash);
            throw new AppError('Sessão de verificação expirada ou inválida. Faça login novamente.', 401);
        }

        let verified = false;
        let failureMessage = 'Código de verificação inválido.';

        if (data.code) {
            const secretBase32 = this.totpProvider.decryptSecret(user.totpSecret);
            if (!secretBase32) {
                await this.twoFactorStateProvider.deleteLoginChallenge(challengeHash);
                throw new AppError('Não foi possível validar o segundo fator. Contate o suporte.', 500);
            }

            const validatedCounter = this.totpProvider.verifyCode(secretBase32, data.code);
            if (validatedCounter !== null) {
                const isFirstUse = await this.twoFactorStateProvider.tryMarkTotpCounterUsed(user.id, validatedCounter);
                if (!isFirstUse) {
                    failureMessage = 'Este código já foi utilizado. Aguarde a geração de um novo código.';
                } else {
                    verified = true;
                }
            }
        } else if (data.recoveryCode) {
            const codeHash = this.totpProvider.hashBackupCode(user.id, data.recoveryCode);
            verified = await this.userBackupCodesRepository.consumeByHash(user.id, codeHash);
            if (!verified) {
                failureMessage = 'Código de recuperação inválido ou já utilizado.';
            }
        }

        if (!verified) {
            const location = this.geolocationProvider.lookup(ipAddress);
            const device = this.userAgentProvider.parse(userAgentString);
            await this.loginAttemptsRepository.generateAttempt(
                'fail',
                ipAddress,
                location.city,
                location.region,
                location.country,
                device.os,
                device.deviceType,
                user.email,
                user.id,
            );

            if (attemptNumber >= MAX_TWO_FACTOR_CHALLENGE_ATTEMPTS) {
                await this.twoFactorStateProvider.deleteLoginChallenge(challengeHash);
                throw new AppError('Muitas tentativas inválidas. Faça login novamente.', 401);
            }

            throw new AppError(failureMessage, 400);
        }

        const consumed = await this.twoFactorStateProvider.consumeLoginChallenge(challengeHash);
        if (!consumed) {
            throw new AppError('Sessão de verificação expirada ou inválida. Faça login novamente.', 401);
        }

        const session = await this.issueAuthenticatedSession(user, challenge.rememberMe, ipAddress, userAgentString);

        let trustedDeviceToken: string | undefined;
        let trustedDeviceExpiresAt: Date | undefined;

        if (data.trustDevice) {
            const device = this.userAgentProvider.parse(userAgentString);
            trustedDeviceToken = crypto.randomBytes(48).toString('hex');
            trustedDeviceExpiresAt = new Date();
            trustedDeviceExpiresAt.setDate(trustedDeviceExpiresAt.getDate() + env.TRUSTED_DEVICE_EXPIRES_DAYS);

            await this.trustedDevicesRepository.create({
                userId: user.id,
                tokenHash: hashToken(trustedDeviceToken),
                expiresAt: trustedDeviceExpiresAt,
                ipAddress,
                browser: device.browser,
                os: device.os,
                deviceType: device.deviceType,
            });
        }

        return {
            ...session,
            trustedDeviceToken,
            trustedDeviceExpiresAt,
        };
    }

    async refresh(
        rawToken: string,
        ipAddress: string,
        userAgentString: string,
    ): Promise<{ accessToken: string; refreshToken: string | null; expiresAt: Date | null; isPersistent: boolean }> {
        if (!rawToken) throw new AppError('Refresh token não encontrado.', 401);

        const hashedRawToken = hashToken(rawToken);

        type TransactionOutcome =
            | { status: 'not_found' }
            | { status: 'expired' }
            | { status: 'already_revoked'; token: RefreshToken }
            | { status: 'rotated'; accessToken: string; refreshToken: string; expiresAt: Date; isPersistent: boolean };

        // 1. Tudo que lê e rotaciona o token fica sob lock exclusivo (FOR UPDATE) na mesma transação.
        //    Se duas requisições chegarem juntas com o mesmo token, a 2ª aguarda o COMMIT da 1ª
        //    e já enxerga revokedAt preenchido + cache do grace period gravado no Redis.
        const outcome = await this.refreshTokenRepository.transaction<TransactionOutcome>(async (tx) => {
            const refreshTokenCurrentlyInUse = await this.refreshTokenRepository.findByTokenHashForUpdate(hashedRawToken, tx);

            if (!refreshTokenCurrentlyInUse) {
                return { status: 'not_found' };
            }

            const nowDate = new Date();
            if (nowDate > new Date(refreshTokenCurrentlyInUse.expiresAt)) {
                return { status: 'expired' };
            }

            if (refreshTokenCurrentlyInUse.revokedAt) {
                return { status: 'already_revoked', token: refreshTokenCurrentlyInUse };
            }

            const locationInfo = this.geolocationProvider.lookup(ipAddress);
            const deviceInfo = this.userAgentProvider.parse(userAgentString);
            const { id: refreshTokenCurrentlyInUseId, userId, isPersistent } = refreshTokenCurrentlyInUse;

            const revoked = await this.refreshTokenRepository.revokeToken(refreshTokenCurrentlyInUseId, tx);
            if (!revoked) {
                throw new AppError('Refresh token inválido ou já utilizado.', 401);
            }

            const rawRefresh = crypto.randomBytes(64).toString('hex');
            const hashedRefresh = hashToken(rawRefresh);
            const exp = this.calculateRefreshTokenExpiration(isPersistent);

            const newSessionId = await this.refreshTokenRepository.create(
                userId,
                hashedRefresh,
                exp,
                ipAddress,
                locationInfo.city,
                locationInfo.region,
                locationInfo.country,
                deviceInfo.os,
                deviceInfo.deviceType,
                tx,
                isPersistent,
            );
            const accessToken = this.tokenProvider.generate(userId, newSessionId);

            // Grava no Redis ANTES do COMMIT (com o lock FOR UPDATE ainda ativo),
            // eliminando a micro-janela entre o COMMIT e o redis.set.
            await this.refreshGraceCacheProvider.set(
                hashedRawToken,
                {
                    sessionId: newSessionId,
                    accessToken,
                    refreshToken: rawRefresh,
                    expiresAt: exp.toISOString(),
                    isPersistent,
                },
                env.GRACE_PERIOD_SECONDS,
            );

            return {
                status: 'rotated',
                accessToken,
                refreshToken: rawRefresh,
                expiresAt: exp,
                isPersistent,
            };
        });

        if (outcome.status === 'not_found') {
            throw new AppError('Refresh token não encontrado.', 401);
        }

        if (outcome.status === 'expired') {
            throw new AppError('Refresh token expirado.', 401);
        }

        if (outcome.status === 'rotated') {
            return {
                accessToken: outcome.accessToken,
                refreshToken: outcome.refreshToken,
                expiresAt: outcome.expiresAt,
                isPersistent: outcome.isPersistent,
            };
        }

        // 2. Token já estava revogado: trata revogação explícita, Reuse Detection e Grace Period FORA da tx
        const { token: revokedToken } = outcome;

        if (await this.userSessionRevocationProvider.isSessionRevoked(revokedToken.id)) {
            throw new AppError('Sessão revogada. Faça login novamente.', 401);
        }

        const nowDate = new Date();
        const diffInSeconds = (nowDate.getTime() - new Date(revokedToken.revokedAt!).getTime()) / 1000;

        if (diffInSeconds > env.GRACE_PERIOD_SECONDS) {
            await this.refreshTokenRepository.revokeAllTokensByUser(revokedToken.userId);
            await this.userSessionRevocationProvider.revokeAllTokens(revokedToken.userId);
            await this.trustedDevicesRepository.revokeAllByUser(revokedToken.userId);
            throw new AppError('Sessão comprometida. Faça login novamente.', 401);
        }

        // 3. Dentro do Grace Period: devolve o MESMO token rotacionado (sem criar um 3º token)
        const cachedRotation = await this.refreshGraceCacheProvider.get(hashedRawToken);
        if (cachedRotation) {
            // Segurança: garante que a sessão substituta (RT2) ainda está ativa
            // (ex: não foi encerrada por logout, troca de senha ou logout-all nos últimos segundos)
            const replacementSession = await this.refreshTokenRepository.findById(cachedRotation.sessionId);
            const isReplacementActive =
                replacementSession !== null &&
                replacementSession.revokedAt === null &&
                nowDate <= new Date(replacementSession.expiresAt) &&
                !(await this.userSessionRevocationProvider.isSessionRevoked(cachedRotation.sessionId));

            if (!isReplacementActive) {
                await this.refreshGraceCacheProvider.del(hashedRawToken);
                throw new AppError('Sessão revogada. Faça login novamente.', 401);
            }

            logger.warn(
                { userId: revokedToken.userId, refreshTokenId: revokedToken.id, diffInSeconds },
                'Refresh token reutilizado dentro do grace period — devolvendo rotação em cache',
            );

            return {
                accessToken: cachedRotation.accessToken,
                refreshToken: cachedRotation.refreshToken,
                expiresAt: new Date(cachedRotation.expiresAt),
                isPersistent: cachedRotation.isPersistent,
            };
        }

        // Fallback fail-open caso o Redis tenha caído/reiniciado durante a janela de 20s
        logger.warn(
            { userId: revokedToken.userId, refreshTokenId: revokedToken.id, diffInSeconds },
            'Refresh token reutilizado dentro do grace period sem cache disponível — rotação suprimida',
        );

        const accessToken = this.tokenProvider.generate(revokedToken.userId, revokedToken.id);
        return { accessToken, refreshToken: null, expiresAt: null, isPersistent: revokedToken.isPersistent };
    }

    async createResetPassword(email: string): Promise<void> {
        const user = await this.userRepository.findByEmail(email);
        await simulateHashDelay(this.hashProvider); // 🛡️ Segurança contra time attacking

        if (!user) {
            return;
        }

        const resetPasswordToken = this.tokenProvider.generatePasswordResetToken(user.id, user.passwordHash, user.lastLoginAt);

        if (env.NODE_ENV === 'development') {
            console.log(`🛡️ [FORGET PASSWORD - LINK]: ${env.FRONTEND_URL}/recuperar-senha?token=${resetPasswordToken}`);
        }

        await this.mailProvider.sendMail(
            user.email,
            'Recuperação de Senha',
            `
                <p>Olá, ${user.firstName} ${user.lastName}!</p>
                <p>Você solicitou a recuperação de sua senha. Clique no botão abaixo para criar uma nova senha:</p>
                <a href="${env.FRONTEND_URL}/recuperar-senha?token=${resetPasswordToken}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Criar Nova Senha</a>
                <p>Se você não solicitou esta recuperação, ignore este email.</p>
            `,
        );
    }

    async resetPassword(resetPasswordToken: string, password: string): Promise<void> {
        const decoded = this.tokenProvider.decode(resetPasswordToken);
        if (!decoded || !decoded.sub) {
            throw new AppError('Token inválido ou malformado.', 401);
        }

        const userId = decoded.sub;
        const user = await this.userRepository.findById(userId);

        if (!user) {
            throw new AppError('Token inválido e/ou expirado. Faça uma nova solicitação de token.', 401);
        }

        try {
            this.tokenProvider.verifyPasswordResetToken(resetPasswordToken, user.passwordHash, user.lastLoginAt);
        } catch {
            throw new AppError('Token inválido e/ou expirado. Faça uma nova solicitação de token.', 401);
        }

        const hashedPassword = await this.hashProvider.hash(password);
        // Atualiza a senha do usuário e revoga todos os token de acesso e refreshTokens
        await this.userRepository.updatePassword(userId, hashedPassword, user.isEmailConfirmed);
        await this.userSessionRevocationProvider.revokeAllTokens(userId);
        await this.refreshTokenRepository.revokeAllTokensByUser(userId);
        await this.trustedDevicesRepository.revokeAllByUser(userId);
    }

    async changeAuthenticatedUserPassword(
        userId: string,
        newPassword: string,
        currentRefreshToken: string,
        oldPassword: string,
        currentTrustedDeviceToken?: string,
    ): Promise<{ user: SafeUser; accessToken: string }> {
        const user = await this.userRepository.findById(userId);
        if (!user) {
            throw new AppError('E-mail ou senha inválidos.', 401);
        }

        const matchOldPassword = await this.hashProvider.compare(oldPassword, user.passwordHash);
        if (!matchOldPassword) {
            throw new AppError('A senha atual está errada.', 400);
        }

        // Atualiza a senha do usuário e revoga os tokens de acesso
        const hashedPassword = await this.hashProvider.hash(newPassword);
        const updatedUser = await this.userRepository.updatePassword(user.id, hashedPassword);
        const revokeStartedAtMs = Date.now();
        await this.userSessionRevocationProvider.revokeAllTokens(userId);

        // Se foi informado um currentRefreshToken a se preservado revoga todos os refreshToken que não o informado, salvando a sessão atual do usuário
        let keptSessionId: string | undefined;
        if (currentRefreshToken) {
            const hashedToken = hashToken(currentRefreshToken);
            await this.refreshTokenRepository.revokeAllTokensByUser(userId, hashedToken);
            const keptSession = await this.refreshTokenRepository.findByTokenHash(hashedToken);
            keptSessionId = keptSession?.id;
            await this.trustedDevicesRepository.revokeAllByUser(userId, currentTrustedDeviceToken ? hashToken(currentTrustedDeviceToken) : undefined);
        } else {
            await this.refreshTokenRepository.revokeAllTokensByUser(userId);
            await this.trustedDevicesRepository.revokeAllByUser(userId);
        }

        if (Date.now() <= revokeStartedAtMs) {
            await new Promise((resolve) => setTimeout(resolve, 1));
        }

        // Gera o token de acesso com timestamp estritamente posterior à revogação
        const accessToken = keptSessionId ? this.tokenProvider.generate(userId, keptSessionId) : this.tokenProvider.generate(userId);

        return { user: toSafeUser(updatedUser), accessToken };
    }

    async revokeByRawToken(token: string, userId?: string): Promise<void> {
        if (!token) {
            throw new AppError('Refresh token não encontrado.', 401);
        }

        const hashedToken = hashToken(token);
        const tokenRecord = await this.refreshTokenRepository.findByTokenHash(hashedToken);
        if (!tokenRecord || (userId && tokenRecord.userId !== userId)) {
            throw new AppError('Refresh token não encontrado.', 401);
        }

        const nowDate = new Date();
        if (tokenRecord.revokedAt) {
            const diffInSeconds = (nowDate.getTime() - new Date(tokenRecord.revokedAt).getTime()) / 1000;
            if (diffInSeconds > env.GRACE_PERIOD_SECONDS) {
                await this.refreshTokenRepository.revokeAllTokensByUser(tokenRecord.userId);
                await this.userSessionRevocationProvider.revokeAllTokens(tokenRecord.userId);
                await this.trustedDevicesRepository.revokeAllByUser(tokenRecord.userId);
                throw new AppError('Refresh token inválido ou já utilizado.', 401);
            }

            // Se houve rotação recente, revoga também a sessão substituta (RT2) e limpa o cache
            const cachedRotation = await this.refreshGraceCacheProvider.get(hashedToken);
            if (cachedRotation) {
                await this.refreshTokenRepository.revokeToken(cachedRotation.sessionId, undefined, true);
                await this.userSessionRevocationProvider.revokeSession(cachedRotation.sessionId);
                await this.refreshGraceCacheProvider.del(hashedToken);
            }

            return;
        }

        await this.refreshTokenRepository.revokeToken(tokenRecord.id, undefined, true);
        await this.userSessionRevocationProvider.revokeSession(tokenRecord.id);
    }

    async revokeSessionsService(
        userId: string,
        keepCurrentSession: boolean,
        currentRefreshToken?: string,
        currentTrustedDeviceToken?: string,
    ): Promise<{ accessToken: string | null }> {
        // Invalida todos os Access Tokens emitidos no passado (incluindo o da sessão atual)
        const revokeStartedAtMs = Date.now();
        await this.userSessionRevocationProvider.revokeAllTokens(userId);

        if (keepCurrentSession && currentRefreshToken) {
            // Mantém apenas o Refresh Token atual vivo no banco
            const hashedToken = hashToken(currentRefreshToken);
            await this.refreshTokenRepository.revokeAllTokensByUser(userId, hashedToken);
            await this.trustedDevicesRepository.revokeAllByUser(userId, currentTrustedDeviceToken ? hashToken(currentTrustedDeviceToken) : undefined);
            const keptSession = await this.refreshTokenRepository.findByTokenHash(hashedToken);

            if (Date.now() <= revokeStartedAtMs) {
                await new Promise((resolve) => setTimeout(resolve, 1));
            }

            // Como matamos todos os Access Tokens no passo 1, geramos um NOVO
            // com um timestamp superior à revogação, para a sessão atual não cair.
            const newAccessToken = keptSession ? this.tokenProvider.generate(userId, keptSession.id) : this.tokenProvider.generate(userId);
            return { accessToken: newAccessToken };
        }

        // Destrói TODOS os Refresh Tokens do banco (Logout global absoluto)
        await this.refreshTokenRepository.revokeAllTokensByUser(userId);
        await this.trustedDevicesRepository.revokeAllByUser(userId);

        return { accessToken: null };
    }

    async listActiveSessions(userId: string, currentRefreshToken?: string): Promise<SafeSession[]> {
        const activeTokens = await this.refreshTokenRepository.findActiveByUserId(userId);
        const currentHash = currentRefreshToken ? hashToken(currentRefreshToken) : null;

        return activeTokens.map(({ hashedToken, ...session }) => ({
            ...session,
            isCurrent: Boolean(currentHash && hashedToken === currentHash),
        }));
    }

    async revokeSessionById(userId: string, sessionId: string): Promise<void> {
        const session = await this.refreshTokenRepository.findById(sessionId);
        if (!session || session.userId !== userId) {
            throw new AppError('Sessão não encontrada.', 404);
        }

        if (!session.revokedAt) {
            await this.refreshTokenRepository.revokeToken(sessionId, undefined, true);
        }

        // Invalida imediatamente o accessToken emitido para essa sessão (sid)
        await this.userSessionRevocationProvider.revokeSession(sessionId);
    }

    async listLoginAttempts(userId: string, page: number, limit: number): Promise<PaginatedLoginAttemptsResponse> {
        const { attempts, total } = await this.loginAttemptsRepository.findByUserId(userId, page, limit);
        const totalPages = Math.ceil(total / limit) || 1;

        return {
            attempts,
            meta: {
                page,
                limit,
                total,
                totalPages,
            },
        };
    }

    private async issueAuthenticatedSession(user: User, rememberMe: boolean, ipAddress: string, userAgentString: string): Promise<IssuedSessionResult> {
        const location = this.geolocationProvider.lookup(ipAddress);
        const device = this.userAgentProvider.parse(userAgentString);

        const rawRefreshToken = crypto.randomBytes(64).toString('hex');
        const hashedRefreshToken = hashToken(rawRefreshToken);
        const expiresAt = this.calculateRefreshTokenExpiration(rememberMe);

        const sessionId = await this.refreshTokenRepository.create(
            user.id,
            hashedRefreshToken,
            expiresAt,
            ipAddress,
            location.city,
            location.region,
            location.country,
            device.os,
            device.deviceType,
            undefined,
            rememberMe,
        );
        const accessToken = this.tokenProvider.generate(user.id, sessionId);

        await this.userRepository.updateLastLogin(user.id, new Date());
        await this.loginAttemptsRepository.generateAttempt(
            'success',
            ipAddress,
            location.city,
            location.region,
            location.country,
            device.os,
            device.deviceType,
            user.email,
            user.id,
        );
        await this.authRateLimiter.resetLoginLimits(ipAddress, user.email);

        return {
            user: toSafeUser(user),
            accessToken,
            refreshToken: rawRefreshToken,
            refreshTokenExpiresAt: expiresAt,
            isPersistent: rememberMe,
        };
    }
}

```

# File: src\modules\authentication\providers\authentication.provider.ts

```typescript
import { IRefreshTokensRepository } from '@/modules/authentication/repositories/refresh-tokens.repository';
import { IUsersRepository } from '@/modules/users/repositories/users.repository';

export interface IRedisCache {
    get(key: string): Promise<string | null>;
    set(key: string, value: string, mode: 'EX', seconds: number): Promise<'OK' | null>;
    del(key: string): Promise<number>;
}

export interface IUserSessionsRevocationProvider {
    getRevokedAt(userId: string): Promise<Date | null>;
    revokeAllTokens(userId: string): Promise<void>;
    revokeSession(sessionId: string): Promise<void>;
    isSessionRevoked(sessionId: string): Promise<boolean>;
}

export class UserSessionsRevocationProvider implements IUserSessionsRevocationProvider {
    constructor(
        private readonly userRepository: IUsersRepository,
        private readonly cache: IRedisCache,
        private readonly refreshTokenRepository?: IRefreshTokensRepository,
    ) {}

    async getRevokedAt(userId: string): Promise<Date | null> {
        const cacheKey = `tokens-revoked-at:${userId}`;
        try {
            const cached = await this.cache.get(cacheKey);
            if (cached !== null) {
                return cached === 'null' ? null : new Date(Number(cached));
            }
        } catch {
            // Redis fora do ar: segue direto pro banco, não bloqueia nem ignora a checagem
        }

        const value = await this.userRepository.getTokensRevokedAt(userId);
        try {
            await this.cache.set(cacheKey, value ? value.getTime().toString() : 'null', 'EX', 300); // cache 5min
        } catch {
            // cache indisponível não deveria travar o fluxo
        }

        return value;
    }

    async revokeAllTokens(userId: string): Promise<void> {
        const now = new Date();
        await this.userRepository.setTokensRevokedAt(userId, now);

        try {
            await this.cache.del(`tokens-revoked-at:${userId}`); // invalida cache pra refletir imediatamente
        } catch {
            // se o del falhar, o pior caso é o cache antigo durar até 5min a mais - aceitável
        }
    }

    async revokeSession(sessionId: string): Promise<void> {
        try {
            // Marca a sessão específica como revogada por 1h (cobre todo o tempo de vida de qualquer accessToken emitido para ela)
            await this.cache.set(`session-revoked:${sessionId}`, '1', 'EX', 3600);
        } catch {
            // Se o Redis estiver indisponível, o fallback no banco em isSessionRevoked cobrirá
        }
    }

    async isSessionRevoked(sessionId: string): Promise<boolean> {
        const cacheKey = `session-revoked:${sessionId}`;
        try {
            const cached = await this.cache.get(cacheKey);
            if (cached !== null) {
                return cached === '1';
            }
        } catch {
            // Redis fora do ar: segue pro fallback no banco
        }

        if (!this.refreshTokenRepository) {
            return false;
        }

        const session = await this.refreshTokenRepository.findById(sessionId);
        // Sessão explicitamente encerrada tem expiresAt vencido (enquanto rotação mantém expiresAt no futuro para o grace period)
        const revoked = !session || (session.revokedAt !== null && new Date() > new Date(session.expiresAt));

        try {
            await this.cache.set(cacheKey, revoked ? '1' : '0', 'EX', 300);
        } catch {
            // falha de cache não bloqueia autenticação
        }

        return revoked;
    }
}

```

# File: src\modules\authentication\providers\refresh-grace-cache.provider.ts

```typescript
// src/modules/authentication/providers/refresh-grace-cache.provider.ts
import { logger } from '@/common/utils/logger';
import { env } from '@/env';
import crypto from 'node:crypto';
import { IRedisCache } from './authentication.provider';

export interface GraceRotationEntry {
    sessionId: string;
    accessToken: string;
    refreshToken: string;
    expiresAt: string;
    isPersistent: boolean;
}

export interface IRefreshGraceCacheProvider {
    get(previousTokenHash: string): Promise<GraceRotationEntry | null>;
    set(previousTokenHash: string, entry: GraceRotationEntry, ttlSeconds: number): Promise<void>;
    del(previousTokenHash: string): Promise<void>;
}

const ENCRYPTION_KEY = Buffer.from(crypto.hkdfSync('sha256', env.JWT_SECRET, 'auth-refresh-grace-salt', 'refresh-grace-cache-v1', 32));

function encryptEntry(entry: GraceRotationEntry): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
    const encrypted = Buffer.concat([cipher.update(JSON.stringify(entry), 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return `${iv.toString('base64')}.${authTag.toString('base64')}.${encrypted.toString('base64')}`;
}

function decryptEntry(raw: string): GraceRotationEntry | null {
    try {
        const [ivB64, tagB64, dataB64] = raw.split('.');
        if (!ivB64 || !tagB64 || !dataB64) return null;

        const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, Buffer.from(ivB64, 'base64'));
        decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
        const decrypted = Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]);

        return JSON.parse(decrypted.toString('utf8')) as GraceRotationEntry;
    } catch {
        return null;
    }
}

export class RefreshGraceCacheProvider implements IRefreshGraceCacheProvider {
    private buildKey(previousTokenHash: string): string {
        return `refresh-grace:${previousTokenHash}`;
    }

    constructor(private readonly cache: IRedisCache) {}

    async get(previousTokenHash: string): Promise<GraceRotationEntry | null> {
        try {
            const raw = await this.cache.get(this.buildKey(previousTokenHash));
            if (!raw) return null;
            return decryptEntry(raw);
        } catch (error) {
            logger.warn({ err: error }, '[RefreshGraceCache] Falha ao ler grace cache no Redis (fail-open)');
            return null;
        }
    }

    async set(previousTokenHash: string, entry: GraceRotationEntry, ttlSeconds: number): Promise<void> {
        try {
            await this.cache.set(this.buildKey(previousTokenHash), encryptEntry(entry), 'EX', ttlSeconds);
        } catch (error) {
            logger.warn({ err: error }, '[RefreshGraceCache] Falha ao gravar grace cache no Redis (fail-open)');
        }
    }

    async del(previousTokenHash: string): Promise<void> {
        try {
            await this.cache.del(this.buildKey(previousTokenHash));
        } catch (error) {
            logger.warn({ err: error }, '[RefreshGraceCache] Falha ao remover grace cache no Redis (fail-open)');
        }
    }
}

```

# File: src\modules\authentication\providers\totp.provider.ts

```typescript
import { env } from '@/env';
import crypto from 'node:crypto';
import * as OTPAuth from 'otpauth';

export interface GeneratedTotpSetup {
    secretBase32: string;
    otpauthUrl: string;
}

export interface ITotpProvider {
    generateSecret(accountEmail: string): GeneratedTotpSetup;
    /**
     * Valida o código de 6 dígitos na janela ±1 step (90s totais).
     * Retorna o número absoluto do time-step validado (para proteção anti-replay) ou null se inválido.
     */
    verifyCode(secretBase32: string, code: string, timestampMs?: number): number | null;
    encryptSecret(secretBase32: string): string;
    decryptSecret(encrypted: string): string | null;
    generateBackupCodes(count?: number): string[];
    hashBackupCode(userId: string, rawCode: string): string;
}

const TOTP_PERIOD_SECONDS = 30;
const BACKUP_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 chars sem ambíguos (0/O, 1/I)

const TOTP_ENCRYPTION_KEY = Buffer.from(crypto.hkdfSync('sha256', env.TWO_FACTOR_ENCRYPTION_KEY, 'auth-totp-secret-salt', 'totp-secret-v1', 32));
const BACKUP_CODE_HMAC_KEY = Buffer.from(crypto.hkdfSync('sha256', env.TWO_FACTOR_ENCRYPTION_KEY, 'auth-backup-code-salt', 'backup-code-v1', 32));

function generateSingleBackupCode(): string {
    const bytes = crypto.randomBytes(10);
    let chars = '';
    for (let i = 0; i < 10; i++) {
        chars += BACKUP_CODE_ALPHABET[bytes[i] & 31];
    }
    // Formato XXXX-XXXX-XX (50 bits de entropia por código)
    return `${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 10)}`;
}

export class OtpAuthTotpProvider implements ITotpProvider {
    generateSecret(accountEmail: string): GeneratedTotpSetup {
        const secret = new OTPAuth.Secret({ size: 20 }); // 160 bits (RFC 4226 / RFC 6238)
        const totp = new OTPAuth.TOTP({
            issuer: env.TOTP_ISSUER,
            label: accountEmail,
            algorithm: 'SHA1',
            digits: 6,
            period: TOTP_PERIOD_SECONDS,
            secret,
        });

        return {
            secretBase32: secret.base32,
            otpauthUrl: totp.toString(),
        };
    }

    verifyCode(secretBase32: string, code: string, timestampMs = Date.now()): number | null {
        const normalizedCode = code.trim();
        if (!/^\d{6}$/.test(normalizedCode)) {
            return null;
        }

        const totp = new OTPAuth.TOTP({
            issuer: env.TOTP_ISSUER,
            algorithm: 'SHA1',
            digits: 6,
            period: TOTP_PERIOD_SECONDS,
            secret: OTPAuth.Secret.fromBase32(secretBase32),
        });

        const delta = totp.validate({ token: normalizedCode, window: 1, timestamp: timestampMs });
        if (delta === null) {
            return null;
        }

        const currentCounter = Math.floor(timestampMs / 1000 / TOTP_PERIOD_SECONDS);
        return currentCounter + delta;
    }

    encryptSecret(secretBase32: string): string {
        const iv = crypto.randomBytes(12);
        const cipher = crypto.createCipheriv('aes-256-gcm', TOTP_ENCRYPTION_KEY, iv);
        const encrypted = Buffer.concat([cipher.update(secretBase32, 'utf8'), cipher.final()]);
        const authTag = cipher.getAuthTag();

        return `${iv.toString('base64')}.${authTag.toString('base64')}.${encrypted.toString('base64')}`;
    }

    decryptSecret(encrypted: string): string | null {
        try {
            const [ivB64, tagB64, dataB64] = encrypted.split('.');
            if (!ivB64 || !tagB64 || !dataB64) return null;

            const decipher = crypto.createDecipheriv('aes-256-gcm', TOTP_ENCRYPTION_KEY, Buffer.from(ivB64, 'base64'));
            decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
            const decrypted = Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]);

            return decrypted.toString('utf8');
        } catch {
            return null;
        }
    }

    generateBackupCodes(count = 8): string[] {
        const codes = new Set<string>();
        while (codes.size < count) {
            codes.add(generateSingleBackupCode());
        }
        return [...codes];
    }

    hashBackupCode(userId: string, rawCode: string): string {
        const normalized = rawCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        return crypto.createHmac('sha256', BACKUP_CODE_HMAC_KEY).update(`${userId}:${normalized}`).digest('hex');
    }
}

```

# File: src\modules\authentication\providers\two-factor-state.provider.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { logger } from '@/common/utils/logger';
import { IRedisCache } from './authentication.provider';

export interface TwoFactorChallengeState {
    userId: string;
    rememberMe: boolean;
    createdAt: number;
    passwordFingerprint?: string;
}

export interface ITwoFactorRedisClient extends IRedisCache {
    set(key: string, value: string, mode: 'EX', seconds: number): Promise<'OK' | null>;
    set(key: string, value: string, mode: 'EX', seconds: number, nx: 'NX'): Promise<'OK' | null>;
    incr(key: string): Promise<number>;
    expire(key: string, seconds: number): Promise<number>;
}

export interface ITwoFactorStateProvider {
    savePendingSetup(userId: string, encryptedSecret: string, ttlSeconds: number): Promise<void>;
    getPendingSetup(userId: string): Promise<string | null>;
    deletePendingSetup(userId: string): Promise<void>;

    saveLoginChallenge(challengeTokenHash: string, state: TwoFactorChallengeState, ttlSeconds: number): Promise<void>;
    getLoginChallenge(challengeTokenHash: string): Promise<TwoFactorChallengeState | null>;
    incrementChallengeAttempts(challengeTokenHash: string, ttlSeconds: number): Promise<number>;
    consumeLoginChallenge(challengeTokenHash: string): Promise<boolean>;
    deleteLoginChallenge(challengeTokenHash: string): Promise<void>;

    /**
     * Marca atomicamente o time-step TOTP como utilizado (SET ... NX).
     * Retorna true se foi o primeiro uso, ou false se o código já foi consumido.
     */
    tryMarkTotpCounterUsed(userId: string, counter: number): Promise<boolean>;
}

const ANTI_REPLAY_TTL_SECONDS = 120;

export class TwoFactorStateProvider implements ITwoFactorStateProvider {
    constructor(private readonly cache: ITwoFactorRedisClient) {}

    private setupKey(userId: string): string {
        return `2fa-setup:${userId}`;
    }

    private challengeKey(challengeTokenHash: string): string {
        return `2fa-challenge:${challengeTokenHash}`;
    }

    private challengeAttemptsKey(challengeTokenHash: string): string {
        return `2fa-challenge-attempts:${challengeTokenHash}`;
    }

    private replayKey(userId: string, counter: number): string {
        return `2fa-totp-used:${userId}:${counter}`;
    }

    async savePendingSetup(userId: string, encryptedSecret: string, ttlSeconds: number): Promise<void> {
        try {
            await this.cache.set(this.setupKey(userId), encryptedSecret, 'EX', ttlSeconds);
        } catch (error) {
            logger.error({ err: error, userId }, '[TwoFactorState] Falha ao salvar setup 2FA no Redis');
            throw new AppError('Serviço de autenticação em dois fatores temporariamente indisponível. Tente novamente.', 503);
        }
    }

    async getPendingSetup(userId: string): Promise<string | null> {
        try {
            return await this.cache.get(this.setupKey(userId));
        } catch (error) {
            logger.error({ err: error, userId }, '[TwoFactorState] Falha ao ler setup 2FA no Redis');
            throw new AppError('Serviço de autenticação em dois fatores temporariamente indisponível. Tente novamente.', 503);
        }
    }

    async deletePendingSetup(userId: string): Promise<void> {
        try {
            await this.cache.del(this.setupKey(userId));
        } catch (error) {
            logger.warn({ err: error, userId }, '[TwoFactorState] Falha ao remover setup 2FA no Redis');
        }
    }

    async saveLoginChallenge(challengeTokenHash: string, state: TwoFactorChallengeState, ttlSeconds: number): Promise<void> {
        try {
            await this.cache.set(this.challengeKey(challengeTokenHash), JSON.stringify(state), 'EX', ttlSeconds);
            await this.cache.del(this.challengeAttemptsKey(challengeTokenHash));
        } catch (error) {
            logger.error({ err: error, userId: state.userId }, '[TwoFactorState] Falha ao salvar challenge 2FA no Redis');
            throw new AppError('Serviço de autenticação em dois fatores temporariamente indisponível. Tente novamente.', 503);
        }
    }

    async getLoginChallenge(challengeTokenHash: string): Promise<TwoFactorChallengeState | null> {
        try {
            const raw = await this.cache.get(this.challengeKey(challengeTokenHash));
            if (!raw) return null;
            return JSON.parse(raw) as TwoFactorChallengeState;
        } catch (error) {
            logger.error({ err: error }, '[TwoFactorState] Falha ao ler challenge 2FA no Redis');
            throw new AppError('Serviço de autenticação em dois fatores temporariamente indisponível. Tente novamente.', 503);
        }
    }

    async incrementChallengeAttempts(challengeTokenHash: string, ttlSeconds: number): Promise<number> {
        try {
            const attemptsKey = this.challengeAttemptsKey(challengeTokenHash);
            const attempts = await this.cache.incr(attemptsKey);
            if (attempts === 1) {
                await this.cache.expire(attemptsKey, ttlSeconds);
            }
            return attempts;
        } catch (error) {
            logger.error({ err: error }, '[TwoFactorState] Falha ao incrementar tentativas de challenge 2FA no Redis');
            throw new AppError('Serviço de autenticação em dois fatores temporariamente indisponível. Tente novamente.', 503);
        }
    }

    async consumeLoginChallenge(challengeTokenHash: string): Promise<boolean> {
        try {
            const deleted = await this.cache.del(this.challengeKey(challengeTokenHash));
            await this.cache.del(this.challengeAttemptsKey(challengeTokenHash)).catch(() => undefined);
            return deleted > 0;
        } catch (error) {
            logger.error({ err: error }, '[TwoFactorState] Falha ao consumir challenge 2FA no Redis');
            throw new AppError('Serviço de autenticação em dois fatores temporariamente indisponível. Tente novamente.', 503);
        }
    }

    async deleteLoginChallenge(challengeTokenHash: string): Promise<void> {
        try {
            await Promise.all([this.cache.del(this.challengeKey(challengeTokenHash)), this.cache.del(this.challengeAttemptsKey(challengeTokenHash))]);
        } catch (error) {
            logger.warn({ err: error }, '[TwoFactorState] Falha ao remover challenge 2FA no Redis');
        }
    }

    async tryMarkTotpCounterUsed(userId: string, counter: number): Promise<boolean> {
        try {
            const result = await this.cache.set(this.replayKey(userId, counter), '1', 'EX', ANTI_REPLAY_TTL_SECONDS, 'NX');
            return result === 'OK';
        } catch (error) {
            logger.warn({ err: error, userId }, '[TwoFactorState] Falha ao marcar anti-replay no Redis (fail-open)');
            return true;
        }
    }
}

```

# File: src\modules\authentication\repositories\login-attempts.repository.ts

```typescript
import { DatabaseType } from '@/database';
import { loginAttempts } from '@/database/schema';
import { count, desc, eq, lt, or } from 'drizzle-orm';
import { LoginAttempt } from '../types/authentication.types';

export interface ILoginAttemptsRepository {
    generateAttempt(
        status: 'success' | 'fail',
        ipAddress: string,
        city: string | null,
        region: string | null,
        country: string | null,
        os: string | null,
        deviceType: string | null,
        email?: string,
        userId?: string,
    ): Promise<LoginAttempt | null>;
    findByUserId(userId: string, page: number, limit: number): Promise<{ attempts: LoginAttempt[]; total: number }>;
    anonymizeByUser(userId: string, email?: string): Promise<void>;
    deleteOlderThan(beforeDate: Date): Promise<number>;
}

export class DrizzleLoginAttemptsRepository implements ILoginAttemptsRepository {
    constructor(private readonly db: DatabaseType) {}

    async generateAttempt(
        status: 'success' | 'fail',
        ipAddress: string,
        city: string | null,
        region: string | null,
        country: string | null,
        os: string | null,
        deviceType: string | null,
        email?: string,
        userId?: string,
    ): Promise<LoginAttempt | null> {
        const [attempt] = await this.db
            .insert(loginAttempts)
            .values({ status, ipAddress, city, region, country, os, deviceType, email: email ?? null, userId: userId ?? null })
            .returning();

        return attempt || null;
    }

    async findByUserId(userId: string, page: number, limit: number): Promise<{ attempts: LoginAttempt[]; total: number }> {
        const offset = (page - 1) * limit;
        const [countResult, attempts] = await Promise.all([
            this.db.select({ count: count() }).from(loginAttempts).where(eq(loginAttempts.userId, userId)),
            this.db.select().from(loginAttempts).where(eq(loginAttempts.userId, userId)).orderBy(desc(loginAttempts.createdAt)).limit(limit).offset(offset),
        ]);

        return {
            attempts,
            total: Number(countResult[0]?.count ?? 0),
        };
    }

    async anonymizeByUser(userId: string, email?: string): Promise<void> {
        const condition = email ? or(eq(loginAttempts.userId, userId), eq(loginAttempts.email, email)) : eq(loginAttempts.userId, userId);

        await this.db
            .update(loginAttempts)
            .set({
                userId: null,
                email: null,
                ipAddress: '0.0.0.0',
                city: null,
                region: null,
                country: null,
                browser: null,
                os: null,
                deviceType: null,
            })
            .where(condition);
    }

    async deleteOlderThan(beforeDate: Date): Promise<number> {
        const deleted = await this.db.delete(loginAttempts).where(lt(loginAttempts.createdAt, beforeDate)).returning({ id: loginAttempts.id });

        return deleted.length;
    }
}

```

# File: src\modules\authentication\repositories\refresh-tokens.repository.ts

```typescript
import { DatabaseType, TransactionClient } from '@/database';
import { refreshTokens } from '@/database/schema';
import { and, desc, eq, gt, isNull, lt, not, or } from 'drizzle-orm';
import { RefreshToken } from '../types/authentication.types';

export interface IRefreshTokensRepository {
    create(
        userId: string,
        hashedToken: string,
        expiresAt: Date,
        ipAddress: string,
        city: string | null,
        region: string | null,
        country: string | null,
        os: string | null,
        deviceType: string | null,
        db?: TransactionClient,
        isPersistent?: boolean,
    ): Promise<string>;
    findById(id: string): Promise<RefreshToken | null>;
    findByTokenHash(hashedToken: string): Promise<RefreshToken | null>;
    findActiveByUserId(userId: string): Promise<RefreshToken[]>;
    revokeToken(id: string, db?: TransactionClient, expireImmediately?: boolean): Promise<boolean>;
    revokeAllTokensByUser(userId: string, exceptHashedToken?: string, db?: TransactionClient): Promise<void>;
    deleteExpiredOrOldRevoked(revokedBeforeDate: Date): Promise<number>;
    transaction<T>(fn: (db: TransactionClient) => Promise<T>): Promise<T>;
    findByTokenHashForUpdate(hashedToken: string, db: TransactionClient): Promise<RefreshToken | null>;
}

export class DrizzleRefreshsTokenRepository implements IRefreshTokensRepository {
    constructor(private readonly db: DatabaseType) {}

    async create(
        userId: string,
        hashedToken: string,
        expiresAt: Date,
        ipAddress: string,
        city: string | null,
        region: string | null,
        country: string | null,
        os: string | null,
        deviceType: string | null,
        db?: TransactionClient,
        isPersistent = true,
    ): Promise<string> {
        const executor = db || this.db;
        const [tokenRecord] = await executor
            .insert(refreshTokens)
            .values({
                userId,
                hashedToken,
                expiresAt,
                isPersistent,
                revokedAt: null,
                ipAddress,
                city,
                region,
                country,
                os,
                deviceType,
            })
            .returning();

        return tokenRecord.id;
    }

    async findById(id: string): Promise<RefreshToken | null> {
        const [tokenRecord] = await this.db.select().from(refreshTokens).where(eq(refreshTokens.id, id));

        return tokenRecord || null;
    }

    async findByTokenHash(hashedToken: string): Promise<RefreshToken | null> {
        const [tokenRecord] = await this.db.select().from(refreshTokens).where(eq(refreshTokens.hashedToken, hashedToken));

        return tokenRecord || null;
    }

    async findActiveByUserId(userId: string): Promise<RefreshToken[]> {
        return this.db
            .select()
            .from(refreshTokens)
            .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt), gt(refreshTokens.expiresAt, new Date())))
            .orderBy(desc(refreshTokens.createdAt));
    }

    async revokeToken(id: string, db?: TransactionClient, expireImmediately = false): Promise<boolean> {
        const executor = db || this.db;
        const now = new Date();
        const updatePayload: { revokedAt: Date; updatedAt: Date; expiresAt?: Date } = {
            revokedAt: now,
            updatedAt: now,
        };
        if (expireImmediately) {
            updatePayload.expiresAt = new Date(now.getTime() - 1);
        }

        const result = await executor
            .update(refreshTokens)
            .set(updatePayload)
            .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.revokedAt)))
            .returning({ id: refreshTokens.id });

        return result.length > 0;
    }

    async revokeAllTokensByUser(userId: string, exceptHashedToken?: string, db?: TransactionClient): Promise<void> {
        const executor = db || this.db;

        // Alvo: apenas tokens ATIVOS (revokedAt IS NULL) do usuário.
        // Antes filtrava isNotNull(revokedAt) — o inverso do pretendido — e por isso
        // "logout global" e a mitigação de reuso não revogavam nada de fato.
        const conditions = [eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)];

        if (exceptHashedToken) {
            conditions.push(not(eq(refreshTokens.hashedToken, exceptHashedToken)));
        }

        await executor
            .update(refreshTokens)
            .set({ revokedAt: new Date() })
            .where(and(...conditions));
    }

    async deleteExpiredOrOldRevoked(revokedBeforeDate: Date): Promise<number> {
        const deleted = await this.db
            .delete(refreshTokens)
            .where(or(lt(refreshTokens.expiresAt, new Date()), lt(refreshTokens.revokedAt, revokedBeforeDate)))
            .returning({ id: refreshTokens.id });

        return deleted.length;
    }

    async transaction<T>(fn: (db: TransactionClient) => Promise<T>): Promise<T> {
        return await this.db.transaction(fn);
    }

    async findByTokenHashForUpdate(hashedToken: string, db: TransactionClient): Promise<RefreshToken | null> {
        const [tokenRecord] = await db.select().from(refreshTokens).where(eq(refreshTokens.hashedToken, hashedToken)).for('update');

        return tokenRecord || null;
    }
}

```

# File: src\modules\authentication\repositories\trusted-devices.repository.ts

```typescript
import { DatabaseType, TransactionClient } from '@/database';
import { trustedDevices } from '@/database/schema';
import { and, desc, eq, gt, isNull, lt, not, or } from 'drizzle-orm';
import { TrustedDevice } from '../types/authentication.types';

export interface CreateTrustedDeviceInput {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    ipAddress: string;
    browser: string | null;
    os: string | null;
    deviceType: string | null;
}

export interface ITrustedDevicesRepository {
    create(data: CreateTrustedDeviceInput): Promise<TrustedDevice>;
    findValidByTokenHash(userId: string, tokenHash: string): Promise<TrustedDevice | null>;
    touchLastUsed(id: string): Promise<void>;
    findActiveByUserId(userId: string): Promise<TrustedDevice[]>;
    revokeById(userId: string, deviceId: string): Promise<TrustedDevice | null>;
    revokeAllByUser(userId: string, exceptTokenHash?: string, db?: TransactionClient): Promise<void>;
    deleteExpiredOrOldRevoked(revokedBeforeDate: Date): Promise<number>;
}

export class DrizzleTrustedDevicesRepository implements ITrustedDevicesRepository {
    constructor(private readonly db: DatabaseType) {}

    async create(data: CreateTrustedDeviceInput): Promise<TrustedDevice> {
        const [device] = await this.db
            .insert(trustedDevices)
            .values({
                userId: data.userId,
                tokenHash: data.tokenHash,
                expiresAt: data.expiresAt,
                revokedAt: null,
                lastUsedAt: new Date(),
                ipAddress: data.ipAddress,
                browser: data.browser,
                os: data.os,
                deviceType: data.deviceType,
            })
            .returning();

        return device;
    }

    async findValidByTokenHash(userId: string, tokenHash: string): Promise<TrustedDevice | null> {
        const [device] = await this.db
            .select()
            .from(trustedDevices)
            .where(and(eq(trustedDevices.userId, userId), eq(trustedDevices.tokenHash, tokenHash), isNull(trustedDevices.revokedAt), gt(trustedDevices.expiresAt, new Date())));

        return device || null;
    }

    async touchLastUsed(id: string): Promise<void> {
        await this.db.update(trustedDevices).set({ lastUsedAt: new Date() }).where(eq(trustedDevices.id, id));
    }

    async findActiveByUserId(userId: string): Promise<TrustedDevice[]> {
        return this.db
            .select()
            .from(trustedDevices)
            .where(and(eq(trustedDevices.userId, userId), isNull(trustedDevices.revokedAt), gt(trustedDevices.expiresAt, new Date())))
            .orderBy(desc(trustedDevices.createdAt));
    }

    async revokeById(userId: string, deviceId: string): Promise<TrustedDevice | null> {
        const [revoked] = await this.db
            .update(trustedDevices)
            .set({ revokedAt: new Date() })
            .where(and(eq(trustedDevices.id, deviceId), eq(trustedDevices.userId, userId), isNull(trustedDevices.revokedAt)))
            .returning();

        return revoked || null;
    }

    async revokeAllByUser(userId: string, exceptTokenHash?: string, db?: TransactionClient): Promise<void> {
        const executor = db || this.db;
        const conditions = [eq(trustedDevices.userId, userId), isNull(trustedDevices.revokedAt)];
        if (exceptTokenHash) {
            conditions.push(not(eq(trustedDevices.tokenHash, exceptTokenHash)));
        }

        await executor
            .update(trustedDevices)
            .set({ revokedAt: new Date() })
            .where(and(...conditions));
    }

    async deleteExpiredOrOldRevoked(revokedBeforeDate: Date): Promise<number> {
        const deleted = await this.db
            .delete(trustedDevices)
            .where(or(lt(trustedDevices.expiresAt, new Date()), lt(trustedDevices.revokedAt, revokedBeforeDate)))
            .returning({ id: trustedDevices.id });

        return deleted.length;
    }
}

```

# File: src\modules\authentication\repositories\user-backup-codes.repository.ts

```typescript
import { DatabaseType, TransactionClient } from '@/database';
import { userBackupCodes } from '@/database/schema';
import { and, count, eq, isNull } from 'drizzle-orm';

export interface IUserBackupCodesRepository {
    replaceForUser(userId: string, codeHashes: string[], db?: TransactionClient): Promise<void>;
    consumeByHash(userId: string, codeHash: string): Promise<boolean>;
    countRemaining(userId: string): Promise<number>;
    deleteAllByUser(userId: string, db?: TransactionClient): Promise<void>;
}

export class DrizzleUserBackupCodesRepository implements IUserBackupCodesRepository {
    constructor(private readonly db: DatabaseType) {}

    async replaceForUser(userId: string, codeHashes: string[], db?: TransactionClient): Promise<void> {
        const execute = async (executor: DatabaseType | TransactionClient) => {
            await executor.delete(userBackupCodes).where(eq(userBackupCodes.userId, userId));

            if (codeHashes.length > 0) {
                await executor.insert(userBackupCodes).values(
                    codeHashes.map((codeHash) => ({
                        userId,
                        codeHash,
                        usedAt: null,
                    })),
                );
            }
        };

        if (db) {
            await execute(db);
            return;
        }

        await this.db.transaction(async (tx) => execute(tx));
    }

    async consumeByHash(userId: string, codeHash: string): Promise<boolean> {
        const updated = await this.db
            .update(userBackupCodes)
            .set({ usedAt: new Date() })
            .where(and(eq(userBackupCodes.userId, userId), eq(userBackupCodes.codeHash, codeHash), isNull(userBackupCodes.usedAt)))
            .returning({ id: userBackupCodes.id });

        return updated.length > 0;
    }

    async countRemaining(userId: string): Promise<number> {
        const [result] = await this.db
            .select({ total: count() })
            .from(userBackupCodes)
            .where(and(eq(userBackupCodes.userId, userId), isNull(userBackupCodes.usedAt)));

        return Number(result?.total ?? 0);
    }

    async deleteAllByUser(userId: string, db?: TransactionClient): Promise<void> {
        const executor = db || this.db;
        await executor.delete(userBackupCodes).where(eq(userBackupCodes.userId, userId));
    }
}

```

# File: src\modules\authentication\schemas\authentication.schemas.ts

```typescript
import z from 'zod';

export const authenticateUserSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email('Formato de e-mail inválido')).nonoptional(),
    password: z.string().min(1, 'A senha é obrigatória').max(128, 'A senha deve ter no máximo 128 caracteres'),
    rememberMe: z.boolean().default(true),
});

export const forgotPasswordSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email('Formato de e-mail inválido')).nonoptional(),
});

export const refreshTokenSchema = z.object({
    refreshToken: z.string({
        error: 'O refresh token é obrigatório.',
    }),
});

export const resetPasswordSchema = z
    .object({
        resetPasswordToken: z.string().regex(/^[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*$/, 'Token com formato inválido'),
        password: z
            .string()
            .min(8, 'A senha deve ter no mínimo 8 caracteres')
            .max(128, 'A senha deve ter no máximo 128 caracteres')
            .regex(/[A-Z]/, 'A senha deve conter pelo menos uma letra maiúscula')
            .regex(/[!@#$%^&*(),.?":{}|<>]/, 'A senha deve conter pelo menos um caractere especial'),

        passwordConfirmation: z.string({
            error: 'O campo de confirmação de senha é obrigatório, mas não foi encontrado',
        }),
    })
    .refine((data) => data.password === data.passwordConfirmation, {
        message: 'As senhas não coincidem',
        path: ['passwordConfirmation'],
    });

export const changePasswordUserSchema = z
    .object({
        oldPassword: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres').max(128, 'A senha deve ter no máximo 128 caracteres'),
        newPassword: z
            .string()
            .min(8, 'A senha deve ter no mínimo 8 caracteres')
            .max(128, 'A senha deve ter no máximo 128 caracteres')
            .regex(/[A-Z]/, 'A senha deve conter pelo menos uma letra maiúscula')
            .regex(/[!@#$%^&*(),.?":{}|<>]/, 'A senha deve conter pelo menos um caractere especial'),

        passwordConfirmation: z.string({
            error: 'O campo de confirmação de senha é obrigatório, mas não foi encontrado',
        }),
    })
    .refine((data) => data.newPassword === data.passwordConfirmation, {
        message: 'As senhas não coincidem',
        path: ['passwordConfirmation'],
    })
    .refine((data) => data.oldPassword !== data.newPassword, {
        message: 'A nova senha não pode ser igual à senha atual',
        path: ['newPassword'],
    });

export const logoutAllDevicesSchema = z.object({
    keepCurrentSession: z.boolean().default(false),
});

// Gerando o tipo TypeScript a partir do Schema
export type AuthenticateUserDTO = z.input<typeof authenticateUserSchema>;
export type ForgotPasswordDTO = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordDTO = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordUserDTO = z.infer<typeof changePasswordUserSchema>;

```

# File: src\modules\authentication\schemas\two-factor.schemas.ts

```typescript
import z from 'zod';

const emptyStringToUndefined = <T extends z.ZodTypeAny>(schema: T) =>
    z.preprocess((val) => (typeof val === 'string' && val.trim() === '' ? undefined : val), schema.optional());

export const confirmTwoFactorSchema = z.object({
    code: z
        .string({ error: 'O código de 6 dígitos é obrigatório.' })
        .trim()
        .regex(/^\d{6}$/, 'O código deve conter exatamente 6 dígitos numéricos.'),
});

export const twoFactorPasswordSchema = z.object({
    password: z.string({ error: 'A senha atual é obrigatória.' }).min(1, 'A senha atual é obrigatória.').max(128, 'A senha deve ter no máximo 128 caracteres.'),
});

export const verifyTwoFactorLoginSchema = z
    .object({
        challengeToken: z.string({ error: 'Token de verificação 2FA é obrigatório.' }).trim().min(32, 'Token de verificação 2FA inválido.'),
        code: emptyStringToUndefined(
            z
                .string()
                .trim()
                .regex(/^\d{6}$/, 'O código deve conter exatamente 6 dígitos numéricos.'),
        ),
        recoveryCode: emptyStringToUndefined(z.string().trim().min(8, 'Código de recuperação inválido.').max(32, 'Código de recuperação inválido.')),
        trustDevice: z.boolean().default(false),
    })
    .refine((data) => Boolean(data.code) !== Boolean(data.recoveryCode), {
        message: 'Informe o código de 6 dígitos ou um código de recuperação.',
        path: ['code'],
    });

export type VerifyTwoFactorLoginDTO = z.infer<typeof verifyTwoFactorLoginSchema>;
export type ConfirmTwoFactorDTO = z.infer<typeof confirmTwoFactorSchema>;
export type TwoFactorPasswordDTO = z.infer<typeof twoFactorPasswordSchema>;

```

# File: src\modules\authentication\two-factor.composition.ts

```typescript
import { hashProvider, totpProvider, twoFactorStateProvider } from '@/common/composition-root';
import { trustedDevicesRepository, userBackupCodesRepository, userRepository } from '@/database/repositories';
import { TwoFactorController } from './two-factor.controller';
import { TwoFactorService } from './two-factor.service';

const twoFactorService = new TwoFactorService(userRepository, userBackupCodesRepository, trustedDevicesRepository, hashProvider, totpProvider, twoFactorStateProvider);

export const twoFactorController = new TwoFactorController(twoFactorService);

```

# File: src\modules\authentication\two-factor.controller.ts

```typescript
import { clearTrustedDeviceCookie, TRUSTED_DEVICE_COOKIE_NAME } from '@/common/utils/set-trusted-device-cookie';
import { Request, Response } from 'express';
import { TwoFactorService } from './two-factor.service';

export class TwoFactorController {
    constructor(private readonly twoFactorService: TwoFactorService) {}

    status = async (req: Request, res: Response): Promise<Response> => {
        const result = await this.twoFactorService.getStatus(req.user.id);
        return res.status(200).json(result);
    };

    setup = async (req: Request, res: Response): Promise<Response> => {
        const result = await this.twoFactorService.setup(req.user.id);
        return res.status(200).json(result);
    };

    confirm = async (req: Request, res: Response): Promise<Response> => {
        const { code } = req.body as { code: string };
        const result = await this.twoFactorService.confirm(req.user.id, code);
        return res.status(200).json(result);
    };

    disable = async (req: Request, res: Response): Promise<Response> => {
        const { password } = req.body as { password: string };
        await this.twoFactorService.disable(req.user.id, password);
        clearTrustedDeviceCookie(res);
        return res.status(204).send();
    };

    regenerateBackupCodes = async (req: Request, res: Response): Promise<Response> => {
        const { password } = req.body as { password: string };
        const result = await this.twoFactorService.regenerateBackupCodes(req.user.id, password);
        return res.status(200).json(result);
    };

    listTrustedDevices = async (req: Request, res: Response): Promise<Response> => {
        const currentDeviceToken = req.cookies?.[TRUSTED_DEVICE_COOKIE_NAME] as string | undefined;
        const devices = await this.twoFactorService.listTrustedDevices(req.user.id, currentDeviceToken);
        return res.status(200).json({ devices });
    };

    revokeTrustedDevice = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };
        const currentDeviceToken = req.cookies?.[TRUSTED_DEVICE_COOKIE_NAME] as string | undefined;
        const { isCurrentDevice } = await this.twoFactorService.revokeTrustedDevice(req.user.id, id, currentDeviceToken);
        if (isCurrentDevice) {
            clearTrustedDeviceCookie(res);
        }
        return res.status(204).send();
    };

    revokeAllTrustedDevices = async (req: Request, res: Response): Promise<Response> => {
        await this.twoFactorService.revokeAllTrustedDevices(req.user.id);
        clearTrustedDeviceCookie(res);
        return res.status(204).send();
    };
}

```

# File: src\modules\authentication\two-factor.service.ts

```typescript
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

```

# File: src\modules\authentication\types\authentication.types.ts

```typescript
import { loginAttempts, refreshTokens, trustedDevices, userBackupCodes } from '../../../database/schema';
import type { SafeUser, User } from '../../users/types/users.types';

// ==========================================
// REFRESH TOKENS
// ==========================================

// Tipos Base
export type RefreshToken = typeof refreshTokens.$inferSelect;
export type CreateRefreshToken = typeof refreshTokens.$inferInsert;

// Composições
export type RefreshTokenWithUser = RefreshToken & {
    user: User; // Um token sempre pertence a um usuário (notNull no schema)
};

export type RefreshTokenWithSafeUser = RefreshToken & {
    user: SafeUser; // Ideal para rotas que listam as sessões ativas do usuário
};

export type SafeSession = Omit<RefreshToken, 'hashedToken'> & {
    isCurrent: boolean;
};

// ==========================================
// LOGIN ATTEMPTS
// ==========================================

// Tipos Base
export type LoginAttempt = typeof loginAttempts.$inferSelect;
export type CreateLoginAttempt = typeof loginAttempts.$inferInsert;

export interface PaginatedLoginAttemptsResponse {
    attempts: LoginAttempt[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

// Composições
export type LoginAttemptWithUser = LoginAttempt & {
    // O usuário pode ser nulo aqui, pois tentativas de login falhas
    // podem ocorrer com e-mails não cadastrados
    user: User | null;
};

// ==========================================
// 2FA AUTHENTICATION
// ==========================================
export type UserBackupCode = typeof userBackupCodes.$inferSelect;
export type TrustedDevice = typeof trustedDevices.$inferSelect;
export type SafeTrustedDevice = Omit<TrustedDevice, 'tokenHash'> & {
    isCurrent: boolean;
};

```

# File: src\modules\consents\consents.composition.ts

```typescript
import { consentsRepository, userRepository } from '@/database/repositories';
import { ConsentsController } from './consents.controller';
import { ConsentsService } from './consents.service';

const consentsService = new ConsentsService(consentsRepository, userRepository);
export const consentsController = new ConsentsController(consentsService);

```

# File: src\modules\consents\consents.controller.ts

```typescript
import { Request, Response } from 'express';
import { ConsentsService } from './consents.service';
import { ConsentTypeParamDTO, RegisterConsentDTO } from './schemas/consents.schemas';

export class ConsentsController {
    constructor(private readonly consentsService: ConsentsService) {}

    listMine = async (req: Request, res: Response): Promise<Response> => {
        const result = await this.consentsService.getMyConsents(req.user.id);

        return res.status(200).json(result);
    };

    register = async (req: Request, res: Response): Promise<Response> => {
        const data = req.body as RegisterConsentDTO;
        const ipAddress = req.ip || req.socket?.remoteAddress || '0.0.0.0';
        const userAgent = req.headers['user-agent'] ?? null;

        const consent = await this.consentsService.registerConsent(req.user.id, data, ipAddress, userAgent);

        return res.status(201).json(consent);
    };

    revoke = async (req: Request, res: Response): Promise<Response> => {
        const { type } = req.params as unknown as ConsentTypeParamDTO;

        const revoked = await this.consentsService.revokeMyConsent(req.user.id, type);

        return res.status(200).json(revoked);
    };

    listByUser = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };

        const result = await this.consentsService.getUserConsents(id);

        return res.status(200).json(result);
    };
}

```

# File: src\modules\consents\consents.limiters.ts

```typescript
import { createRateLimiter } from '@/common/composition-root';

const WINDOW_MS = 15 * 60 * 1000;

export const consentsLimiters = {
    writeUser: createRateLimiter({
        scope: 'userId',
        windowMs: WINDOW_MS,
        max: 30,
        prefix: 'rl:consents:user_id:write:',
    }),
} as const;

```

# File: src\modules\consents\consents.routes.ts

```typescript
import { authMiddleware, authorize, emailConfirmationMiddleware } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { Router } from 'express';
import { consentsController } from './consents.composition';
import { consentsLimiters } from './consents.limiters';
import { consentTypeParamSchema, registerConsentSchema } from './schemas/consents.schemas';

export const consentsRoutes = Router();

consentsRoutes.get('/me', authMiddleware, emailConfirmationMiddleware, consentsController.listMine);
consentsRoutes.post(
    '/me',
    authMiddleware,
    emailConfirmationMiddleware,
    consentsLimiters.writeUser.middleware,
    validateDataMiddleware(registerConsentSchema),
    consentsController.register,
);
consentsRoutes.delete(
    '/me/:type',
    authMiddleware,
    emailConfirmationMiddleware,
    consentsLimiters.writeUser.middleware,
    validateParamsMiddleware(consentTypeParamSchema),
    consentsController.revoke,
);
consentsRoutes.get('/users/:id', authMiddleware, emailConfirmationMiddleware, authorize(['users:show']), validateParamsMiddleware(idParamSchema), consentsController.listByUser);

```

# File: src\modules\consents\consents.service.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { IUsersRepository } from '@/modules/users/repositories/users.repository';
import { IConsentsRepository } from './repositories/consents.repository';
import { RegisterConsentDTO } from './schemas/consents.schemas';
import { ConsentType, UserConsent, UserConsentsOverview } from './types/consents.types';

export class ConsentsService {
    constructor(
        private readonly consentsRepository: IConsentsRepository,
        private readonly usersRepository: IUsersRepository,
    ) {}

    async registerConsent(userId: string, data: RegisterConsentDTO, ipAddress: string, userAgent: string | null): Promise<UserConsent> {
        const user = await this.usersRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        return this.consentsRepository.grantConsent({
            userId,
            type: data.type,
            version: data.version,
            ipAddress,
            userAgent,
        });
    }

    async getMyConsents(userId: string): Promise<UserConsentsOverview> {
        const user = await this.usersRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        const [active, history] = await Promise.all([
            this.consentsRepository.findActiveByUserId(userId),
            this.consentsRepository.findAllByUserId(userId),
        ]);

        return { active, history };
    }

    async revokeMyConsent(userId: string, type: ConsentType): Promise<UserConsent> {
        const user = await this.usersRepository.findById(userId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        const revoked = await this.consentsRepository.revokeActiveByType(userId, type);
        if (!revoked) {
            throw new AppError('Nenhum consentimento ativo encontrado para este tipo.', 404);
        }

        return revoked;
    }

    async getUserConsents(targetUserId: string): Promise<UserConsentsOverview> {
        const user = await this.usersRepository.findById(targetUserId);
        if (!user) {
            throw new AppError('Usuário não encontrado.', 404);
        }

        const [active, history] = await Promise.all([
            this.consentsRepository.findActiveByUserId(targetUserId),
            this.consentsRepository.findAllByUserId(targetUserId),
        ]);

        return { active, history };
    }
}

```

# File: src\modules\consents\repositories\consents.repository.ts

```typescript
import { DatabaseType } from '@/database';
import { userConsents } from '@/database/schema';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { ConsentType, GrantConsentInput, UserConsent } from '../types/consents.types';

export interface IConsentsRepository {
    grantConsent(data: GrantConsentInput): Promise<UserConsent>;
    findActiveByUserId(userId: string): Promise<UserConsent[]>;
    findAllByUserId(userId: string): Promise<UserConsent[]>;
    revokeActiveByType(userId: string, type: ConsentType): Promise<UserConsent | null>;
}

export class DrizzleConsentsRepository implements IConsentsRepository {
    constructor(private readonly db: DatabaseType) {}

    async grantConsent(data: GrantConsentInput): Promise<UserConsent> {
        return this.db.transaction(async (tx) => {
            const [existingActive] = await tx
                .select()
                .from(userConsents)
                .where(and(eq(userConsents.userId, data.userId), eq(userConsents.type, data.type), isNull(userConsents.revokedAt)))
                .orderBy(desc(userConsents.acceptedAt))
                .limit(1);

            if (existingActive && existingActive.version === data.version) {
                return existingActive;
            }

            if (existingActive) {
                await tx
                    .update(userConsents)
                    .set({ revokedAt: new Date() })
                    .where(and(eq(userConsents.userId, data.userId), eq(userConsents.type, data.type), isNull(userConsents.revokedAt)));
            }

            const [created] = await tx
                .insert(userConsents)
                .values({
                    userId: data.userId,
                    type: data.type,
                    version: data.version,
                    ipAddress: data.ipAddress,
                    userAgent: data.userAgent,
                    revokedAt: null,
                })
                .returning();

            return created;
        });
    }

    async findActiveByUserId(userId: string): Promise<UserConsent[]> {
        return this.db
            .select()
            .from(userConsents)
            .where(and(eq(userConsents.userId, userId), isNull(userConsents.revokedAt)))
            .orderBy(desc(userConsents.acceptedAt));
    }

    async findAllByUserId(userId: string): Promise<UserConsent[]> {
        return this.db.select().from(userConsents).where(eq(userConsents.userId, userId)).orderBy(desc(userConsents.acceptedAt));
    }

    async revokeActiveByType(userId: string, type: ConsentType): Promise<UserConsent | null> {
        const [revoked] = await this.db
            .update(userConsents)
            .set({ revokedAt: new Date() })
            .where(and(eq(userConsents.userId, userId), eq(userConsents.type, type), isNull(userConsents.revokedAt)))
            .returning();

        return revoked || null;
    }
}

```

# File: src\modules\consents\schemas\consents.schemas.ts

```typescript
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

```

# File: src\modules\consents\types\consents.types.ts

```typescript
import { consentType, userConsents } from '@/database/schema';

export type ConsentType = (typeof consentType.enumValues)[number];
export type UserConsent = typeof userConsents.$inferSelect;

export interface GrantConsentInput {
    userId: string;
    type: ConsentType;
    version: string;
    ipAddress: string;
    userAgent: string | null;
}

export interface UserConsentsOverview {
    active: UserConsent[];
    history: UserConsent[];
}

```

# File: src\modules\departments\departments.composition.ts

```typescript
import { userPermissionsProvider } from '@/common/composition-root';
import { departmentsRepository } from '@/database/repositories';
import { DepartmentsController } from './departments.controller';
import { DepartmentsService } from './departments.service';

const departmentsService = new DepartmentsService(departmentsRepository, userPermissionsProvider);

export const departmentsController = new DepartmentsController(departmentsService);

```

# File: src\modules\departments\departments.controller.ts

```typescript
import { Request, Response } from 'express';
import { DepartmentsService } from './departments.service';
import { DepartmentsListQuery } from './schemas/departments.schemas';

export class DepartmentsController {
    constructor(private readonly departmentsService: DepartmentsService) {}

    list = async (req: Request, res: Response): Promise<Response> => {
        const { page, limit, name, startDate, endDate } = req.query as unknown as DepartmentsListQuery;
        const filters = { name, startDate, endDate };

        // const withPermissions = req.query.withPermissions === 'true' ? true : false; // (Futuramente se precisar podemos deixar a decisão de listar com as permissões para o frontend) - Lembrar que precisa refatorar o teste do controller caso implemente isso

        const departments = await this.departmentsService.list(page, limit, undefined, filters);

        return res.status(200).json(departments);
    };

    show = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };

        const department = await this.departmentsService.show(id);

        return res.status(200).json({ department });
    };

    create = async (req: Request, res: Response): Promise<Response> => {
        const data = { ...req.body, createdById: req.user.id };

        const department = await this.departmentsService.create(data, req.user.id);

        return res.status(201).json({ department });
    };

    update = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };
        const data = { ...req.body, updatedById: req.user.id };

        const department = await this.departmentsService.update(id, data, req.user.id);

        return res.status(200).json({ department });
    };

    delete = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };

        const department = await this.departmentsService.delete(id);

        return res.status(200).json({ department });
    };
}

```

# File: src\modules\departments\departments.routes.ts

```typescript
import { authMiddleware, authorize, emailConfirmationMiddleware } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { validateQueryMiddleware } from '@/common/http/middlewares/validate-query-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { Router } from 'express';
import { departmentsController } from './departments.composition';
import { departmentsCreateSchema, departmentsListQuerySchema, departmentsUpdateSchema } from './schemas/departments.schemas';

export const departmentsRoutes = Router();

departmentsRoutes.get(
    '/',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['departments:show']),
    validateQueryMiddleware(departmentsListQuerySchema),
    departmentsController.list,
);
departmentsRoutes.get(
    '/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['departments:show']),
    validateParamsMiddleware(idParamSchema),
    departmentsController.show,
);
departmentsRoutes.post(
    '/',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['departments:create']),
    validateDataMiddleware(departmentsCreateSchema),
    departmentsController.create,
);
departmentsRoutes.patch(
    '/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['departments:update']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(departmentsUpdateSchema),
    departmentsController.update,
);
departmentsRoutes.delete(
    '/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['departments:delete']),
    validateParamsMiddleware(idParamSchema),
    departmentsController.delete,
);

```

# File: src\modules\departments\departments.service.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { IUserPermissionsProvider } from '@/modules/user-access/providers/user-access.provider';
import { IDepartmentsRepository } from './repositories/departments.repository';
import { CreateDepartmentDTO, DepartmentsFilters, DepartmentWithPermissions, UpdateDepartmentDTO } from './types/departments.types';

export class DepartmentsService {
    constructor(
        private readonly departmentsRepository: IDepartmentsRepository,
        private readonly userPermissionsProvider: IUserPermissionsProvider,
    ) {}

    async list<T extends boolean>(page: number, limit: number, withPermissions?: T, filters?: DepartmentsFilters) {
        // O TypeScript sabe exatamente se departments será Department[] ou DepartmentWithPermissions[]
        const { departments, total } = await this.departmentsRepository.findMany(page, limit, withPermissions, filters);

        const totalPages = Math.ceil(total / limit) || 1;

        return {
            departments,
            meta: {
                page,
                limit,
                total,
                totalPages,
            },
        };
    }

    async show(id: string): Promise<DepartmentWithPermissions> {
        const permission = await this.departmentsRepository.findById(id, true);
        if (!permission) {
            throw new AppError('Departamento não encontrado em nossa base de dados.', 404);
        }

        return permission;
    }

    private async assertActorHasPermissions(permissionIds: string[], actorId?: string): Promise<void> {
        if (!actorId || permissionIds.length === 0) {
            return;
        }

        const actorPermissions = await this.userPermissionsProvider.getPermissions(actorId);
        if (actorPermissions.includes('*')) {
            return;
        }

        const requestedCodes = await this.departmentsRepository.getPermissionCodesByIds(permissionIds);
        const hasAllPermissions = requestedCodes.every((code) => actorPermissions.includes(code));
        if (!hasAllPermissions) {
            throw new AppError('Você não pode conceder ou gerenciar permissões que você não possui.', 403);
        }
    }

    async create(data: CreateDepartmentDTO, actorId?: string): Promise<DepartmentWithPermissions> {
        const department = await this.departmentsRepository.findByName(data.name);
        if (department) {
            throw new AppError('Já existe um departamento vinculado a esse nome.', 409);
        }

        // 🛡️ Valida se todas as permissões informadas realmente existem no banco e se o ator as possui
        if (data.permissions && data.permissions.length > 0) {
            const uniquePermissions = [...new Set(data.permissions)];
            const permissionsExist = await this.departmentsRepository.checkPermissionsExist(uniquePermissions);
            if (!permissionsExist) {
                throw new AppError('Um ou mais IDs de permissão informados são inválidos ou não existem.', 400);
            }

            await this.assertActorHasPermissions(uniquePermissions, actorId);
        }

        const createdDepartment = await this.departmentsRepository.create(data);
        if (!createdDepartment) {
            throw new AppError('Ocorreu algum problema durante a criação do departamento.', 500);
        }

        return createdDepartment;
    }

    async update(id: string, data: UpdateDepartmentDTO, actorId?: string): Promise<DepartmentWithPermissions> {
        if (Object.keys(data).length === 0) {
            throw new AppError('Nenhum campo foi enviado para atualização.', 400);
        }

        const department = await this.departmentsRepository.findById(id, true);
        if (!department) {
            throw new AppError('Departamento não encontrado em nossa base de dados.', 404);
        }

        const hasBasicDataChanges = Object.entries(data).some(([key, value]) => {
            if (key === 'permissions') return false;
            return department[key as keyof typeof department] !== value;
        });

        let hasPermissionChanges = false;
        if (data.permissions) {
            const uniqueIncomingIds = [...new Set(data.permissions)];

            // 🛡️ Valida se as permissões enviadas existem antes de processar a comparação
            if (uniqueIncomingIds.length > 0) {
                const permissionsExist = await this.departmentsRepository.checkPermissionsExist(uniqueIncomingIds);
                if (!permissionsExist) {
                    throw new AppError('Um ou mais IDs de permissão informados são inválidos ou não existem.', 400);
                }
            }

            const currentPermissionIds = department.permissions?.map((p) => p.id) || [];
            const currentSet = new Set(currentPermissionIds);
            const incomingSet = new Set(uniqueIncomingIds);

            const changedPermissionIds = [
                ...uniqueIncomingIds.filter((permId) => !currentSet.has(permId)),
                ...currentPermissionIds.filter((permId) => !incomingSet.has(permId)),
            ];

            hasPermissionChanges = changedPermissionIds.length > 0;

            if (hasPermissionChanges) {
                await this.assertActorHasPermissions(changedPermissionIds, actorId);
            }
        }

        if (!hasBasicDataChanges && !hasPermissionChanges) {
            return department;
        }

        if (data.name && data.name !== department.name) {
            const nameExists = await this.departmentsRepository.findByName(data.name);
            if (nameExists) {
                throw new AppError('Já existe outro departamento vinculado a esse nome.', 409);
            }
        }

        const updatedDepartment = await this.departmentsRepository.update(id, data);
        if (hasPermissionChanges) {
            await this.userPermissionsProvider.invalidatePermissionsByDepartment(id);
        }

        if (!updatedDepartment) {
            throw new AppError('Ocorreu algum problema durante a atualização do departamento.', 500);
        }

        return updatedDepartment;
    }

    async delete(id: string): Promise<void> {
        const permission = await this.departmentsRepository.findById(id);
        if (!permission) {
            throw new AppError('Departamento não encontrado em nossa base de dados.', 404);
        }

        const affectedUserIds = await this.userPermissionsProvider.getAffectedUserIdsByDepartment(id);
        await this.departmentsRepository.delete(id);
        await this.userPermissionsProvider.invalidatePermissionsForUsers(affectedUserIds);
    }
}

```

# File: src\modules\departments\repositories\department-permissions.repository.ts

```typescript
import { DatabaseType } from '@/database';
import { departmentPermissions } from '@/database/schema';
import { and, eq } from 'drizzle-orm';

export interface IDepartmentPermissionsRepository {
    getPermissionsByDepartmentId(departmentId: string): Promise<string[]>;
    setPermission(departmentId: string, permissionId: string): Promise<void>;
    removePermission(departmentId: string, permissionId: string): Promise<void>;
    removeAllPermissions(departmentId: string): Promise<void>;
}

export class DrizzleDepartmentPermissionsRepository implements IDepartmentPermissionsRepository {
    constructor(private readonly db: DatabaseType) {}

    async getPermissionsByDepartmentId(departmentId: string): Promise<string[]> {
        const results = await this.db
            .select({ permissionId: departmentPermissions.permissionId })
            .from(departmentPermissions)
            .where(eq(departmentPermissions.departmentId, departmentId));

        return results.map((bond) => bond.permissionId);
    }

    async setPermission(departmentId: string, permissionId: string): Promise<void> {
        await this.db.insert(departmentPermissions).values({ departmentId, permissionId }).onConflictDoNothing();
    }

    async removePermission(departmentId: string, permissionId: string): Promise<void> {
        const conditions = [eq(departmentPermissions.departmentId, departmentId), eq(departmentPermissions.permissionId, permissionId)];
        await this.db.delete(departmentPermissions).where(and(...conditions));
    }

    async removeAllPermissions(departmentId: string): Promise<void> {
        await this.db.delete(departmentPermissions).where(eq(departmentPermissions.departmentId, departmentId));
    }
}

```

# File: src\modules\departments\repositories\departments.repository.ts

```typescript
import { DatabaseType } from '@/database';
import { departmentPermissions, departments, permissions } from '@/database/schema';
import { Permission } from '@/modules/permissions/types/permissions.types';
import { and, count, desc, eq, gte, ilike, inArray, lte } from 'drizzle-orm';
import { CreateDepartmentDTO, Department, DepartmentsFilters, DepartmentsFindManyResponse, DepartmentWithPermissions, UpdateDepartmentDTO } from '../types/departments.types';

export interface IDepartmentsRepository {
    findByName(name: string): Promise<Department | null>;

    findById(id: string, withPermissions: true): Promise<DepartmentWithPermissions | null>;
    findById(id: string, withPermissions?: false): Promise<Department | null>;
    findById(id: string, withPermissions?: boolean): Promise<Department | DepartmentWithPermissions | null>;

    findMany(page: number, limit: number, withPermissions: true, filters?: DepartmentsFilters): Promise<DepartmentsFindManyResponse<true>>;
    findMany(page: number, limit: number, withPermissions?: false, filters?: DepartmentsFilters): Promise<DepartmentsFindManyResponse<false>>;
    findMany(page: number, limit: number, withPermissions?: boolean, filters?: DepartmentsFilters): Promise<DepartmentsFindManyResponse<true> | DepartmentsFindManyResponse<false>>;

    checkPermissionsExist(ids: string[]): Promise<boolean>;
    getPermissionCodesByIds(ids: string[]): Promise<string[]>;

    create(data: CreateDepartmentDTO): Promise<DepartmentWithPermissions>;
    update(id: string, data: UpdateDepartmentDTO): Promise<DepartmentWithPermissions>;
    delete(id: string): Promise<void>;
}

export class DrizzleDepartmentsRepository implements IDepartmentsRepository {
    constructor(private readonly db: DatabaseType) {}

    async findByName(name: string): Promise<Department | null> {
        const [result] = await this.db.select().from(departments).where(eq(departments.name, name));
        return result || null;
    }

    async findById(id: string, withPermissions: true): Promise<DepartmentWithPermissions | null>;
    async findById(id: string, withPermissions?: false): Promise<Department | null>;
    async findById(id: string, withPermissions: boolean = false): Promise<Department | DepartmentWithPermissions | null> {
        const [department] = await this.db.select().from(departments).where(eq(departments.id, id));
        if (!department) {
            return null;
        }

        if (!withPermissions) {
            return department;
        }

        const departmentPerms = await this.db
            .select({
                permission: permissions,
            })
            .from(departmentPermissions)
            .innerJoin(permissions, eq(departmentPermissions.permissionId, permissions.id))
            .where(eq(departmentPermissions.departmentId, id));

        return {
            ...department,
            permissions: departmentPerms.map((p) => p.permission),
        };
    }

    async findMany(page: number, limit: number, withPermissions: true, filters?: DepartmentsFilters): Promise<DepartmentsFindManyResponse<true>>;
    async findMany(page: number, limit: number, withPermissions?: false, filters?: DepartmentsFilters): Promise<DepartmentsFindManyResponse<false>>;
    async findMany<T extends boolean>(page: number, limit: number, withPermissions?: T, filters?: DepartmentsFilters): Promise<DepartmentsFindManyResponse<T>> {
        const offset = (page - 1) * limit;
        const isWithPermissions = Boolean(withPermissions);

        // CONSTRÓI AS CONDIÇÕES DINAMICAMENTE
        const conditions = [];

        if (filters?.name) {
            // ilike faz a busca ignorando maiúsculas/minúsculas (ex: %Vendas%)
            conditions.push(ilike(departments.name, `%${filters.name}%`));
        }
        if (filters?.startDate) {
            conditions.push(gte(departments.createdAt, filters.startDate));
        }
        if (filters?.endDate) {
            // Se quiser que pegue até o final do dia: lte(departments.createdAt, dataNoFinalDoDia)
            conditions.push(lte(departments.createdAt, filters.endDate));
        }

        // Se houver condições, junta com AND. Se não, fica undefined (sem WHERE).
        const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

        // APLICA O FILTRO NO COUNT E NA BUSCA PRINCIPAL
        const [countResult, items] = await Promise.all([
            this.db.select({ count: count() }).from(departments).where(whereClause),
            this.db.select().from(departments).where(whereClause).orderBy(desc(departments.createdAt)).limit(limit).offset(offset),
        ]);

        const total = Number(countResult[0]?.count ?? 0);

        if (!isWithPermissions || items.length === 0) {
            return {
                departments: items,
                total,
            } as unknown as DepartmentsFindManyResponse<T>;
        }

        const departmentIds = items.map((dep) => dep.id);

        const allRelations = await this.db
            .select({
                departmentId: departmentPermissions.departmentId,
                permission: permissions,
            })
            .from(departmentPermissions)
            .innerJoin(permissions, eq(departmentPermissions.permissionId, permissions.id))
            .where(inArray(departmentPermissions.departmentId, departmentIds));

        const permissionsMap = new Map<string, Permission[]>();
        for (const relation of allRelations) {
            const list = permissionsMap.get(relation.departmentId) || [];
            list.push(relation.permission);
            permissionsMap.set(relation.departmentId, list);
        }

        const departmentsWithPermissions: DepartmentWithPermissions[] = items.map((dep) => ({
            ...dep,
            permissions: permissionsMap.get(dep.id) || [],
        }));

        return {
            departments: departmentsWithPermissions,
            total,
        } as unknown as DepartmentsFindManyResponse<T>;
    }

    async checkPermissionsExist(ids: string[]): Promise<boolean> {
        if (!ids || ids.length === 0) {
            return true;
        }

        const found = await this.db.select({ id: permissions.id }).from(permissions).where(inArray(permissions.id, ids));

        return found.length === ids.length;
    }

    async getPermissionCodesByIds(ids: string[]): Promise<string[]> {
        if (!ids || ids.length === 0) {
            return [];
        }

        const found = await this.db.select({ code: permissions.code }).from(permissions).where(inArray(permissions.id, ids));

        return found.map((p) => p.code);
    }

    async create(data: CreateDepartmentDTO): Promise<DepartmentWithPermissions> {
        const { permissions: permissionIds, ...departmentData } = data;

        return await this.db.transaction(async (tx) => {
            const [department] = await tx.insert(departments).values(departmentData).returning();

            let associatedPermissions: Permission[] = [];

            if (permissionIds && permissionIds.length > 0) {
                const relationsToInsert = permissionIds.map((permissionId) => ({
                    departmentId: department.id,
                    permissionId,
                }));

                await tx.insert(departmentPermissions).values(relationsToInsert);

                associatedPermissions = await tx.select().from(permissions).where(inArray(permissions.id, permissionIds));
            }

            return {
                ...department,
                permissions: associatedPermissions,
            };
        });
    }

    async update(id: string, data: UpdateDepartmentDTO): Promise<DepartmentWithPermissions> {
        const { permissions: permissionIds, ...departmentData } = data;

        return await this.db.transaction(async (tx) => {
            let department: Department;

            if (Object.keys(departmentData).length > 0) {
                const [updated] = await tx
                    .update(departments)
                    .set({ ...departmentData, updatedAt: new Date() })
                    .where(eq(departments.id, id))
                    .returning();
                department = updated;
            } else {
                const [found] = await tx.select().from(departments).where(eq(departments.id, id));
                department = found;
            }

            if (permissionIds) {
                await tx.delete(departmentPermissions).where(eq(departmentPermissions.departmentId, id));

                if (permissionIds.length > 0) {
                    const relationsToInsert = permissionIds.map((permissionId) => ({
                        departmentId: id,
                        permissionId,
                    }));
                    await tx.insert(departmentPermissions).values(relationsToInsert);
                }
            }

            const departmentPerms = await tx
                .select({
                    permission: permissions,
                })
                .from(departmentPermissions)
                .innerJoin(permissions, eq(departmentPermissions.permissionId, permissions.id))
                .where(eq(departmentPermissions.departmentId, id));

            return {
                ...department,
                permissions: departmentPerms.map((p) => p.permission),
            };
        });
    }

    async delete(id: string): Promise<void> {
        await this.db.delete(departments).where(eq(departments.id, id));
    }
}

```

# File: src\modules\departments\repositories\user-departments.repository.ts

```typescript
import { DatabaseType } from '@/database';
import { departments, userDepartments, users } from '@/database/schema';
import { and, eq, getTableColumns } from 'drizzle-orm';
import { Department } from '../types/departments.types';

export interface IUserDepartmentsRepository {
    getDepartmentsByUserId(userId: string): Promise<Department[]>;
    getDepartmentsIdsByUserId(userId: string): Promise<string[]>;
    getDepartmentUsers(departmentId: string): Promise<string[]>;
    setDepartment(userId: string, departmentId: string, grantedById?: string): Promise<void>;
    setDepartments(userId: string, departmentIds: string[], grantedById?: string): Promise<void>;
    removeDepartment(userId: string, departmentId: string): Promise<void>;
    removeAllDepartments(userId: string): Promise<void>;
}

export class DrizzleUserDepartmentsRepository implements IUserDepartmentsRepository {
    constructor(private readonly db: DatabaseType) {}

    async getDepartmentsByUserId(userId: string): Promise<Department[]> {
        const departmentsColumns = getTableColumns(departments);
        const results = await this.db
            .select(departmentsColumns)
            .from(userDepartments)
            .innerJoin(departments, eq(userDepartments.departmentId, departments.id))
            .where(eq(userDepartments.userId, userId));

        return results;
    }

    async getDepartmentsIdsByUserId(userId: string): Promise<string[]> {
        const results = await this.db.select({ departmentId: userDepartments.departmentId }).from(userDepartments).where(eq(userDepartments.userId, userId));

        return results.map((bond) => bond.departmentId);
    }

    async getDepartmentUsers(departmentId: string): Promise<string[]> {
        const results = await this.db
            .select({ id: users.id })
            .from(userDepartments)
            .innerJoin(users, eq(userDepartments.userId, users.id))
            .where(eq(userDepartments.departmentId, departmentId));

        return results.map((result) => result.id);
    }

    async setDepartment(userId: string, departmentId: string, grantedById?: string): Promise<void> {
        await this.db.insert(userDepartments).values({ userId, departmentId, grantedById }).onConflictDoNothing();
    }

    async setDepartments(userId: string, departmentIds: string[], grantedById?: string): Promise<void> {
        await this.db.transaction(async (tx) => {
            await tx.delete(userDepartments).where(eq(userDepartments.userId, userId));

            const uniqueIds = [...new Set(departmentIds)];
            if (uniqueIds.length > 0) {
                const relationsToInsert = uniqueIds.map((departmentId) => ({
                    userId,
                    departmentId,
                    grantedById: grantedById ?? null,
                }));

                await tx.insert(userDepartments).values(relationsToInsert);
            }
        });
    }

    async removeDepartment(userId: string, departmentId: string): Promise<void> {
        const conditions = [eq(userDepartments.userId, userId), eq(userDepartments.departmentId, departmentId)];
        await this.db.delete(userDepartments).where(and(...conditions));
    }

    async removeAllDepartments(userId: string): Promise<void> {
        await this.db.delete(userDepartments).where(eq(userDepartments.userId, userId));
    }
}

```

# File: src\modules\departments\schemas\departments.schemas.ts

```typescript
import { createPaginationSchema } from '@/common/schemas/common.schemas';
import z from 'zod';

export const departmentsCreateSchema = z.object({
    name: z
        .string({ message: 'O nome do departamento é obrigatório.' })
        .trim()
        .min(2, 'O nome do departamento deve ter no mínimo 2 caracteres.')
        .max(100, 'O nome do departamento deve ter no máximo 100 caracteres.')
        .nonoptional(),

    description: z.string().trim().max(500, 'A descrição deve ter no máximo 500 caracteres.').optional().nullable(),

    permissions: z.array(z.uuid('Cada ID de permissão deve ser um UUID válido.')).optional(),
});

export const departmentsUpdateSchema = z.object({
    name: z
        .string({ message: 'O nome do departamento é obrigatório.' })
        .trim()
        .min(2, 'O nome do departamento deve ter no mínimo 2 caracteres.')
        .max(100, 'O nome do departamento deve ter no máximo 100 caracteres.')
        .optional(),

    description: z.string().trim().max(500, 'A descrição deve ter no máximo 500 caracteres.').optional().nullable(),

    permissions: z.array(z.uuid('Cada ID de permissão deve ser um UUID válido.')).optional(),
});

export const departmentsListQuerySchema = createPaginationSchema().extend({
    name: z.string().trim().optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
});
export type DepartmentsListQuery = z.infer<typeof departmentsListQuerySchema>;

```

# File: src\modules\departments\types\departments.types.ts

```typescript
import { departments } from '@/database/schema';
import { Permission } from '../../permissions/types/permissions.types';

type Prettify<T> = {
    [K in keyof T]: T[K];
} & {};
export type Department = typeof departments.$inferSelect;
export type CreateDepartmentDTO = Prettify<
    Partial<Pick<Department, 'description' | 'createdById'>> &
        Pick<Department, 'name'> & {
            permissions?: string[];
        }
>;
export type UpdateDepartmentDTO = Prettify<
    Partial<Pick<Department, 'name' | 'description' | 'createdById' | 'updatedById'>> & {
        permissions?: string[];
    }
>;

export type DepartmentWithPermissions = Department & {
    permissions: Permission[] | null;
};
export type DepartmentsFindManyResponse<T extends boolean> = {
    departments: T extends true ? DepartmentWithPermissions[] : Department[];
    total: number;
};

export interface DepartmentsFilters {
    name?: string;
    startDate?: Date;
    endDate?: Date;
}

```

# File: src\modules\permissions\permissions.composition.ts

```typescript
import { userPermissionsProvider } from '@/common/composition-root';
import { permissionsRepository } from '@/database/repositories';
import { PermissionsController } from './permissions.controller';
import { PermissionsService } from './permissions.service';

const permissionsService = new PermissionsService(permissionsRepository, userPermissionsProvider);

export const permissionsController = new PermissionsController(permissionsService);

```

# File: src\modules\permissions\permissions.controller.ts

```typescript
import { Request, Response } from 'express';
import { PermissionsService } from './permissions.service';
import { PermissionsListQuery } from './schemas/permissions.schemas';

export class PermissionsController {
    constructor(private readonly permissionsService: PermissionsService) {}

    list = async (req: Request, res: Response): Promise<Response> => {
        const { page, limit, code, startDate, endDate } = req.query as unknown as PermissionsListQuery;
        const filters = { code, startDate, endDate };

        const permissions = await this.permissionsService.list(page, limit, filters);

        return res.status(200).json(permissions);
    };

    show = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };

        const permission = await this.permissionsService.show(id);

        return res.status(200).json({ permission });
    };

    create = async (req: Request, res: Response): Promise<Response> => {
        const data = req.body;

        const permission = await this.permissionsService.create(data, req.user?.id);

        return res.status(201).json({ permission });
    };

    update = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };
        const data = req.body;

        const permission = await this.permissionsService.update(id, data, req.user?.id);

        return res.status(200).json({ permission });
    };

    delete = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };

        await this.permissionsService.delete(id, req.user?.id);

        return res.status(200).json({});
    };
}

```

# File: src\modules\permissions\permissions.routes.ts

```typescript
import { authMiddleware, authorize, emailConfirmationMiddleware } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { validateQueryMiddleware } from '@/common/http/middlewares/validate-query-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { Router } from 'express';
import { permissionsController } from './permissions.composition';
import { permissionsCreateSchema, permissionsListQuerySchema, permissionsUpdateSchema } from './schemas/permissions.schemas';

export const permissionsRoutes = Router();

permissionsRoutes.get(
    '/',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['permissions:show']),
    validateQueryMiddleware(permissionsListQuerySchema),
    permissionsController.list,
);
permissionsRoutes.get(
    '/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['permissions:show']),
    validateParamsMiddleware(idParamSchema),
    permissionsController.show,
);
permissionsRoutes.post(
    '/',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['*']),
    validateDataMiddleware(permissionsCreateSchema),
    permissionsController.create,
);
permissionsRoutes.patch(
    '/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['*']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(permissionsUpdateSchema),
    permissionsController.update,
);
permissionsRoutes.delete('/:id', authMiddleware, emailConfirmationMiddleware, authorize(['*']), validateParamsMiddleware(idParamSchema), permissionsController.delete);

```

# File: src\modules\permissions\permissions.service.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { IUserPermissionsProvider } from '@/modules/user-access/providers/user-access.provider';
import { IPermissionsRepository } from './repositories/permissions.repository';
import { CreatePermissionDTO, PaginatedPermissionsResponse, Permission, PermissionsFilters, UpdatePermissionDTO } from './types/permissions.types';

export class PermissionsService {
    constructor(
        private readonly permissionsRepository: IPermissionsRepository,
        private readonly userPermissionsProvider: IUserPermissionsProvider,
    ) {}

    async list(page: number, limit: number, filters?: PermissionsFilters): Promise<PaginatedPermissionsResponse> {
        const { permissions, total } = await this.permissionsRepository.findMany(page, limit, filters);

        // Calcula o total de páginas (arredondando para cima). Se total for 0, garante pelo menos 1.
        const totalPages = Math.ceil(total / limit) || 1;

        return {
            permissions,
            meta: {
                page,
                limit,
                total,
                totalPages,
            },
        };
    }

    async show(id: string): Promise<Permission> {
        const permission = await this.permissionsRepository.findById(id);
        if (!permission) {
            throw new AppError('Permissão não encontrada em nossa base de dados.', 404);
        }

        return permission;
    }

    private async assertActorIsSuperAdmin(actorId?: string): Promise<void> {
        if (!actorId) {
            return;
        }

        const actorPermissions = await this.userPermissionsProvider.getPermissions(actorId);
        if (!actorPermissions.includes('*')) {
            throw new AppError('Acesso negado. Apenas Super Admins podem gerenciar o catálogo de permissões.', 403);
        }
    }

    async create(data: CreatePermissionDTO, actorId?: string): Promise<Permission> {
        await this.assertActorIsSuperAdmin(actorId);

        const existing = await this.permissionsRepository.findByCode(data.code);
        if (existing) {
            throw new AppError('Já existe uma permissão vinculada a esse code.', 409);
        }

        const createdPermission = await this.permissionsRepository.create(data);
        if (!createdPermission) {
            throw new AppError('Ocorreu algum problema durante a criação da permissão.', 500);
        }

        return createdPermission;
    }

    async update(id: string, data: UpdatePermissionDTO, actorId?: string): Promise<Permission> {
        await this.assertActorIsSuperAdmin(actorId);

        if (Object.keys(data).length === 0) {
            throw new AppError('Nenhum campo foi enviado para atualização.', 400);
        }

        const permission = await this.permissionsRepository.findById(id);
        if (!permission) {
            throw new AppError('Permissão não encontrada em nossa base de dados.', 404);
        }

        // 🛡️ Otimização: Verifica se os dados enviados são exatamente iguais aos que já estão no banco
        const hasChanges = Object.entries(data).some(([key, value]) => {
            return permission[key as keyof Permission] !== value;
        });

        // Se nada mudou de fato, retornamos o registro atual direto, sem tocar no banco!
        if (!hasChanges) {
            return permission;
        }

        // 🛡️ Capturado ANTES do update: alguns repositórios (inclusive fakes de teste)
        // podem mutar o objeto retornado por findById em vez de devolver uma cópia nova —
        // comparar depois do update seria comparar o objeto já mutado contra ele mesmo.
        const codeChanged = !!data.code && data.code !== permission.code;

        // Se houver alteração no 'code', valida se já existe duplicado (como você já faz)
        if (codeChanged) {
            const codeExists = await this.permissionsRepository.findByCode(data.code!);
            if (codeExists) {
                throw new AppError('Já existe outra permissão vinculada a esse code.', 409);
            }
        }

        const updatedPermission = await this.permissionsRepository.update(id, data);
        if (!updatedPermission) {
            throw new AppError('Ocorreu algum problema durante a atualização da permissão.', 500);
        }

        if (codeChanged) {
            await this.userPermissionsProvider.invalidatePermissionsByPermission(id);
        }

        return updatedPermission;
    }

    async delete(id: string, actorId?: string): Promise<void> {
        await this.assertActorIsSuperAdmin(actorId);

        const permission = await this.permissionsRepository.findById(id);
        if (!permission) {
            throw new AppError('Permissão não encontrada em nossa base de dados.', 404);
        }

        const affectedUserIds = await this.userPermissionsProvider.getAffectedUserIdsByPermission(id);
        await this.permissionsRepository.delete(id);
        await this.userPermissionsProvider.invalidatePermissionsForUsers(affectedUserIds);
    }
}

```

# File: src\modules\permissions\repositories\permissions.repository.ts

```typescript
import { DatabaseType } from '@/database';
import { permissions } from '@/database/schema';
import { and, count, desc, eq, gte, ilike, lte } from 'drizzle-orm';
import { CreatePermissionDTO, Permission, PermissionsFilters, PermissionsFindMany, UpdatePermissionDTO } from '../types/permissions.types';

export interface IPermissionsRepository {
    findMany(page: number, limit: number, filters?: PermissionsFilters): Promise<PermissionsFindMany>;
    findById(id: string): Promise<Permission | null>;
    findByCode(code: string): Promise<Permission | null>;
    create(data: CreatePermissionDTO): Promise<Permission>;
    update(id: string, data: UpdatePermissionDTO): Promise<Permission | null>;
    delete(id: string): Promise<void>;
}

export class DrizzlePermissionsRepository implements IPermissionsRepository {
    constructor(private readonly db: DatabaseType) {}

    async findMany(page: number, limit: number, filters?: PermissionsFilters): Promise<PermissionsFindMany> {
        const offset = (page - 1) * limit;

        // CONSTRÓI AS CONDIÇÕES DINAMICAMENTE
        const conditions = [];

        if (filters?.code) {
            // ilike faz a busca ignorando maiúsculas/minúsculas (ex: %Vendas%)
            conditions.push(ilike(permissions.code, `%${filters.code}%`));
        }
        if (filters?.startDate) {
            conditions.push(gte(permissions.createdAt, filters.startDate));
        }
        if (filters?.endDate) {
            // Se quiser que pegue até o final do dia: lte(departments.createdAt, dataNoFinalDoDia)
            conditions.push(lte(permissions.createdAt, filters.endDate));
        }

        // Se houver condições, junta com AND. Se não, fica undefined (sem WHERE).
        const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

        // 🛡️ Otimização: Executa o count e a busca de itens em paralelo no banco
        const [countResult, items] = await Promise.all([
            this.db.select({ count: count() }).from(permissions).where(whereClause),
            this.db.select().from(permissions).where(whereClause).orderBy(desc(permissions.createdAt)).limit(limit).offset(offset),
        ]);

        const total = Number(countResult[0]?.count ?? 0);

        return {
            permissions: items,
            total,
        };
    }

    async findById(id: string): Promise<Permission | null> {
        const [result] = await this.db.select().from(permissions).where(eq(permissions.id, id));
        return result || null;
    }

    async findByCode(code: string): Promise<Permission | null> {
        const [result] = await this.db.select().from(permissions).where(eq(permissions.code, code));
        return result || null;
    }

    async create(data: CreatePermissionDTO): Promise<Permission> {
        const [result] = await this.db.insert(permissions).values(data).returning();
        return result;
    }

    async update(id: string, data: UpdatePermissionDTO): Promise<Permission | null> {
        const [result] = await this.db
            .update(permissions)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(permissions.id, id))
            .returning();
        return result || null;
    }

    async delete(id: string): Promise<void> {
        await this.db.delete(permissions).where(eq(permissions.id, id));
    }
}

```

# File: src\modules\permissions\schemas\permissions.schemas.ts

```typescript
import { createPaginationSchema } from '@/common/schemas/common.schemas';
import z from 'zod';

export const permissionsCreateSchema = z.object({
    code: z
        .string({ message: 'O código é obrigatório' })
        .trim()
        .toLowerCase() // Garante que tudo fique em minúsculas (ex: USERS:CREATE vira users:create)
        .regex(/^[a-z0-9-]+:[a-z0-9-]+$/, 'Formato inválido. O código deve seguir o padrão recurso:ação (ex: users:create)')
        .nonoptional(),
    description: z.string({ error: 'O campo description é obrigatório.' }).min(5, 'O campo description deve ao menos ter 5 caracteres').nonoptional(),
});

export const permissionsUpdateSchema = z.object({
    code: z
        .string({ message: 'O código é obrigatório' })
        .trim()
        .toLowerCase() // Garante que tudo fique em minúsculas (ex: USERS:CREATE vira users:create)
        .regex(/^[a-z0-9-]+:[a-z0-9-]+$/, 'Formato inválido. O código deve seguir o padrão recurso:ação (ex: users:create)')
        .optional(),
    description: z.string({ error: 'O campo description é obrigatório.' }).min(5, 'O campo description deve ao menos ter 5 caracteres').optional(),
});

export const permissionsListQuerySchema = createPaginationSchema().extend({
    code: z.string().trim().optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
});
export type PermissionsListQuery = z.infer<typeof permissionsListQuerySchema>;

```

# File: src\modules\permissions\types\permissions.types.ts

```typescript
import { permissions } from '@/database/schema';

// ==========================================
// PERMISSIONS
// ==========================================
export type Permission = typeof permissions.$inferSelect;
export type CreatePermissionDTO = typeof permissions.$inferInsert;
export type UpdatePermissionDTO = Partial<Pick<Permission, 'code' | 'description'>>;

export type PermissionsFindMany = { permissions: Permission[]; total: number };
export type PaginatedPermissionsResponse = {
    permissions: Permission[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

export interface PermissionsFilters {
    code?: string;
    startDate?: Date;
    endDate?: Date;
}

```

# File: src\modules\user-access\providers\user-access.provider.ts

```typescript
import { IUserDepartmentsRepository } from '@/modules/departments/repositories/user-departments.repository';
import { IUserPermissionsRepository } from '@/modules/user-access/repositories/user-permissions.repository';

export interface IUserPermissionsProvider {
    getPermissions(userId: string): Promise<string[]>;
    invalidatePermissions(userId: string): Promise<void>;
    invalidatePermissionsForUsers(userIds: string[]): Promise<void>; // NOVO
    getAffectedUserIdsByDepartment(departmentId: string): Promise<string[]>; // NOVO
    getAffectedUserIdsByPermission(permissionId: string): Promise<string[]>; // NOVO
    invalidatePermissionsByDepartment(departmentId: string): Promise<void>; // mantido — usado no update()
    invalidatePermissionsByPermission(permissionId: string): Promise<void>; // mantido — usado no update
}

export interface IRedisCache {
    get(key: string): Promise<string | null>;
    set(key: string, value: string, mode: 'EX', seconds: number): Promise<'OK' | null>;
    del(key: string): Promise<number>;
}

export class UserPermissionsProvider implements IUserPermissionsProvider {
    private readonly CACHE_TTL_SECONDS = 300;
    private readonly BATCH_SIZE = 500;
    constructor(
        private readonly userPermissionsRepository: IUserPermissionsRepository,
        private readonly userDepartmentsRepository: IUserDepartmentsRepository,
        private readonly cache: IRedisCache,
    ) {}

    async getPermissions(userId: string): Promise<string[]> {
        const cacheKey = `user-permissions:${userId}`;

        // TENTA BUSCAR NO REDIS PRIMEIRO
        try {
            const cached = await this.cache.get(cacheKey);
            if (cached !== null) {
                return JSON.parse(cached) as string[];
            }
        } catch {
            // FAIL-OPEN: Redis fora do ar.
            // Ignoramos a exceção silenciosamente e deixamos o fluxo seguir para o banco.
        }

        // CACHE MISS (Ou Redis indisponível): Busca no Banco de Dados
        const permissions = await this.userPermissionsRepository.getPermissionsCode(userId);

        try {
            await this.cache.set(cacheKey, JSON.stringify(permissions), 'EX', this.CACHE_TTL_SECONDS);
        } catch {
            // FAIL-OPEN: Se o Redis não conseguir gravar, a requisição atual do usuário
            // não deve ser interrompida com um Erro 500. Segue o jogo!
        }

        return permissions;
    }

    async invalidatePermissions(userId: string): Promise<void> {
        const cacheKey = `user-permissions:${userId}`;

        try {
            await this.cache.del(cacheKey);
        } catch {
            // FAIL-OPEN: Se falhar ao apagar, o cache expirará naturalmente pelo TTL.
            // Isso evita que uma falha de infraestrutura quebre a lógica de revogação.
        }
    }

    async getAffectedUserIdsByDepartment(departmentId: string): Promise<string[]> {
        return this.userDepartmentsRepository.getDepartmentUsers(departmentId);
    }

    async getAffectedUserIdsByPermission(permissionId: string): Promise<string[]> {
        return this.userPermissionsRepository.getUserIdsByPermissionId(permissionId);
    }

    async invalidatePermissionsForUsers(userIds: string[]): Promise<void> {
        for (let i = 0; i < userIds.length; i += this.BATCH_SIZE) {
            const batch = userIds.slice(i, i + this.BATCH_SIZE);
            await Promise.all(batch.map((userId) => this.invalidatePermissions(userId)));
        }
    }

    async invalidatePermissionsByDepartment(departmentId: string): Promise<void> {
        const userIds = await this.getAffectedUserIdsByDepartment(departmentId);
        await this.invalidatePermissionsForUsers(userIds);
    }

    async invalidatePermissionsByPermission(permissionId: string): Promise<void> {
        const userIds = await this.getAffectedUserIdsByPermission(permissionId);
        await this.invalidatePermissionsForUsers(userIds);
    }
}

```

# File: src\modules\user-access\repositories\user-denied-permissions.repository.ts

```typescript
import { DatabaseType, TransactionClient } from '@/database';
import { permissions, userDeniedPermissions } from '@/database/schema';
import { Permission } from '@/modules/permissions/types/permissions.types';
import { and, eq, getTableColumns, inArray } from 'drizzle-orm';

export interface IUserDeniedPermissionsRepository {
    checkPermissionsExist(ids: string[]): Promise<boolean>;
    getRawDeniedPermissions(userId: string, tx?: TransactionClient): Promise<Permission[]>;
    setDeniedPermissions(userId: string, permissions: string[], grantedById?: string): Promise<void>;
    addDeniedPermission(userId: string, permissionId: string, deniedById?: string): Promise<void>;
    removeBlockedPermission(userId: string, permissionId: string): Promise<void>;
    removeAllBlockedPermissions(userId: string): Promise<void>;
}

export class DrizzleUserDeniedPermissionsRepository implements IUserDeniedPermissionsRepository {
    constructor(private readonly db: DatabaseType) {}

    async checkPermissionsExist(ids: string[]): Promise<boolean> {
        if (!ids || ids.length === 0) {
            return true;
        }

        const uniqueIds = [...new Set(ids)];
        const found = await this.db.select({ id: permissions.id }).from(permissions).where(inArray(permissions.id, uniqueIds));

        return found.length === uniqueIds.length;
    }

    async getRawDeniedPermissions(userId: string): Promise<Permission[]> {
        const permissionColumns = getTableColumns(permissions);
        return await this.db
            .select(permissionColumns)
            .from(userDeniedPermissions)
            .innerJoin(permissions, eq(userDeniedPermissions.permissionId, permissions.id))
            .where(eq(userDeniedPermissions.userId, userId));
    }

    async setDeniedPermissions(userId: string, permissionsIds: string[], deniedById?: string): Promise<void> {
        return await this.db.transaction(async (tx) => {
            // 1. Remove as permissões anteriores do usuário
            await tx.delete(userDeniedPermissions).where(eq(userDeniedPermissions.userId, userId));

            // 2. Insere as novas permissões se houverem
            const uniqueIds = [...new Set(permissionsIds)];
            if (uniqueIds.length > 0) {
                const relationsToInsert = uniqueIds.map((permissionId) => ({
                    permissionId,
                    userId,
                    deniedById: deniedById ?? null,
                }));

                await tx.insert(userDeniedPermissions).values(relationsToInsert);
            }
        });
    }

    async addDeniedPermission(userId: string, permissionId: string, deniedById?: string): Promise<void> {
        await this.db
            .insert(userDeniedPermissions)
            .values({ userId, permissionId, deniedById: deniedById ?? null })
            .onConflictDoNothing();
    }

    async removeBlockedPermission(userId: string, permissionId: string): Promise<void> {
        const conditions = [eq(userDeniedPermissions.userId, userId), eq(userDeniedPermissions.permissionId, permissionId)];
        await this.db.delete(userDeniedPermissions).where(and(...conditions));
    }

    async removeAllBlockedPermissions(userId: string): Promise<void> {
        await this.db.delete(userDeniedPermissions).where(eq(userDeniedPermissions.userId, userId));
    }
}

```

# File: src\modules\user-access\repositories\user-permissions.repository.ts

```typescript
import { DatabaseType, TransactionClient } from '@/database';
import { departmentPermissions, permissions, userDeniedPermissions, userDepartments, userPermissions, users } from '@/database/schema';
import { Permission } from '@/modules/permissions/types/permissions.types';
import { UserWith } from '@/modules/users/types/users.types';
import { and, eq, getTableColumns, inArray } from 'drizzle-orm';
import { union } from 'drizzle-orm/pg-core';

export interface IUserPermissionsRepository {
    checkPermissionsExist(ids: string[]): Promise<boolean>;
    getPermissionCodesByIds(ids: string[]): Promise<string[]>;
    getPermissionsByUserId(userId: string, tx?: TransactionClient): Promise<Permission[]>;
    getDirectPermissionsByUserId(userId: string): Promise<Permission[]>;
    getDepartmentPermissionsByUserId(userId: string): Promise<Permission[]>;
    getPermissionsCode(userId: string): Promise<string[]>;
    getUserIdsByPermissionId(permissionId: string): Promise<string[]>;
    setPermissions(userId: string, permissions: string[], grantedById?: string): Promise<UserWith<'permissions'>>;
    addPermission(userId: string, permissionId: string, grantedById?: string): Promise<void>;
    removePermission(userId: string, permissionId: string): Promise<void>;
    removeAllPermissions(userId: string): Promise<void>;
}

export class DrizzleUserPermissionsRepository implements IUserPermissionsRepository {
    constructor(private readonly db: DatabaseType) {}

    async checkPermissionsExist(ids: string[]): Promise<boolean> {
        if (!ids || ids.length === 0) {
            return true;
        }

        const uniqueIds = [...new Set(ids)];
        const found = await this.db.select({ id: permissions.id }).from(permissions).where(inArray(permissions.id, uniqueIds));

        return found.length === uniqueIds.length;
    }

    async getPermissionCodesByIds(ids: string[]): Promise<string[]> {
        if (!ids || ids.length === 0) {
            return [];
        }

        const uniqueIds = [...new Set(ids)];
        const found = await this.db.select({ code: permissions.code }).from(permissions).where(inArray(permissions.id, uniqueIds));
        return found.map((p) => p.code);
    }

    async getDirectPermissionsByUserId(userId: string): Promise<Permission[]> {
        const permissionsColumns = getTableColumns(permissions);
        return this.db
            .select(permissionsColumns)
            .from(userPermissions)
            .innerJoin(permissions, eq(userPermissions.permissionId, permissions.id))
            .where(eq(userPermissions.userId, userId));
    }

    async getDepartmentPermissionsByUserId(userId: string): Promise<Permission[]> {
        const permissionsColumns = getTableColumns(permissions);
        return this.db
            .selectDistinct(permissionsColumns)
            .from(userDepartments)
            .innerJoin(departmentPermissions, eq(userDepartments.departmentId, departmentPermissions.departmentId))
            .innerJoin(permissions, eq(departmentPermissions.permissionId, permissions.id))
            .where(eq(userDepartments.userId, userId));
    }

    async getPermissionsByUserId(userId: string, tx?: TransactionClient): Promise<Permission[]> {
        const executor = tx || this.db;

        const [user] = await executor.select({ isSuperUser: users.isSuperUser }).from(users).where(eq(users.id, userId));

        if (user?.isSuperUser) {
            return await executor.select().from(permissions);
        }

        const permissionsColumns = getTableColumns(permissions);
        const manualPerms = executor
            .select(permissionsColumns)
            .from(userPermissions)
            .innerJoin(permissions, eq(userPermissions.permissionId, permissions.id))
            .where(eq(userPermissions.userId, userId));
        const depPerms = executor
            .select(permissionsColumns)
            .from(userDepartments)
            .innerJoin(departmentPermissions, eq(userDepartments.departmentId, departmentPermissions.departmentId))
            .innerJoin(permissions, eq(departmentPermissions.permissionId, permissions.id))
            .where(eq(userDepartments.userId, userId));

        const allowedPermissions = await union(manualPerms, depPerms);

        const deniedResults = await executor.select({ id: userDeniedPermissions.permissionId }).from(userDeniedPermissions).where(eq(userDeniedPermissions.userId, userId));
        const deniedSet = new Set(deniedResults.map((row) => row.id));

        const finalPermissions = allowedPermissions.filter((perm) => !deniedSet.has(perm.id));

        return finalPermissions;
    }

    async getPermissionsCode(userId: string): Promise<string[]> {
        // 1. Verifica se o usuário é Super Admin antes de cruzar tabelas
        const [user] = await this.db.select({ isSuperUser: users.isSuperUser }).from(users).where(eq(users.id, userId));
        if (user?.isSuperUser) {
            return ['*'];
        }

        // 2. Códigos concedidos manualmente
        const manualCodes = this.db
            .select({ code: permissions.code })
            .from(userPermissions)
            .innerJoin(permissions, eq(userPermissions.permissionId, permissions.id))
            .where(eq(userPermissions.userId, userId));

        // 3. Códigos herdados de departamentos
        const depCodes = this.db
            .select({ code: permissions.code })
            .from(userDepartments)
            .innerJoin(departmentPermissions, eq(userDepartments.departmentId, departmentPermissions.departmentId))
            .innerJoin(permissions, eq(departmentPermissions.permissionId, permissions.id))
            .where(eq(userDepartments.userId, userId));

        // 4. Executa a união (A + B) das permissões permitidas
        const allowedResults = await union(manualCodes, depCodes);
        const allowedCodes = allowedResults.map((row) => row.code);

        // 5. Busca as Negações Explícitas
        const deniedResults = await this.db
            .select({ code: permissions.code })
            .from(userDeniedPermissions)
            .innerJoin(permissions, eq(userDeniedPermissions.permissionId, permissions.id))
            .where(eq(userDeniedPermissions.userId, userId));

        // Transforma a lista de negados em um "Set" (O(1) na busca)
        const deniedSet = new Set(deniedResults.map((row) => row.code));

        // Filtra a lista final mantendo apenas o que NÃO ESTÁ no Set de bloqueados
        const finalCodes = allowedCodes.filter((code) => !deniedSet.has(code));

        return finalCodes;
    }

    async getUserIdsByPermissionId(permissionId: string): Promise<string[]> {
        // Usuários que têm a permissão concedida diretamente
        const directUserIds = this.db.select({ userId: userPermissions.userId }).from(userPermissions).where(eq(userPermissions.permissionId, permissionId));

        // Usuários que herdam a permissão via departamento
        const inheritedUserIds = this.db
            .select({ userId: userDepartments.userId })
            .from(departmentPermissions)
            .innerJoin(userDepartments, eq(departmentPermissions.departmentId, userDepartments.departmentId))
            .where(eq(departmentPermissions.permissionId, permissionId));

        // UNION já remove duplicatas (mesmo padrão usado em getPermissionsCode)
        const results = await union(directUserIds, inheritedUserIds);

        return results.map((row) => row.userId);
    }

    async setPermissions(userId: string, permissionsIds: string[], grantedById?: string): Promise<UserWith<'permissions'>> {
        return await this.db.transaction(async (tx) => {
            // 1. Remove as permissões anteriores do usuário
            await tx.delete(userPermissions).where(eq(userPermissions.userId, userId));

            // 2. Insere as novas permissões se houverem
            const uniqueIds = [...new Set(permissionsIds)];
            if (uniqueIds.length > 0) {
                const relationsToInsert = uniqueIds.map((permissionId) => ({
                    permissionId,
                    userId,
                    grantedById: grantedById ?? null,
                }));

                await tx.insert(userPermissions).values(relationsToInsert);
            }

            // 3. Busca as informações do usuário
            const [user] = await tx.select().from(users).where(eq(users.id, userId));

            // 4. Busca as permissões usando o 'tx' para enxergar o que acabou de ser inserido
            const userPerms = await this.getPermissionsByUserId(userId, tx);

            return { ...user, permissions: userPerms };
        });
    }

    async addPermission(userId: string, permissionId: string, grantedById?: string): Promise<void> {
        await this.db
            .insert(userPermissions)
            .values({ userId, permissionId, grantedById: grantedById ?? null })
            .onConflictDoNothing();
    }

    async removePermission(userId: string, permissionId: string): Promise<void> {
        const conditions = [eq(userPermissions.userId, userId), eq(userPermissions.permissionId, permissionId)];
        await this.db.delete(userPermissions).where(and(...conditions));
    }

    async removeAllPermissions(userId: string): Promise<void> {
        await this.db.delete(userPermissions).where(eq(userPermissions.userId, userId));
    }
}

```

# File: src\modules\user-access\schemas\user-access.schemas.ts

```typescript
import z from 'zod';

export const setUserPermissionsDTOSchema = z.object({
    permissions: z.array(z.uuid('Cada ID de permissão deve ser um UUID válido.')).max(100, 'Máximo de 100 permissões permitidas.'),
});

export const setUserDeniedPermissionsDTOSchema = z.object({
    permissions: z.array(z.uuid('Cada ID de permissão deve ser um UUID válido.')).max(100, 'Máximo de 100 permissões permitidas.'),
});

export const setUserDepartmentsDTOSchema = z.object({
    departments: z.array(z.uuid('Cada ID de departamento deve ser um UUID válido.')).max(100, 'Máximo de 100 departamentos permitidos.'),
});

export const userPermissionParamsSchema = z.object({
    id: z.uuid('O ID do usuário não é um UUID válido.'),
    permissionId: z.uuid('O ID da permissão não é um UUID válido.'),
});

export const userDepartmentParamsSchema = z.object({
    id: z.uuid('O ID do usuário não é um UUID válido.'),
    departmentId: z.uuid('O ID do departamento não é um UUID válido.'),
});

```

# File: src\modules\user-access\types\user-access.types.ts

```typescript
import { Department } from '@/modules/departments/types/departments.types';
import { Permission } from '@/modules/permissions/types/permissions.types';
import { SafeUser } from '@/modules/users/types/users.types';

export interface UserAccessOverview {
    user: SafeUser;
    isSuperUser: boolean;
    departments: Department[];
    directPermissions: Permission[];
    departmentPermissions: Permission[];
    deniedPermissions: Permission[];
    effectivePermissions: Permission[];
}

```

# File: src\modules\user-access\user-access.composition.ts

```typescript
import { userPermissionsProvider } from '@/common/composition-root';
import { userDeniedPermissionsRepository, userDepartmentsRepository, userPermissionsRepository, userRepository } from '@/database/repositories';
import { UserAccessController } from './user-access.controller';
import { UserAccessService } from './user-access.service';

const userAccessService = new UserAccessService(
    userRepository,
    userPermissionsRepository,
    userDeniedPermissionsRepository,
    userPermissionsProvider,
    userDepartmentsRepository,
);

export const userAccessController = new UserAccessController(userAccessService);

```

# File: src\modules\user-access\user-access.controller.ts

```typescript
import { NextFunction, Request, Response } from 'express';
import { UserAccessService } from './user-access.service';

export class UserAccessController {
    constructor(private readonly userAccessService: UserAccessService) {}

    show = async (req: Request, res: Response, _next: NextFunction): Promise<Response> => {
        const { id } = req.params as { id: string };
        const access = await this.userAccessService.getUserAccess(id);

        return res.status(200).json(access);
    };

    create = async (req: Request, res: Response, _next: NextFunction): Promise<Response> => {
        const { id } = req.params as { id: string };
        const grantedById = req.user.id;
        const { permissions } = req.body;

        const user = await this.userAccessService.setUserPermissions(id, permissions, grantedById);

        return res.status(201).json({ user });
    };

    addPermission = async (req: Request, res: Response, _next: NextFunction): Promise<Response> => {
        const { id, permissionId } = req.params as { id: string; permissionId: string };
        const grantedById = req.user.id;

        const user = await this.userAccessService.addUserPermission(id, permissionId, grantedById);

        return res.status(201).json({ user });
    };

    removePermission = async (req: Request, res: Response, _next: NextFunction): Promise<Response> => {
        const { id, permissionId } = req.params as { id: string; permissionId: string };
        const actorId = req.user.id;

        const user = await this.userAccessService.removeUserPermission(id, permissionId, actorId);

        return res.status(200).json({ user });
    };

    deny = async (req: Request, res: Response, _next: NextFunction): Promise<Response> => {
        const { id } = req.params as { id: string };
        const deniedById = req.user.id;
        const { permissions } = req.body;

        const user = await this.userAccessService.setUserDeniedPermissions(id, permissions, deniedById);

        return res.status(201).json({ user });
    };

    addDeniedPermission = async (req: Request, res: Response, _next: NextFunction): Promise<Response> => {
        const { id, permissionId } = req.params as { id: string; permissionId: string };
        const deniedById = req.user.id;

        const user = await this.userAccessService.addUserDeniedPermission(id, permissionId, deniedById);

        return res.status(201).json({ user });
    };

    removeDeniedPermission = async (req: Request, res: Response, _next: NextFunction): Promise<Response> => {
        const { id, permissionId } = req.params as { id: string; permissionId: string };
        const actorId = req.user.id;

        const user = await this.userAccessService.removeUserDeniedPermission(id, permissionId, actorId);

        return res.status(200).json({ user });
    };

    setDepartments = async (req: Request, res: Response, _next: NextFunction): Promise<Response> => {
        const { id } = req.params as { id: string };
        const grantedById = req.user.id;
        const { departments } = req.body;

        const user = await this.userAccessService.setUserDepartments(id, departments, grantedById);

        return res.status(200).json({ user });
    };

    addDepartment = async (req: Request, res: Response, _next: NextFunction): Promise<Response> => {
        const { id, departmentId } = req.params as { id: string; departmentId: string };
        const grantedById = req.user.id;

        const user = await this.userAccessService.addUserDepartment(id, departmentId, grantedById);

        return res.status(201).json({ user });
    };

    removeDepartment = async (req: Request, res: Response, _next: NextFunction): Promise<Response> => {
        const { id, departmentId } = req.params as { id: string; departmentId: string };
        const actorId = req.user.id;

        const user = await this.userAccessService.removeUserDepartment(id, departmentId, actorId);

        return res.status(200).json({ user });
    };
}

```

# File: src\modules\user-access\user-access.routes.ts

```typescript
import { authMiddleware, authorize, emailConfirmationMiddleware } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { Router } from 'express';
import {
    setUserDeniedPermissionsDTOSchema,
    setUserDepartmentsDTOSchema,
    setUserPermissionsDTOSchema,
    userDepartmentParamsSchema,
    userPermissionParamsSchema,
} from './schemas/user-access.schemas';
import { userAccessController } from './user-access.composition';

export const userAccessRoutes = Router();

userAccessRoutes.get('/:id', authMiddleware, emailConfirmationMiddleware, authorize(['userAccess:show']), validateParamsMiddleware(idParamSchema), userAccessController.show);

userAccessRoutes.post(
    '/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(setUserPermissionsDTOSchema),
    userAccessController.create,
);
userAccessRoutes.post(
    '/:id/permissions/:permissionId',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userPermissionParamsSchema),
    userAccessController.addPermission,
);
userAccessRoutes.delete(
    '/:id/permissions/:permissionId',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userPermissionParamsSchema),
    userAccessController.removePermission,
);

userAccessRoutes.post(
    '/deny/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(setUserDeniedPermissionsDTOSchema),
    userAccessController.deny,
);
userAccessRoutes.post(
    '/deny/:id/:permissionId',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userPermissionParamsSchema),
    userAccessController.addDeniedPermission,
);
userAccessRoutes.delete(
    '/deny/:id/:permissionId',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userPermissionParamsSchema),
    userAccessController.removeDeniedPermission,
);

userAccessRoutes.put(
    '/:id/departments',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(setUserDepartmentsDTOSchema),
    userAccessController.setDepartments,
);
userAccessRoutes.post(
    '/:id/departments/:departmentId',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userDepartmentParamsSchema),
    userAccessController.addDepartment,
);
userAccessRoutes.delete(
    '/:id/departments/:departmentId',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userDepartmentParamsSchema),
    userAccessController.removeDepartment,
);

```

# File: src\modules\user-access\user-access.service.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { IUserDepartmentsRepository } from '@/modules/departments/repositories/user-departments.repository';
import { IUserPermissionsProvider } from '@/modules/user-access/providers/user-access.provider';
import { IUsersRepository } from '../users/repositories/users.repository';
import { SafeUserWith, toSafeUser, User } from '../users/types/users.types';
import { IUserDeniedPermissionsRepository } from './repositories/user-denied-permissions.repository';
import { IUserPermissionsRepository } from './repositories/user-permissions.repository';
import { UserAccessOverview } from './types/user-access.types';

export class UserAccessService {
    constructor(
        private readonly usersRepository: IUsersRepository,
        private readonly userPermissionsRepository: IUserPermissionsRepository,
        private readonly userDeniedPermissionsRepository: IUserDeniedPermissionsRepository,
        private readonly userPermissionsProvider: IUserPermissionsProvider,
        private readonly userDepartmentsRepository?: IUserDepartmentsRepository,
    ) {}

    private async assertCanManageTarget(targetUser: User, actorId?: string): Promise<void> {
        if (!actorId) {
            return;
        }

        const isActorSuperAdmin = await this.usersRepository.isUserSuperAdmin(actorId);

        if (actorId === targetUser.id && !isActorSuperAdmin) {
            throw new AppError('Você não pode alterar suas próprias permissões ou departamentos.', 403);
        }

        if (targetUser.isSuperUser && !isActorSuperAdmin) {
            throw new AppError('Acesso negado. Apenas Super Admins podem gerenciar acessos de um Super Admin.', 403);
        }
    }

    private async assertActorHasPermissions(permissionIds: string[], actorId?: string): Promise<void> {
        if (!actorId || permissionIds.length === 0) {
            return;
        }

        const actorPermissions = await this.userPermissionsProvider.getPermissions(actorId);
        if (actorPermissions.includes('*')) {
            return;
        }

        const requestedCodes = await this.userPermissionsRepository.getPermissionCodesByIds(permissionIds);
        const hasAllPermissions = requestedCodes.every((code) => actorPermissions.includes(code));
        if (!hasAllPermissions) {
            throw new AppError('Você não pode conceder ou gerenciar permissões que você não possui.', 403);
        }
    }

    private async assertActorHasDepartmentPermissions(departmentIds: string[], actorId?: string): Promise<void> {
        if (!actorId || departmentIds.length === 0) {
            return;
        }

        const actorPermissions = await this.userPermissionsProvider.getPermissions(actorId);
        if (actorPermissions.includes('*')) {
            return;
        }

        const deptPermissionCodes = await this.usersRepository.getDepartmentsPermissionCodes(departmentIds);
        const hasAllPermissions = deptPermissionCodes.every((code) => actorPermissions.includes(code));
        if (!hasAllPermissions) {
            throw new AppError('Você não pode vincular departamentos que concedam permissões que você não possui.', 403);
        }
    }

    async getUserAccess(id: string): Promise<UserAccessOverview> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        const [departments, directPermissions, departmentPermissions, deniedPermissions, effectivePermissions] = await Promise.all([
            this.userDepartmentsRepository ? this.userDepartmentsRepository.getDepartmentsByUserId(id) : Promise.resolve([]),
            this.userPermissionsRepository.getDirectPermissionsByUserId(id),
            this.userPermissionsRepository.getDepartmentPermissionsByUserId(id),
            this.userDeniedPermissionsRepository.getRawDeniedPermissions(id),
            this.userPermissionsRepository.getPermissionsByUserId(id),
        ]);

        return {
            user: toSafeUser(user),
            isSuperUser: user.isSuperUser,
            departments,
            directPermissions,
            departmentPermissions,
            deniedPermissions,
            effectivePermissions,
        };
    }

    async setUserPermissions(id: string, permissions: string[], grantedById?: string): Promise<SafeUserWith<'permissions'>> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, grantedById);

        // 🛡️ Se o array não for vazio, valida se os IDs existem. Se for vazio, passa direto (revogação total).
        if (permissions.length > 0) {
            const permissionsExist = await this.userPermissionsRepository.checkPermissionsExist(permissions);
            if (!permissionsExist) {
                throw new AppError('Um ou mais IDs de permissão informados são inválidos ou não existem.', 400);
            }

            await this.assertActorHasPermissions(permissions, grantedById);
        }

        // Insere as permissões do usuário e invalida as permissões anteriores
        const userWithPermissions = await this.userPermissionsRepository.setPermissions(id, permissions, grantedById);
        await this.userPermissionsProvider.invalidatePermissions(id);

        return toSafeUser(userWithPermissions);
    }

    async addUserPermission(id: string, permissionId: string, grantedById?: string): Promise<SafeUserWith<'permissions'>> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, grantedById);

        const exists = await this.userPermissionsRepository.checkPermissionsExist([permissionId]);
        if (!exists) {
            throw new AppError('Permissão informada é inválida ou não existe.', 400);
        }

        await this.assertActorHasPermissions([permissionId], grantedById);

        await this.userPermissionsRepository.addPermission(id, permissionId, grantedById);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const userPermissions = await this.userPermissionsRepository.getPermissionsByUserId(id);
        return { ...toSafeUser(user), permissions: userPermissions };
    }

    async removeUserPermission(id: string, permissionId: string, actorId?: string): Promise<SafeUserWith<'permissions'>> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, actorId);

        await this.userPermissionsRepository.removePermission(id, permissionId);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const userPermissions = await this.userPermissionsRepository.getPermissionsByUserId(id);
        return { ...toSafeUser(user), permissions: userPermissions };
    }

    async setUserDeniedPermissions(id: string, permissions: string[], deniedById?: string): Promise<SafeUserWith<'permissions'>> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, deniedById);

        // 🛡️ Se o array não for vazio, valida se os IDs existem. Se for vazio, passa direto (revogação total).
        if (permissions.length > 0) {
            const permissionsExist = await this.userDeniedPermissionsRepository.checkPermissionsExist(permissions);
            if (!permissionsExist) {
                throw new AppError('Um ou mais IDs de permissão informados são inválidos ou não existem.', 400);
            }

            await this.assertActorHasPermissions(permissions, deniedById);
        }

        // Insere as permissões negadas do usuário, invalida o cache e retorna a nova lista de permissões efetivas
        await this.userDeniedPermissionsRepository.setDeniedPermissions(id, permissions, deniedById);
        await this.userPermissionsProvider.invalidatePermissions(id);
        const userPermissions = await this.userPermissionsRepository.getPermissionsByUserId(id);

        return { ...toSafeUser(user), permissions: userPermissions };
    }

    async addUserDeniedPermission(id: string, permissionId: string, deniedById?: string): Promise<SafeUserWith<'permissions'>> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, deniedById);

        const exists = await this.userDeniedPermissionsRepository.checkPermissionsExist([permissionId]);
        if (!exists) {
            throw new AppError('Permissão informada é inválida ou não existe.', 400);
        }

        await this.assertActorHasPermissions([permissionId], deniedById);

        await this.userDeniedPermissionsRepository.addDeniedPermission(id, permissionId, deniedById);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const userPermissions = await this.userPermissionsRepository.getPermissionsByUserId(id);
        return { ...toSafeUser(user), permissions: userPermissions };
    }

    async removeUserDeniedPermission(id: string, permissionId: string, actorId?: string): Promise<SafeUserWith<'permissions'>> {
        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, actorId);

        await this.userDeniedPermissionsRepository.removeBlockedPermission(id, permissionId);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const userPermissions = await this.userPermissionsRepository.getPermissionsByUserId(id);
        return { ...toSafeUser(user), permissions: userPermissions };
    }

    async setUserDepartments(id: string, departmentIds: string[], grantedById?: string): Promise<SafeUserWith<'departments' | 'permissions'>> {
        if (!this.userDepartmentsRepository) {
            throw new AppError('Repositório de departamentos de usuário não configurado.', 500);
        }

        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, grantedById);

        if (departmentIds.length > 0) {
            const departmentsExist = await this.usersRepository.checkDepartmentsExist(departmentIds);
            if (!departmentsExist) {
                throw new AppError('Um ou mais IDs de departamentos informados são inválidos ou não existem.', 400);
            }

            await this.assertActorHasDepartmentPermissions(departmentIds, grantedById);
        }

        await this.userDepartmentsRepository.setDepartments(id, departmentIds, grantedById);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const [departments, permissions] = await Promise.all([
            this.userDepartmentsRepository.getDepartmentsByUserId(id),
            this.userPermissionsRepository.getPermissionsByUserId(id),
        ]);

        return { ...toSafeUser(user), departments, permissions };
    }

    async addUserDepartment(id: string, departmentId: string, grantedById?: string): Promise<SafeUserWith<'departments' | 'permissions'>> {
        if (!this.userDepartmentsRepository) {
            throw new AppError('Repositório de departamentos de usuário não configurado.', 500);
        }

        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, grantedById);

        const exists = await this.usersRepository.checkDepartmentsExist([departmentId]);
        if (!exists) {
            throw new AppError('Departamento informado é inválido ou não existe.', 400);
        }

        await this.assertActorHasDepartmentPermissions([departmentId], grantedById);

        await this.userDepartmentsRepository.setDepartment(id, departmentId, grantedById);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const [departments, permissions] = await Promise.all([
            this.userDepartmentsRepository.getDepartmentsByUserId(id),
            this.userPermissionsRepository.getPermissionsByUserId(id),
        ]);

        return { ...toSafeUser(user), departments, permissions };
    }

    async removeUserDepartment(id: string, departmentId: string, actorId?: string): Promise<SafeUserWith<'departments' | 'permissions'>> {
        if (!this.userDepartmentsRepository) {
            throw new AppError('Repositório de departamentos de usuário não configurado.', 500);
        }

        const user = await this.usersRepository.findById(id);
        if (!user) {
            throw new AppError('Usuário não encontrado na base de dados', 404);
        }

        await this.assertCanManageTarget(user, actorId);

        await this.userDepartmentsRepository.removeDepartment(id, departmentId);
        await this.userPermissionsProvider.invalidatePermissions(id);

        const [departments, permissions] = await Promise.all([
            this.userDepartmentsRepository.getDepartmentsByUserId(id),
            this.userPermissionsRepository.getPermissionsByUserId(id),
        ]);

        return { ...toSafeUser(user), departments, permissions };
    }
}

```

# File: src\modules\users\repositories\users.repository.ts

```typescript
import { DatabaseType, TransactionClient } from '@/database';
import { departmentPermissions, departments, permissions, userDepartments, users } from '@/database/schema';
import { and, count, desc, eq, gte, ilike, inArray, lte, or } from 'drizzle-orm';
import { CreateUserDTO, UpdateUserDTO, User, UsersFilters, UsersFindManyResponse } from '../types/users.types';

export interface IUsersRepository {
    checkDepartmentsExist(ids: string[]): Promise<boolean>;
    getDepartmentsPermissionCodes(departmentIds: string[]): Promise<string[]>;

    findMany(page: number, limit: number, filters?: UsersFilters): Promise<UsersFindManyResponse>;
    findByEmail(email: string): Promise<User | null>;
    findById(id: string): Promise<User | null>;

    create(data: CreateUserDTO, grantedById?: string): Promise<User>;
    update(userId: string, data: UpdateUserDTO): Promise<User | null>;
    delete(userId: string): Promise<void>;

    isUserSuperAdmin(userId: string): Promise<boolean>;

    getTokensRevokedAt(userId: string): Promise<Date | null>;
    setTokensRevokedAt(userId: string, now: Date): Promise<void>;

    updatePassword(userId: string, newPassword: string, isEmailConfirmed?: boolean): Promise<User>;
    updateLastLogin(userId: string, date: Date): Promise<void>;
    confirmEmail(userId: string): Promise<void>;

    updateTwoFactor(userId: string, totpSecret: string | null, isTwoFactorEnabled: boolean, db?: TransactionClient): Promise<User>;
    transaction<T>(fn: (db: TransactionClient) => Promise<T>): Promise<T>;
}

export class DrizzleUsersRepository implements IUsersRepository {
    constructor(private readonly db: DatabaseType) {}

    async checkDepartmentsExist(ids: string[]): Promise<boolean> {
        if (!ids || ids.length === 0) {
            return true;
        }

        const uniqueIds = [...new Set(ids)];
        const found = await this.db.select({ id: departments.id }).from(departments).where(inArray(departments.id, uniqueIds));

        return found.length === uniqueIds.length;
    }

    async getDepartmentsPermissionCodes(departmentIds: string[]): Promise<string[]> {
        if (!departmentIds || departmentIds.length === 0) {
            return [];
        }

        const results = await this.db
            .selectDistinct({ code: permissions.code })
            .from(departmentPermissions)
            .innerJoin(permissions, eq(departmentPermissions.permissionId, permissions.id))
            .where(inArray(departmentPermissions.departmentId, departmentIds));

        return results.map((row) => row.code);
    }

    async findMany(page: number, limit: number, filters?: UsersFilters): Promise<UsersFindManyResponse> {
        const offset = (page - 1) * limit;
        const conditions = [];

        if (filters?.search) {
            const pattern = `%${filters.search}%`;
            conditions.push(or(ilike(users.firstName, pattern), ilike(users.lastName, pattern), ilike(users.email, pattern)));
        }
        if (typeof filters?.isEmailConfirmed === 'boolean') {
            conditions.push(eq(users.isEmailConfirmed, filters.isEmailConfirmed));
        }
        if (filters?.startDate) {
            conditions.push(gte(users.createdAt, filters.startDate));
        }
        if (filters?.endDate) {
            conditions.push(lte(users.createdAt, filters.endDate));
        }

        const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

        const [countResult, items] = await Promise.all([
            this.db.select({ count: count() }).from(users).where(whereClause),
            this.db.select().from(users).where(whereClause).orderBy(desc(users.createdAt)).limit(limit).offset(offset),
        ]);

        return {
            users: items,
            total: Number(countResult[0]?.count ?? 0),
        };
    }

    async findByEmail(email: string): Promise<User | null> {
        const [result] = await this.db.select().from(users).where(eq(users.email, email));
        return result || null;
    }

    async findById(id: string): Promise<User | null> {
        const [result] = await this.db.select().from(users).where(eq(users.id, id));
        return result || null;
    }

    async create(data: CreateUserDTO, grantedById?: string): Promise<User> {
        return await this.db.transaction(async (tx) => {
            const { departments: departmentsList, ...userData } = data;

            // Cria o usuário
            const [user] = await tx.insert(users).values(userData).returning();

            // Vincula o usuário aos departamentos
            if (departmentsList && departmentsList.length > 0) {
                const uniqueDepartments = [...new Set(departmentsList)];
                const departmentsToInsert = uniqueDepartments.map((depId) => ({
                    departmentId: depId,
                    userId: user.id,
                    grantedById: grantedById ?? null,
                }));

                await tx.insert(userDepartments).values(departmentsToInsert);
            }

            return { ...user };
        });
    }

    async update(userId: string, data: UpdateUserDTO): Promise<User | null> {
        const [result] = await this.db
            .update(users)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(users.id, userId))
            .returning();

        return result || null;
    }

    async delete(userId: string): Promise<void> {
        await this.db.delete(users).where(eq(users.id, userId));
    }

    async isUserSuperAdmin(userId: string): Promise<boolean> {
        const [result] = await this.db.select({ isSuperUser: users.isSuperUser }).from(users).where(eq(users.id, userId));
        return result?.isSuperUser || false;
    }

    async getTokensRevokedAt(userId: string): Promise<Date | null> {
        const [user] = await this.db.select({ tokensRevokedAt: users.tokensRevokedAt }).from(users).where(eq(users.id, userId));

        // Retorna a data se existir, ou null
        return user?.tokensRevokedAt || null;
    }

    async setTokensRevokedAt(userId: string, date: Date): Promise<void> {
        await this.db.update(users).set({ tokensRevokedAt: date }).where(eq(users.id, userId));
    }

    async updatePassword(userId: string, newPassword: string, isEmailConfirmed?: boolean): Promise<User> {
        const updateData: { passwordHash: string; isEmailConfirmed?: boolean } = {
            passwordHash: newPassword,
        };

        // Caso o usuário não tenha verificado o e-mail ao resetar a senha já seta como confirmado,
        // pois entende-se que para trocar a senha ele já tem acesso ao e-mail
        if (!isEmailConfirmed) {
            updateData.isEmailConfirmed = true;
        }

        const [result] = await this.db.update(users).set(updateData).where(eq(users.id, userId)).returning();

        return result;
    }

    async updateLastLogin(userId: string, date: Date): Promise<void> {
        await this.db.update(users).set({ lastLoginAt: date }).where(eq(users.id, userId));
    }

    async confirmEmail(userId: string): Promise<void> {
        await this.db.update(users).set({ isEmailConfirmed: true, updatedAt: new Date() }).where(eq(users.id, userId));
    }

    async updateTwoFactor(userId: string, totpSecret: string | null, isTwoFactorEnabled: boolean, db?: TransactionClient): Promise<User> {
        const executor = db || this.db;
        const [updated] = await executor.update(users).set({ totpSecret, isTwoFactorEnabled, updatedAt: new Date() }).where(eq(users.id, userId)).returning();

        return updated;
    }

    async transaction<T>(fn: (db: TransactionClient) => Promise<T>): Promise<T> {
        return await this.db.transaction(fn);
    }
}

```

# File: src\modules\users\schemas\users.schemas.ts

```typescript
import { createPaginationSchema } from '@/common/schemas/common.schemas';
import z from 'zod';

const capitalize = (val: string) => val.charAt(0).toUpperCase() + val.slice(1);

const validPhoneString = z
    .string()
    .min(8, 'O telefone deve ter no mínimo 8 caracteres')
    .max(30, 'O telefone deve ter no máximo 30 caracteres')
    .regex(/^[0-9+()\-\s]+$/, 'Formato de telefone inválido');

const optionalPhoneSchema = z
    .union([
        z
            .string()
            .trim()
            .transform((val) => (val === '' ? null : val))
            .pipe(validPhoneString.nullable()),
        z.null(),
    ])
    .optional();

export const registerUserSchema = z
    .object({
        firstName: z.string().trim().min(2, 'O nome deve ter no mínimo 2 caracteres').max(100, 'O nome deve ter no máximo 100 caracteres').transform(capitalize),
        lastName: z.string().trim().min(2, 'O sobrenome deve ter no mínimo 2 caracteres').max(100, 'O sobrenome deve ter no máximo 100 caracteres').transform(capitalize),
        phone: optionalPhoneSchema,

        email: z.string().trim().toLowerCase().pipe(z.email('Formato de e-mail inválido')).nonoptional(),

        password: z
            .string()
            .min(8, 'A senha deve ter no mínimo 8 caracteres')
            .max(128, 'A senha deve ter no máximo 128 caracteres')
            .regex(/[A-Z]/, 'A senha deve conter pelo menos uma letra maiúscula')
            .regex(/[!@#$%^&*(),.?":{}|<>]/, 'A senha deve conter pelo menos um caractere especial'),

        passwordConfirmation: z.string({
            error: 'O campo de confirmação de senha é obrigatório, mas não foi encontrado',
        }),

        departments: z.array(z.uuid('O ID dos departamentos não são UUIDs válidos.')).max(100, 'Máximo de 100 departamentos permitidos.').optional(),
    })
    .refine((data) => data.password === data.passwordConfirmation, {
        message: 'As senhas não coincidem',
        path: ['passwordConfirmation'],
    });

export const updateOwnProfileSchema = z.object({
    firstName: z.string().trim().min(2, 'O nome deve ter no mínimo 2 caracteres').max(100, 'O nome deve ter no máximo 100 caracteres').transform(capitalize).optional(),
    lastName: z.string().trim().min(2, 'O sobrenome deve ter no mínimo 2 caracteres').max(100, 'O sobrenome deve ter no máximo 100 caracteres').transform(capitalize).optional(),
    phone: optionalPhoneSchema,
});

export const updateUserSchema = z.object({
    firstName: z.string().trim().min(2, 'O nome deve ter no mínimo 2 caracteres').max(100, 'O nome deve ter no máximo 100 caracteres').transform(capitalize).optional(),
    lastName: z.string().trim().min(2, 'O sobrenome deve ter no mínimo 2 caracteres').max(100, 'O sobrenome deve ter no máximo 100 caracteres').transform(capitalize).optional(),
    email: z.string().trim().toLowerCase().pipe(z.email('Formato de e-mail inválido')).optional(),
    phone: optionalPhoneSchema,
});

export const usersListQuerySchema = createPaginationSchema().extend({
    search: z.string().trim().max(100).optional(),
    isEmailConfirmed: z
        .enum(['true', 'false'])
        .transform((val) => val === 'true')
        .optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
});

export const confirmEmailSchema = z.object({
    token: z.string('O campo token é obrigatório.').regex(/^[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*$/, 'Token com formato inválido'),
});

export const resendConfirmationEmailSchema = z.object({
    email: z.string().trim().toLowerCase().pipe(z.email('Formato de e-mail inválido')).nonoptional(),
});

export type RegisterUserDTO = z.infer<typeof registerUserSchema>;
export type ConfirmEmailDTO = z.infer<typeof confirmEmailSchema>;
export type UsersListQuery = z.infer<typeof usersListQuerySchema>;

```

# File: src\modules\users\types\users.types.ts

```typescript
import { users } from '../../../database/schema';
import { LoginAttempt, RefreshToken } from '../../authentication/types/authentication.types';
import { Department } from '../../departments/types/departments.types';
import { Permission } from '../../permissions/types/permissions.types';

// ==========================================
// USERS BASE
// ==========================================
export type UserRelations = {
    departments: Department[];
    permissions: Permission[];
    refreshTokens: RefreshToken[];
    loginAttempts: LoginAttempt[];
};

export type User = typeof users.$inferSelect & Partial<UserRelations>;

export type CreateUserDTO = typeof users.$inferInsert & {
    departments?: string[];
};

export interface UpdateOwnProfileDTO {
    firstName?: string;
    lastName?: string;
    phone?: string | null;
}

export interface UpdateUserDTO {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string | null;
    isEmailConfirmed?: boolean;
}

export interface UsersFilters {
    search?: string;
    isEmailConfirmed?: boolean;
    startDate?: Date;
    endDate?: Date;
}

export interface UsersFindManyResponse {
    users: User[];
    total: number;
}

export interface PaginatedUsersResponse {
    users: SafeUser[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

// ==========================================
// SANITIZAÇÃO (SAFE USER)
// ==========================================
const SENSITIVE_USER_FIELDS = ['passwordHash', 'totpSecret'] as const;
export type SafeUser = Omit<User, (typeof SENSITIVE_USER_FIELDS)[number]>;

// Função Genérica: Limpa os campos sensíveis sem perder as relações (departments, tokens, etc)
export function toSafeUser<T extends User>(user: T): Omit<T, (typeof SENSITIVE_USER_FIELDS)[number]> {
    const clone = { ...user };
    for (const field of SENSITIVE_USER_FIELDS) delete (clone as Record<string, unknown>)[field];
    return clone;
}

// ==========================================
// COMPOSIÇÕES GENÉRICAS (Exigem 1 ou mais relações preenchidas)
// ==========================================
export type UserWith<K extends keyof UserRelations> = User & Pick<UserRelations, K>;
export type SafeUserWith<K extends keyof UserRelations> = SafeUser & Pick<UserRelations, K>;

```

# File: src\modules\users\users.composition.ts

```typescript
import { hashProvider, mailProvider, tokenProvider, userPermissionsProvider, userSessionRevocationProvider } from '@/common/composition-root';
import { loginAttemptRepository, refreshTokenRepository, userRepository } from '@/database/repositories';
import { UsersController } from './users.controller';
import { UserService } from './users.service';

const userService = new UserService(
    userRepository,
    hashProvider,
    tokenProvider,
    mailProvider,
    userPermissionsProvider,
    userSessionRevocationProvider,
    refreshTokenRepository,
    loginAttemptRepository,
);
export const usersController = new UsersController(userService);

```

# File: src\modules\users\users.controller.ts

```typescript
import { Request, Response } from 'express';
import { UsersListQuery } from './schemas/users.schemas';
import { UserService } from './users.service';

export class UsersController {
    constructor(private readonly userService: UserService) {}

    list = async (req: Request, res: Response): Promise<Response> => {
        const { page, limit, search, isEmailConfirmed, startDate, endDate } = req.query as unknown as UsersListQuery;
        const result = await this.userService.list(page, limit, { search, isEmailConfirmed, startDate, endDate });

        return res.status(200).json(result);
    };

    registerUser = async (req: Request, res: Response): Promise<Response> => {
        const data = req.body;
        const actorId = req.user?.id;

        const user = await this.userService.registerUser(data, actorId);

        return res.status(201).json(user);
    };

    showProfile = async (req: Request, res: Response): Promise<Response> => {
        const userId = req.user.id;

        const user = await this.userService.getProfile(userId);

        return res.status(200).json(user);
    };

    showPermissions = async (req: Request, res: Response): Promise<Response> => {
        const result = await this.userService.getOwnPermissions(req.user.id);

        // Permissões mudam com frequência e são sensíveis: nunca cachear em navegador/proxy
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).json(result);
    };

    updateOwnProfile = async (req: Request, res: Response): Promise<Response> => {
        const userId = req.user.id;
        const user = await this.userService.updateOwnProfile(userId, req.body);

        return res.status(200).json(user);
    };

    show = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };

        const user = await this.userService.getProfile(id);

        return res.status(200).json(user);
    };

    update = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };
        const actorId = req.user?.id;

        const user = await this.userService.updateUser(id, req.body, actorId);

        return res.status(200).json(user);
    };

    delete = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };
        const actorId = req.user?.id;

        await this.userService.deleteUser(id, actorId);

        return res.status(204).send();
    };

    confirmEmail = async (req: Request, res: Response): Promise<Response> => {
        const { token } = req.body;

        await this.userService.confirmEmail(token);

        return res.status(200).json({ message: 'E-mail confirmado com sucesso.' });
    };

    resendConfirmationEmail = async (req: Request, res: Response): Promise<Response> => {
        const { email } = req.body;

        await this.userService.resendConfirmEmail(email);

        return res.status(200).json({ message: 'Um novo e-mail de confirmação foi enviado para o endereço informado.' });
    };
}

```

# File: src\modules\users\users.limiters.ts

```typescript
import { createRateLimiter } from '@/common/composition-root';

const WINDOW_MS = 15 * 60 * 1000;

export const usersLimiters = {
    registerIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS * 4, max: 5, prefix: 'rl:auth:ip:register:' }),
    confirmEmailIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 10, prefix: 'rl:users:ip:confirm-email:' }),
    resendConfirmationEmailIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 5, prefix: 'rl:users:ip:resend-confirm-email:' }),
    resendConfirmationEmailAccount: createRateLimiter({
        scope: 'email',
        windowMs: WINDOW_MS * 4,
        max: 3,
        prefix: 'rl:users:email:resend-confirmation-email:',
    }),
} as const;

```

# File: src\modules\users\users.routes.ts

```typescript
import { authMiddleware, authorize, emailConfirmationMiddleware } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { validateQueryMiddleware } from '@/common/http/middlewares/validate-query-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { env } from '@/env';
import { Router } from 'express';
import {
    confirmEmailSchema,
    registerUserSchema,
    resendConfirmationEmailSchema,
    updateOwnProfileSchema,
    updateUserSchema,
    usersListQuerySchema,
} from './schemas/users.schemas';
import { usersController } from './users.composition';
import { usersLimiters } from './users.limiters';

export const usersRoutes = Router();

usersRoutes.get('/', authMiddleware, emailConfirmationMiddleware, authorize(['users:show']), validateQueryMiddleware(usersListQuerySchema), usersController.list);
usersRoutes.get('/me', authMiddleware, emailConfirmationMiddleware, usersController.showProfile);
usersRoutes.get('/me/permission', authMiddleware, emailConfirmationMiddleware, usersController.showPermissions);
usersRoutes.patch('/me', authMiddleware, emailConfirmationMiddleware, validateDataMiddleware(updateOwnProfileSchema), usersController.updateOwnProfile);
usersRoutes.get('/:id', authMiddleware, emailConfirmationMiddleware, authorize(['users:show']), validateParamsMiddleware(idParamSchema), usersController.show);
usersRoutes.patch(
    '/:id',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['users:update']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(updateUserSchema),
    usersController.update,
);
usersRoutes.delete('/:id', authMiddleware, emailConfirmationMiddleware, authorize(['users:delete']), validateParamsMiddleware(idParamSchema), usersController.delete);
usersRoutes.post(
    '/register',
    authMiddleware,
    emailConfirmationMiddleware,
    authorize(['users:create']),
    usersLimiters.registerIp.middleware,
    validateDataMiddleware(registerUserSchema),
    usersController.registerUser,
);
usersRoutes.post('/confirm-email', usersLimiters.confirmEmailIp.middleware, validateDataMiddleware(confirmEmailSchema), usersController.confirmEmail);
usersRoutes.post(
    '/resend-confirmation-email',
    usersLimiters.resendConfirmationEmailIp.middleware,
    usersLimiters.resendConfirmationEmailAccount.middleware,
    validateDataMiddleware(resendConfirmationEmailSchema),
    usersController.resendConfirmationEmail,
);

if (env.NODE_ENV !== 'production') {
    usersRoutes.get('/test-crash', (_req, _res) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const obj: any = undefined;
        console.log(obj.propriedadeInexistente);
    });
}

```

# File: src\modules\users\users.service.ts

```typescript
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

```

# File: src\routes.ts

```typescript
import { authRoutes } from '@/modules/authentication/authentication.routes';
import { Router } from 'express';
import { consentsRoutes } from './modules/consents/consents.routes';
import { departmentsRoutes } from './modules/departments/departments.routes';
import { permissionsRoutes } from './modules/permissions/permissions.routes';
import { userAccessRoutes } from './modules/user-access/user-access.routes';
import { usersRoutes } from './modules/users/users.routes';

export const routes = Router();

// Pluga as rotas dos módulos
routes.use('/auth', authRoutes);
routes.use('/users', usersRoutes);
routes.use('/departments', departmentsRoutes);
routes.use('/permissions', permissionsRoutes);
routes.use('/userAccess', userAccessRoutes);
routes.use('/consents', consentsRoutes);

```

# File: src\server.ts

```typescript
import { app } from '@/common/app';
import { redisClient } from '@/common/infra/redis-client.provider';
import { startSessionCleanupJob } from '@/common/jobs/session-cleanup.job';
import { logger } from '@/common/utils/logger';
import { closeDatabaseConnection, testDatabaseConnection } from '@/database';
import { loginAttemptRepository, refreshTokenRepository, trustedDevicesRepository } from '@/database/repositories';
import { env } from '@/env';
import { mailTransporter } from './common/infra/providers/mail.provider';

const SHUTDOWN_TIMEOUT_MS = 10_000;

function flushLogger(): Promise<void> {
    return new Promise((resolve) => {
        const timer = setTimeout(resolve, 500);
        timer.unref();
        logger.flush(() => {
            clearTimeout(timer);
            resolve();
        });
    });
}

async function bootstrap() {
    try {
        await testDatabaseConnection();
        logger.info('Conexão com PostgreSQL estabelecida com sucesso.');
        console.log('📦 PostgreSQL connection successful.');
    } catch (error) {
        logger.fatal({ err: error }, 'Falha ao conectar no PostgreSQL. Encerrando servidor.');
        console.error('❌ Falha ao conectar no PostgreSQL. Encerrando servidor.');
        await flushLogger();
        process.exit(1);
    }

    try {
        await redisClient.connect();
        logger.info('Conexão com Redis estabelecida com sucesso.');
        console.log('📦 Redis connection successful.');
    } catch (error) {
        // Fail-open: a API pode subir mesmo com o Redis temporariamente indisponível
        logger.warn({ err: error }, 'Falha ao conectar no Redis na inicialização (seguindo em modo fail-open).');
        console.error('🔄 Falha ao conectar no Redis na inicialização (seguindo em modo fail-open).');
    }

    try {
        mailTransporter();
        logger.info('Conexão com servidor SMTP estabelecida com sucesso.');
        console.log('📦 SMTP connection successful.');
    } catch (error) {
        logger.error({ err: error }, 'Falha ao conectar no servidor SMTP.');
        console.error('❌ Falha ao conectar no servidor SMTP.');
    }

    const cleanupTimer = startSessionCleanupJob({
        refreshTokenRepository,
        loginAttemptsRepository: loginAttemptRepository,
        trustedDevicesRepository,
    });

    const server = app.listen(env.SERVER_PORT, () => {
        logger.info(`Servidor rodando na porta ${env.SERVER_PORT} (${env.NODE_ENV})`);
        console.log(`🚀 Servidor rodando na porta ${env.SERVER_PORT}`);
    });

    let isShuttingDown = false;

    const gracefulShutdown = (signal: string) => {
        if (isShuttingDown) return;
        isShuttingDown = true;

        logger.info({ signal }, 'Sinal de encerramento recebido. Fechando servidor...');
        console.error('❌ Sinal de encerramento recebido. Fechando servidor...');
        clearInterval(cleanupTimer);

        const forceExitTimer = setTimeout(async () => {
            logger.error('Tempo limite de encerramento atingido. Forçando saída.');
            console.error('⚠️ Tempo limite de encerramento atingido. Forçando saída.');
            await flushLogger();
            process.exit(1);
        }, SHUTDOWN_TIMEOUT_MS);
        forceExitTimer.unref();

        server.closeIdleConnections?.();

        server.close(async () => {
            try {
                await redisClient.quit();
            } catch {
                redisClient.disconnect();
            }

            try {
                await closeDatabaseConnection();
            } catch (error) {
                logger.error({ err: error }, 'Erro ao encerrar pool do PostgreSQL.');
            }

            clearTimeout(forceExitTimer);
            logger.info('Servidor encerrado com segurança.');
            console.error('📦 Servidor encerrado com segurança.');
            await flushLogger();
            process.exit(0);
        });
    };

    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
}

void bootstrap();

```

# File: tsconfig.json

```json
{
    "compilerOptions": {
        "target": "ES2022",
        "module": "CommonJS",
        "rootDir": "./",
        "outDir": "./dist",
        "removeComments": true,
        "esModuleInterop": true,
        "forceConsistentCasingInFileNames": true,
        "paths": {
            "@/*": ["./src/*"]
        },

        /* MODO PARANOIA LIGADO (Segurança e Estabilidade) */
        "strict": true,
        "noImplicitAny": true,
        "strictNullChecks": true,
        "noUnusedLocals": true,
        "noUnusedParameters": true,
        "noImplicitReturns": true,

        "skipLibCheck": true,
        "typeRoots": ["./src/@types", "./node_modules/@types"]
    },
    "include": ["src/**/*", "drizzle.config.ts"],
    "exclude": ["dist", "node_modules"]
}

```

# File: vitest.config.ts

```typescript
import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        globals: true, // Permite usar describe, it, expect sem importar em cada arquivo
        environment: 'node',
        // Define os aliases para o Vitest entender o @/ do TypeScript
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
        // Pastas que o Vitest deve ignorar
        exclude: ['node_modules', 'dist', 'logs'],
    },
});

```
