# File: .env

```bash
# SERVER
NODE_ENV='development'
SERVER_PORT='3333'
TRUST_PROXY_HOPS=''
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
TWO_FACTOR_ENCRYPTION_KEY='alfkaoskcuacpçsacs5z84d89@'
ACCESS_TOKEN_EXPIRES_AT='60m'
REFRESH_TOKEN_EXPIRES_AT='7'
RESET_PASSWORD_TOKEN_EXPIRES_AT='30m'

# REDIS
REDIS_HOST='localhost'
REDIS_PORT='6379'
REDIS_PASSWORD=''
TWO_FACTOR_ENCRYPTION_KEY='be3bcd1d7a74c658c5ae12d0d381be26399da05e7247a87a55928eee84d5a42a'

```

# File: .env.example

```bash
# SERVER
NODE_ENV='development'
SERVER_PORT='3333'
TRUST_PROXY_HOPS=''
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

# File: logs\error.2026-12-09.1.log

```

```

# File: logs\error.2026-12-10.1.log

```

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

export const hashProvider = new Argon2Provider();
export const tokenProvider = new JsonWebTokenProvider();
export const geolocationProvider = new GeoipLiteProvider();
export const userAgentProvider = new UaParserJsProvider();
export const userSessionRevocationProvider = new UserSessionsRevocationProvider(userRepository, redisClient, refreshTokenRepository);
export const userPermissionsProvider = new UserPermissionsProvider(userPermissionsRepository, userDepartmentsRepository, redisClient);
export const totpProvider = new OtpAuthTotpProvider();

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

        if (revokedAt && decoded.iat < Math.floor(revokedAt.getTime() / 1000)) {
            throw new AppError('Sessão revogada. Faça login novamente.', 401);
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

# File: src\common\http\middlewares\tests\ensure-authenticated-middleware.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureAuthenticatedMiddleware } from '../ensure-authenticated-middleware';

describe('[UNIT TEST]: Middleware - Ensure Authenticated', () => {
    let mockTokenProvider: any;
    let mockSessionRevocationService: any;
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;
    let nextFunction: any;

    beforeEach(() => {
        mockTokenProvider = {
            verify: vi.fn(),
        };
        mockSessionRevocationService = {
            getRevokedAt: vi.fn(),
            isSessionRevoked: vi.fn().mockResolvedValue(false),
        };

        mockReq = {
            headers: {},
        };
        mockRes = {};
        nextFunction = vi.fn();
    });

    it('deve lançar AppError 401 se o cabeçalho de autorização não for enviado', async () => {
        const middleware = ensureAuthenticatedMiddleware(mockTokenProvider, mockSessionRevocationService);

        await expect(middleware(mockReq as Request, mockRes as Response, nextFunction)).rejects.toMatchObject({
            statusCode: 401,
            message: 'Token JWT não informado.',
        });
        expect(nextFunction).not.toHaveBeenCalled();
    });

    it('deve lançar AppError 401 se o token for inválido ou estiver expirado (falha no verify)', async () => {
        mockReq.headers = { authorization: 'Bearer token-invalido' };
        mockTokenProvider.verify.mockImplementation(() => {
            throw new Error('jwt expired');
        });

        const middleware = ensureAuthenticatedMiddleware(mockTokenProvider, mockSessionRevocationService);

        await expect(middleware(mockReq as Request, mockRes as Response, nextFunction)).rejects.toMatchObject({
            statusCode: 401,
            message: 'Token JWT inválido ou expirado.',
        });
        expect(nextFunction).not.toHaveBeenCalled();
    });

    it('deve lançar AppError 401 se o token for válido, mas a sessão tiver sido revogada globalmente', async () => {
        mockReq.headers = { authorization: 'Bearer token-valido' };

        // Simula um token criado em 01/01/2026 (timestamp em segundos)
        const iatDate = new Date('2026-01-01T10:00:00.000Z');
        mockTokenProvider.verify.mockReturnValue({ sub: 'user-123', iat: Math.floor(iatDate.getTime() / 1000) });

        // Simula que os tokens foram revogados DEPOIS da criação deste token (ex: 02/01/2026)
        const revokedDate = new Date('2026-01-02T10:00:00.000Z');
        mockSessionRevocationService.getRevokedAt.mockResolvedValue(revokedDate);

        const middleware = ensureAuthenticatedMiddleware(mockTokenProvider, mockSessionRevocationService);

        await expect(middleware(mockReq as Request, mockRes as Response, nextFunction)).rejects.toMatchObject({
            statusCode: 401,
            message: 'Sessão revogada. Faça login novamente.',
        });
        expect(nextFunction).not.toHaveBeenCalled();
    });

    it('deve injetar o ID do usuário na requisição e chamar next() se tudo for válido', async () => {
        mockReq.headers = { authorization: 'Bearer token-valido' };

        // Simula um token criado em 05/01/2026
        const iatDate = new Date('2026-01-05T10:00:00.000Z');
        mockTokenProvider.verify.mockReturnValue({ sub: 'user-123', iat: Math.floor(iatDate.getTime() / 1000) });

        // Simula que a última revogação ocorreu ANTES da criação do token (ex: 01/01/2026)
        const revokedDate = new Date('2026-01-01T10:00:00.000Z');
        mockSessionRevocationService.getRevokedAt.mockResolvedValue(revokedDate);

        const middleware = ensureAuthenticatedMiddleware(mockTokenProvider, mockSessionRevocationService);

        await middleware(mockReq as Request, mockRes as Response, nextFunction);

        expect(mockReq.user).toEqual({ id: 'user-123' });
        expect(nextFunction).toHaveBeenCalledOnce();
    });

    it('deve lançar AppError 401 imediatamente se a sessão específica (sid) do token tiver sido revogada', async () => {
        mockReq.headers = { authorization: 'Bearer token-com-sid' };
        const iatDate = new Date('2026-01-05T10:00:00.000Z');
        mockTokenProvider.verify.mockReturnValue({
            sub: 'user-123',
            sid: 'session-remota-99',
            iat: Math.floor(iatDate.getTime() / 1000),
        });
        mockSessionRevocationService.getRevokedAt.mockResolvedValue(null);
        mockSessionRevocationService.isSessionRevoked.mockResolvedValue(true);

        const middleware = ensureAuthenticatedMiddleware(mockTokenProvider, mockSessionRevocationService);

        await expect(middleware(mockReq as Request, mockRes as Response, nextFunction)).rejects.toMatchObject({
            statusCode: 401,
            message: 'Sessão revogada. Faça login novamente.',
        });
        expect(mockSessionRevocationService.isSessionRevoked).toHaveBeenCalledWith('session-remota-99');
        expect(nextFunction).not.toHaveBeenCalled();
    });
});

```

# File: src\common\http\middlewares\tests\ensure-authorized-middleware.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureAuthorizedMiddleware } from '../ensure-authorized-middleware';

describe('[UNIT TEST]: Middleware - Ensure Authorized', () => {
    let mockPermissionsService: any;
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;
    let nextFunction: any;

    beforeEach(() => {
        mockPermissionsService = {
            getPermissions: vi.fn(),
        };
        mockReq = {
            user: { id: 'user-123' } as any,
        };
        mockRes = {};
        nextFunction = vi.fn();
    });

    it('deve lançar AppError 401 (fallback) se o objeto req.user não existir', async () => {
        mockReq.user = undefined; // Desenvolvedor esqueceu de colocar o authMiddleware antes
        const middleware = ensureAuthorizedMiddleware(mockPermissionsService, ['users:create']);

        await expect(middleware(mockReq as Request, mockRes as Response, nextFunction)).rejects.toMatchObject({
            statusCode: 401,
            message: 'Usuário não autenticado.',
        });
    });

    it('deve chamar next() imediatamente e pular o banco se o array de permissões exigidas for vazio', async () => {
        const middleware = ensureAuthorizedMiddleware(mockPermissionsService, []);

        await middleware(mockReq as Request, mockRes as Response, nextFunction);

        expect(mockPermissionsService.getPermissions).not.toHaveBeenCalled();
        expect(nextFunction).toHaveBeenCalledOnce();
    });

    it('deve chamar next() permitindo o acesso se o usuário possuir o curinga de Super Admin (*)', async () => {
        mockPermissionsService.getPermissions.mockResolvedValue(['users:read', '*']); // Possui curinga
        const middleware = ensureAuthorizedMiddleware(mockPermissionsService, ['users:create', 'departments:delete']);

        await middleware(mockReq as Request, mockRes as Response, nextFunction);

        expect(mockPermissionsService.getPermissions).toHaveBeenCalledWith('user-123');
        expect(nextFunction).toHaveBeenCalledOnce();
    });

    it('deve lançar AppError 403 se o usuário NÃO possuir TODAS as permissões exigidas', async () => {
        mockPermissionsService.getPermissions.mockResolvedValue(['users:create']); // Tem uma, mas falta a outra
        const middleware = ensureAuthorizedMiddleware(mockPermissionsService, ['users:create', 'users:update']);

        await expect(middleware(mockReq as Request, mockRes as Response, nextFunction)).rejects.toMatchObject({
            statusCode: 403,
            message: 'Acesso negado. Você não possui permissão para realizar esta ação.',
        });
        expect(nextFunction).not.toHaveBeenCalled();
    });

    it('deve chamar next() se o usuário possuir TODAS as permissões exigidas', async () => {
        mockPermissionsService.getPermissions.mockResolvedValue(['users:create', 'users:update', 'departments:read']);
        const middleware = ensureAuthorizedMiddleware(mockPermissionsService, ['users:create', 'users:update']);

        await middleware(mockReq as Request, mockRes as Response, nextFunction);

        expect(nextFunction).toHaveBeenCalledOnce();
    });
});

```

# File: src\common\http\middlewares\tests\ensure-email-confirmed-middleware.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ensureEmailConfirmedMiddleware } from '../ensure-email-confirmed-middleware';

describe('[UNIT TEST]: Middleware - Ensure Email Confirmed', () => {
    let mockUsersRepository: any;
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;
    let nextFunction: any;

    beforeEach(() => {
        mockUsersRepository = {
            findById: vi.fn(),
        };
        mockReq = {
            user: { id: 'user-123' } as any,
        };
        mockRes = {};
        nextFunction = vi.fn();
    });

    it('deve lançar AppError 401 se req.user não existir', async () => {
        mockReq.user = undefined;
        const middleware = ensureEmailConfirmedMiddleware(mockUsersRepository);

        await expect(middleware(mockReq as Request, mockRes as Response, nextFunction)).rejects.toMatchObject({
            statusCode: 401,
            message: 'Token JWT não informado ou inválido.',
        });
    });

    it('deve lançar AppError 404 se o usuário não for encontrado no banco de dados', async () => {
        mockUsersRepository.findById.mockResolvedValue(null);
        const middleware = ensureEmailConfirmedMiddleware(mockUsersRepository);

        await expect(middleware(mockReq as Request, mockRes as Response, nextFunction)).rejects.toMatchObject({
            statusCode: 404,
            message: 'Usuário não encontrado.',
        });
    });

    it('deve lançar AppError 403 se isEmailConfirmed for false', async () => {
        mockUsersRepository.findById.mockResolvedValue({ id: 'user-123', isEmailConfirmed: false });
        const middleware = ensureEmailConfirmedMiddleware(mockUsersRepository);

        await expect(middleware(mockReq as Request, mockRes as Response, nextFunction)).rejects.toMatchObject({
            statusCode: 403,
            message: 'Acesso negado. Por favor, confirme seu e-mail para realizar esta ação.',
        });
    });

    it('deve chamar next() se o e-mail do usuário estiver confirmado', async () => {
        mockUsersRepository.findById.mockResolvedValue({ id: 'user-123', isEmailConfirmed: true });
        const middleware = ensureEmailConfirmedMiddleware(mockUsersRepository);

        await middleware(mockReq as Request, mockRes as Response, nextFunction);

        expect(nextFunction).toHaveBeenCalledOnce();
    });
});

```

# File: src\common\http\middlewares\tests\error-handler-middleware.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from '@/common/exceptions/AppError';
import { logger } from '@/common/utils/logger';
import { env } from '@/env';
import * as Sentry from '@sentry/node';
import { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ZodError, ZodIssue } from 'zod';
import { errorHandler } from '../error-handler-middleware';

// Intercepta os logs e o Sentry para evitar poluição do terminal durante os testes
vi.mock('@/common/utils/logger', () => ({
    logger: { warn: vi.fn(), error: vi.fn() },
}));
vi.mock('@sentry/node', () => ({
    captureException: vi.fn(),
}));
// Ignora o console.error que dispara em dev
vi.spyOn(console, 'error').mockImplementation(() => {});

describe('[UNIT TEST]: Middleware - Error Handler', () => {
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;
    let nextFunction: any;

    beforeEach(() => {
        mockReq = { originalUrl: '/api/test', method: 'POST', body: {}, params: {}, query: {}, user: { id: 'user-1' } as any };
        mockRes = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn(),
        };
        nextFunction = vi.fn();
        vi.clearAllMocks();
    });

    it('deve processar erros operacionais do tipo AppError devolvendo o status e mensagem corretos', () => {
        const error = new AppError('Regra de negócio violada', 422);

        errorHandler(error, mockReq as Request, mockRes as Response, nextFunction);

        expect(mockRes.status).toHaveBeenCalledWith(422);
        expect(mockRes.json).toHaveBeenCalledWith({ status: 'error', message: 'Regra de negócio violada' });
    });

    it('deve processar erros de validação do ZodError formatando a matriz de erros', () => {
        const zodIssues: ZodIssue[] = [{ path: ['email'], message: 'E-mail inválido', code: 'custom' }];
        const error = new ZodError(zodIssues);

        errorHandler(error, mockReq as Request, mockRes as Response, nextFunction);

        expect(mockRes.status).toHaveBeenCalledWith(400);
        expect(mockRes.json).toHaveBeenCalledWith({
            status: 'error',
            message: 'Erro de validação nos campos enviados.',
            errors: [{ field: 'email', message: 'E-mail inválido' }],
        });
    });

    it('deve processar SyntaxError contendo a propriedade "body" devolvendo 400', () => {
        const error = new SyntaxError('Unexpected string in JSON') as any;
        error.body = '{"invalidJson"'; // Simulando o erro do body-parser do express

        errorHandler(error, mockReq as Request, mockRes as Response, nextFunction);

        expect(mockRes.status).toHaveBeenCalledWith(400);
        expect(mockRes.json).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining('sintaxe inválida') }));
    });

    it('deve capturar um erro conhecido do PostgreSQL (ex: 23505 Unique Constraint) e retornar como erro de negócio amigável', () => {
        const error = new Error('duplicate key') as any;
        error.code = '23505';

        errorHandler(error, mockReq as Request, mockRes as Response, nextFunction);

        expect(logger.warn).toHaveBeenCalled();
        expect(mockRes.status).toHaveBeenCalledWith(409);
        expect(mockRes.json).toHaveBeenCalledWith({ status: 'error', message: 'Esse registro já existe.' });
    });

    it('deve capturar erros desconhecidos, reportar no Sentry/Logger e devolver 500 generico', () => {
        const error = new Error('Falha catastrófica de memória');

        errorHandler(error, mockReq as Request, mockRes as Response, nextFunction);

        expect(Sentry.captureException).toHaveBeenCalledWith(error, expect.any(Object));
        expect(logger.error).toHaveBeenCalled();
        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
            status: 'error',
            message: 'Ocorreu um erro interno no servidor. Nossa equipe já foi notificada.',
        });
    });

    it('deve capturar um erro de Postgres com código NÃO mapeado, reportar ao Sentry e devolver 500 genérico', () => {
        const error = new Error('constraint desconhecida') as any;
        error.code = '99999'; // formato válido de código Postgres, mas ausente de KNOWN_POSTGRES_ERROR_CODES

        errorHandler(error, mockReq as Request, mockRes as Response, nextFunction);

        expect(logger.warn).toHaveBeenCalled();
        expect(Sentry.captureException).toHaveBeenCalledWith(error, expect.any(Object));
        expect(mockRes.status).toHaveBeenCalledWith(500);
        expect(mockRes.json).toHaveBeenCalledWith({
            status: 'error',
            message: 'Erro interno no processamento de dados.',
        });
    });

    it('🔒 LGPD: não deve enviar req.body para o Sentry em ambiente de produção', () => {
        const originalEnv = env.NODE_ENV;
        (env as { NODE_ENV: string }).NODE_ENV = 'production';
        mockReq.body = { email: 'paciente@clinica.com', cpf: '12345678900', notes: 'dados sensíveis' };

        try {
            const error = new Error('Falha inesperada em produção');
            errorHandler(error, mockReq as Request, mockRes as Response, nextFunction);

            expect(Sentry.captureException).toHaveBeenCalledWith(
                error,
                expect.objectContaining({
                    extra: expect.not.objectContaining({ body: expect.anything() }),
                }),
            );
        } finally {
            (env as { NODE_ENV: string }).NODE_ENV = originalEnv;
        }
    });
});

```

# File: src\common\http\middlewares\tests\rate-limiter.middleware.spec.ts

```typescript
import { createAuthRateLimiterAdapter } from '@/modules/authentication/authentication.limiters';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRateLimiterFactory, IRedisCaller } from '../rate-limiter.middleware';

// O logger real (pino) não precisa rodar nos testes; intercepta pra não poluir o output
vi.mock('@/common/utils/logger', () => ({
    logger: { warn: vi.fn(), error: vi.fn() },
}));

describe('[UNIT TEST]: RateLimiterFactory & AuthRateLimiterAdapter', () => {
    let shouldFail = false;
    let fakeRedis: IRedisCaller;

    beforeEach(() => {
        shouldFail = false;
        vi.clearAllMocks();
        fakeRedis = {
            call: vi.fn(async () => {
                if (shouldFail) {
                    throw new Error('Redis indisponível (simulado)');
                }
                return 'OK';
            }),
        };
    });

    it('deve resolver resetLoginLimits sem lançar erro quando o Redis está saudável', async () => {
        const createRateLimiter = createRateLimiterFactory(fakeRedis);
        const loginEmailLimiter = createRateLimiter({ scope: 'email', windowMs: 60_000, max: 5, prefix: 'rl:auth:email:login:' });
        const authRateLimiter = createAuthRateLimiterAdapter(loginEmailLimiter);

        await expect(authRateLimiter.resetLoginLimits('203.0.113.10', 'user@example.com')).resolves.toBeUndefined();
    });

    it('deve resolver sem lançar erro mesmo quando o Redis está indisponível (fail-open no reset)', async () => {
        shouldFail = true;
        const createRateLimiter = createRateLimiterFactory(fakeRedis);
        const loginEmailLimiter = createRateLimiter({ scope: 'email', windowMs: 60_000, max: 5, prefix: 'rl:auth:email:login:' });
        const authRateLimiter = createAuthRateLimiterAdapter(loginEmailLimiter);

        await expect(authRateLimiter.resetLoginLimits('203.0.113.10', 'user@example.com')).resolves.toBeUndefined();
    });

    it('deve normalizar o e-mail (trim + lowercase) antes de tentar resetar', async () => {
        const createRateLimiter = createRateLimiterFactory(fakeRedis);
        const loginEmailLimiter = createRateLimiter({ scope: 'email', windowMs: 60_000, max: 5, prefix: 'rl:auth:email:login:' });
        const spyResetKey = vi.spyOn(loginEmailLimiter, 'resetKey');
        const authRateLimiter = createAuthRateLimiterAdapter(loginEmailLimiter);

        await authRateLimiter.resetLoginLimits('203.0.113.10', '  USER@Example.COM  ');

        expect(spyResetKey).toHaveBeenCalledWith('user@example.com');
    });

    it('deve continuar resolvendo mesmo se o e-mail vier vazio (não deve travar o fluxo de login)', async () => {
        const createRateLimiter = createRateLimiterFactory(fakeRedis);
        const loginEmailLimiter = createRateLimiter({ scope: 'email', windowMs: 60_000, max: 5, prefix: 'rl:auth:email:login:' });
        const authRateLimiter = createAuthRateLimiterAdapter(loginEmailLimiter);

        await expect(authRateLimiter.resetLoginLimits('203.0.113.10', '')).resolves.toBeUndefined();
    });
});

```

# File: src\common\http\middlewares\tests\validate-data-middleware.spec.ts

```typescript
import { NextFunction, Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z, ZodError } from 'zod';
import { validateDataMiddleware } from '../validate-data-middleware';

describe('[UNIT TEST]: Middleware - Validate Data (Body)', () => {
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;
    let nextFunction: NextFunction;

    // Criamos um schema genérico apenas para o teste
    const testSchema = z.object({
        name: z.string(),
        age: z.coerce.number(), // Coerção de string para número
    });

    beforeEach(() => {
        mockReq = { body: {} };
        mockRes = {};
        nextFunction = vi.fn();
    });

    it('deve validar, formatar (coerção/stripping) os dados e chamar next() em caso de sucesso', async () => {
        mockReq.body = { name: 'John', age: '25', extra_field: 'ignorar' };
        const middleware = validateDataMiddleware(testSchema);

        await middleware(mockReq as Request, mockRes as Response, nextFunction);

        // O campo 'extra_field' deve sumir e 'age' virar Number (Ação padrão do Zod)
        expect(mockReq.body).toEqual({ name: 'John', age: 25 });
        expect(nextFunction).toHaveBeenCalledOnce();
        expect(nextFunction).toHaveBeenCalledWith(); // Chamado sem argumentos (sem erro)
    });

    it('deve repassar o ZodError para o next(error) em caso de falha de validação', async () => {
        mockReq.body = { age: 25 }; // Falta o 'name' que é obrigatório
        const middleware = validateDataMiddleware(testSchema);

        await middleware(mockReq as Request, mockRes as Response, nextFunction);

        expect(nextFunction).toHaveBeenCalledOnce();
        // O primeiro argumento da primeira chamada deve ser um erro do Zod
        expect(vi.mocked(nextFunction).mock.calls[0][0]).toBeInstanceOf(ZodError);
    });
});

```

# File: src\common\http\middlewares\tests\validate-params-middleware.spec.ts

```typescript
import { NextFunction, Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z, ZodError } from 'zod';
import { validateParamsMiddleware } from '../validate-params-middleware';

describe('[UNIT TEST]: Middleware - Validate Params', () => {
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;
    let nextFunction: NextFunction;

    const testSchema = z.object({
        id: z.string().uuid(),
    });

    beforeEach(() => {
        mockReq = { params: {} };
        mockRes = {};
        nextFunction = vi.fn();
    });

    it('deve validar os parâmetros e chamar next() em caso de sucesso', async () => {
        const validUUID = crypto.randomUUID();
        mockReq.params = { id: validUUID };
        const middleware = validateParamsMiddleware(testSchema);

        await middleware(mockReq as Request, mockRes as Response, nextFunction);

        expect(mockReq.params).toEqual({ id: validUUID });
        expect(nextFunction).toHaveBeenCalledOnce();
        expect(nextFunction).toHaveBeenCalledWith();
    });

    it('deve repassar o ZodError para o next(error) em caso de falha de validação', async () => {
        mockReq.params = { id: 'invalid-id-format' };
        const middleware = validateParamsMiddleware(testSchema);

        await middleware(mockReq as Request, mockRes as Response, nextFunction);

        expect(nextFunction).toHaveBeenCalledOnce();
        expect(vi.mocked(nextFunction).mock.calls[0][0]).toBeInstanceOf(ZodError);
    });
});

```

# File: src\common\http\middlewares\tests\validate-query-middleware.spec.ts

```typescript
import { NextFunction, Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z, ZodError } from 'zod';
import { validateQueryMiddleware } from '../validate-query-middleware';

describe('[UNIT TEST]: Middleware - Validate Query', () => {
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;
    let nextFunction: NextFunction;

    const testSchema = z.object({
        page: z.coerce.number().default(1),
        search: z.string().optional(),
    });

    beforeEach(() => {
        mockReq = { query: {} };
        mockRes = {};
        nextFunction = vi.fn();
    });

    it('deve validar a query, atribuir os valores default e manter a MESMA referência de memória do objeto (getter bypass)', async () => {
        mockReq.query = { search: 'teste' };

        // Salvamos a referência original do objeto na memória
        const originalQueryRef = mockReq.query;

        const middleware = validateQueryMiddleware(testSchema);
        await middleware(mockReq as Request, mockRes as Response, nextFunction);

        expect(mockReq.query).toEqual({ page: 1, search: 'teste' });
        // 🛡️ Garante que a referência do objeto não mudou, apenas as chaves internas (vital pro Express)
        expect(mockReq.query).toBe(originalQueryRef);
        expect(nextFunction).toHaveBeenCalledOnce();
    });

    it('deve remover propriedades injetadas maliciosamente (stripping)', async () => {
        mockReq.query = { page: '2', malicious_injection: 'DROP TABLE users' };
        const middleware = validateQueryMiddleware(testSchema);

        await middleware(mockReq as Request, mockRes as Response, nextFunction);

        // Removeu o campo malicioso e fez a coerção da página para Number
        expect(mockReq.query).toEqual({ page: 2 });
        expect(nextFunction).toHaveBeenCalledOnce();
    });

    it('deve repassar o ZodError para o next(error) em caso de falha de validação', async () => {
        mockReq.query = { page: 'not-a-number' }; // Vai falhar na coerção matemática
        const middleware = validateQueryMiddleware(testSchema);

        await middleware(mockReq as Request, mockRes as Response, nextFunction);

        expect(nextFunction).toHaveBeenCalledOnce();
        expect(vi.mocked(nextFunction).mock.calls[0][0]).toBeInstanceOf(ZodError);
    });
});

```

# File: src\common\http\middlewares\tests\with-fail-open.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from '@/common/exceptions/AppError';
import { logger } from '@/common/utils/logger';
import * as Sentry from '@sentry/node';
import { NextFunction, Request, RequestHandler, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { withFailOpen } from '../with-fail-open';

// Intercepta logger e Sentry, igual ao padrão já usado em error-handler-middleware.spec.ts
vi.mock('@/common/utils/logger', () => ({
    logger: { warn: vi.fn(), error: vi.fn() },
}));
vi.mock('@sentry/node', () => ({
    captureException: vi.fn(),
}));

describe('[UNIT TEST]: Middleware - With Fail Open', () => {
    const mockReq = {} as Request;
    const mockRes = {} as Response;

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // Cada teste usa um limiterName ÚNICO, porque o throttle de Sentry
    // (`lastReportedAtByLimiter`) é um Map em escopo de módulo, compartilhado
    // entre todos os testes do arquivo — isolar por nome evita um teste
    // "vazar" estado de throttle para o próximo.
    function buildPrimary(errToPass?: unknown): RequestHandler {
        return vi.fn((_req: Request, _res: Response, next: NextFunction) => {
            next(errToPass as any);
        });
    }

    it('deve chamar next() sem erro quando o primary passa direto (sem erro nenhum)', () => {
        const primary = buildPrimary(undefined);
        const fallback: RequestHandler = vi.fn();
        const next = vi.fn();

        const middleware = withFailOpen(primary, fallback, 'success-case');
        middleware(mockReq, mockRes, next);

        expect(next).toHaveBeenCalledWith();
        expect(fallback).not.toHaveBeenCalled();
    });

    it('deve repassar um AppError (limite realmente excedido) para o next(), sem acionar o fallback', () => {
        const rateLimitError = new AppError('Muitas tentativas excedidas a partir deste IP. Tente novamente mais tarde.', 429);
        const primary = buildPrimary(rateLimitError);
        const fallback: RequestHandler = vi.fn();
        const next = vi.fn();

        const middleware = withFailOpen(primary, fallback, 'apperror-case');
        middleware(mockReq, mockRes, next);

        expect(next).toHaveBeenCalledWith(rateLimitError);
        expect(fallback).not.toHaveBeenCalled();
    });

    it('deve acionar o fallback e logar um aviso quando o primary falha por erro de infraestrutura (não-AppError)', () => {
        const infraError = new Error('ECONNREFUSED: Redis indisponível');
        const primary = buildPrimary(infraError);
        const fallback: RequestHandler = vi.fn();
        const next = vi.fn();

        const middleware = withFailOpen(primary, fallback, 'infra-error-case');
        middleware(mockReq, mockRes, next);

        expect(fallback).toHaveBeenCalledWith(mockReq, mockRes, next);
        expect(logger.warn).toHaveBeenCalledWith(expect.objectContaining({ err: infraError, limiter: 'infra-error-case' }), expect.stringContaining('fail-open'));
    });

    it('deve repassar exatamente req, res e next para o fallback (não perder o contexto da requisição)', () => {
        const infraError = new Error('Redis fora do ar');
        const primary = buildPrimary(infraError);
        const fallback: RequestHandler = vi.fn();
        const next = vi.fn();
        const customReq = { originalUrl: '/api/auth/login' } as Request;
        const customRes = { status: vi.fn() } as unknown as Response;

        const middleware = withFailOpen(primary, fallback, 'context-passthrough-case');
        middleware(customReq, customRes, next);

        expect(fallback).toHaveBeenCalledWith(customReq, customRes, next);
    });

    it('deve reportar ao Sentry na primeira falha de infraestrutura observada para aquele limiter', () => {
        const infraError = new Error('Timeout de conexão');
        const primary = buildPrimary(infraError);
        const fallback: RequestHandler = vi.fn();
        const next = vi.fn();

        const middleware = withFailOpen(primary, fallback, 'sentry-first-time-case');
        middleware(mockReq, mockRes, next);

        expect(Sentry.captureException).toHaveBeenCalledWith(infraError, { tags: { component: 'rate-limiter', limiter: 'sentry-first-time-case' } });
    });

    it('🔒 NÃO deve reportar ao Sentry de novo para o mesmo limiter dentro da janela de throttle (evita flood de eventos)', () => {
        const infraError = new Error('Redis instável');
        const primary = buildPrimary(infraError);
        const fallback: RequestHandler = vi.fn();
        const next = vi.fn();

        const middleware = withFailOpen(primary, fallback, 'sentry-throttle-case');

        // Duas falhas consecutivas do MESMO limiter, dentro da janela de 60s
        middleware(mockReq, mockRes, next);
        middleware(mockReq, mockRes, next);

        // Sentry só deveria ter sido acionado UMA vez para esse limiter específico
        expect(Sentry.captureException).toHaveBeenCalledTimes(1);
        // Mas o fallback (proteção real do usuário) continua funcionando nas duas vezes
        expect(fallback).toHaveBeenCalledTimes(2);
    });

    it('deve tratar cada limiterName de forma independente para fins de throttle do Sentry', () => {
        const infraError = new Error('Falha de infra');
        const fallback: RequestHandler = vi.fn();
        const next = vi.fn();

        const middlewareA = withFailOpen(buildPrimary(infraError), fallback, 'limiter-a-case');
        const middlewareB = withFailOpen(buildPrimary(infraError), fallback, 'limiter-b-case');

        middlewareA(mockReq, mockRes, next);
        middlewareB(mockReq, mockRes, next);

        // Limiters diferentes não compartilham o throttle — os dois devem reportar
        expect(Sentry.captureException).toHaveBeenCalledWith(infraError, { tags: { component: 'rate-limiter', limiter: 'limiter-a-case' } });
        expect(Sentry.captureException).toHaveBeenCalledWith(infraError, { tags: { component: 'rate-limiter', limiter: 'limiter-b-case' } });
    });
});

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

            // 🛡️ Como req.query é somente leitura (possui apenas getter),
            // limpamos as chaves antigas e atribuímos as novas validadas/coercidas:
            for (const key in req.query) {
                delete req.query[key];
            }
            Object.assign(req.query, parsedQuery);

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

# File: src\common\http\tests\health-check.spec.ts

```typescript
import { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { createHealthCheckHandler } from '../health-check';

describe('[UNIT TEST]: HealthCheck Handler', () => {
    function buildRes() {
        const res = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn(),
        };
        return res;
    }

    it('deve retornar 200 e status ok quando banco e Redis estão saudáveis', async () => {
        const handler = createHealthCheckHandler({
            checkDatabase: vi.fn().mockResolvedValue(undefined),
            checkRedis: vi.fn().mockResolvedValue('PONG'),
        });
        const res = buildRes();

        await handler({} as Request, res as unknown as Response);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                status: 'ok',
                services: { database: 'up', redis: 'up' },
            }),
        );
    });

    it('deve retornar 200 e status degraded quando banco está up e Redis está down (fail-open)', async () => {
        const handler = createHealthCheckHandler({
            checkDatabase: vi.fn().mockResolvedValue(undefined),
            checkRedis: vi.fn().mockRejectedValue(new Error('Redis down')),
        });
        const res = buildRes();

        await handler({} as Request, res as unknown as Response);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                status: 'degraded',
                services: { database: 'up', redis: 'down' },
            }),
        );
    });

    it('deve retornar 503 e status error quando o PostgreSQL está down', async () => {
        const handler = createHealthCheckHandler({
            checkDatabase: vi.fn().mockRejectedValue(new Error('DB down')),
            checkRedis: vi.fn().mockResolvedValue('PONG'),
        });
        const res = buildRes();

        await handler({} as Request, res as unknown as Response);

        expect(res.status).toHaveBeenCalledWith(503);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                status: 'error',
                services: { database: 'down', redis: 'up' },
            }),
        );
    });
});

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

# File: src\common\infra\providers\token.provider.ts

```typescript
import { env } from '@/env';
import jwt, { SignOptions } from 'jsonwebtoken';

export interface ITokenProvider {
    generate(userId: string, sessionId?: string): string;
    generatePasswordResetToken(userId: string, passwordHash: string, lastLoginAt: Date | null): string;
    generateEmailConfirmationToken(userId: string, isEmailConfirmed: boolean): string;
    verify(token: string): { sub: string; sid?: string };
    verifyPasswordResetToken(token: string, passwordHash: string, lastLoginAt: Date | null): { sub: string };
    verifyEmailConfirmationToken(token: string, isEmailConfirmed: boolean): { sub: string };
    decode(token: string): { sub: string; sid?: string };
}

export class JsonWebTokenProvider implements ITokenProvider {
    generate(userId: string, sessionId?: string): string {
        const payload = sessionId ? { sub: userId, sid: sessionId } : { sub: userId };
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

    verify(token: string): { sub: string; sid?: string } {
        const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
        return decoded as { sub: string; sid?: string };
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

# File: src\common\jobs\tests\session-cleanup.job.spec.ts

```typescript
import { InMemoryLoginAttemptsRepository } from '@/modules/authentication/tests/repositories/in-memory-login-attempts.repository';
import { InMemoryRefreshTokensRepository } from '@/modules/authentication/tests/repositories/in-memory-refresh-tokens.repository';
import { InMemoryTrustedDevicesRepository } from '@/modules/authentication/tests/repositories/in-memory-trusted-devices.repository';
import { describe, expect, it, vi } from 'vitest';
import { runSessionCleanup } from '../session-cleanup.job';

vi.mock('@/common/utils/logger', () => ({
    logger: { info: vi.fn(), error: vi.fn() },
}));

describe('[UNIT TEST]: Session Cleanup Job', () => {
    it('deve remover refresh tokens, login_attempts e trusted_devices expirados/revogados antigos mantendo os válidos', async () => {
        const refreshTokenRepository = new InMemoryRefreshTokensRepository();
        const loginAttemptsRepository = new InMemoryLoginAttemptsRepository();
        const trustedDevicesRepository = new InMemoryTrustedDevicesRepository();

        const now = new Date();
        const expiredDate = new Date(now.getTime() - 60_000);
        const futureDate = new Date(now.getTime() + 60_000 * 60);
        const oldDate = new Date(now.getTime() - 100 * 24 * 60 * 60 * 1000);

        await refreshTokenRepository.create('user-1', 'expired-hash', expiredDate, '1.1.1.1', null, null, null, null, null);
        await refreshTokenRepository.create('user-1', 'valid-hash', futureDate, '1.1.1.1', null, null, null, null, null);
        await refreshTokenRepository.create('user-1', 'old-revoked-hash', futureDate, '1.1.1.1', null, null, null, null, null);
        refreshTokenRepository.items[2].revokedAt = oldDate;

        await loginAttemptsRepository.generateAttempt('fail', '1.1.1.1', null, null, null, null, null, 'a@b.com', 'user-1');
        loginAttemptsRepository.items[0].createdAt = oldDate;
        await loginAttemptsRepository.generateAttempt('success', '1.1.1.1', null, null, null, null, null, 'a@b.com', 'user-1');

        await trustedDevicesRepository.create({
            userId: 'user-1',
            tokenHash: 'expired-device',
            expiresAt: expiredDate,
            ipAddress: '1.1.1.1',
            browser: 'Chrome',
            os: 'Windows',
            deviceType: 'desktop',
        });
        await trustedDevicesRepository.create({
            userId: 'user-1',
            tokenHash: 'valid-device',
            expiresAt: futureDate,
            ipAddress: '1.1.1.1',
            browser: 'Chrome',
            os: 'Windows',
            deviceType: 'desktop',
        });

        const result = await runSessionCleanup({
            refreshTokenRepository,
            loginAttemptsRepository,
            trustedDevicesRepository,
            revokedTokenRetentionDays: 7,
            loginAttemptsRetentionDays: 90,
        });

        expect(result).toEqual({ deletedRefreshTokens: 2, deletedLoginAttempts: 1, deletedTrustedDevices: 1 });
        expect(refreshTokenRepository.items).toHaveLength(1);
        expect(refreshTokenRepository.items[0].hashedToken).toBe('valid-hash');
        expect(loginAttemptsRepository.items).toHaveLength(1);
        expect(trustedDevicesRepository.items).toHaveLength(1);
        expect(trustedDevicesRepository.items[0].tokenHash).toBe('valid-device');
    });
});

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

# File: src\common\utils\tests\hash-token.spec.ts

```typescript
import { describe, expect, it } from 'vitest';
import { hashToken } from '../hash-token';

describe('[UNIT TEST]: Util - Hash Token', () => {
    it('deve converter uma string limpa em um hash hexadecimal seguro (SHA-256)', () => {
        const rawToken = 'my-random-string-token';
        const result = hashToken(rawToken);

        expect(typeof result).toBe('string');
        // SHA-256 sempre gera uma string hexadecimal de 64 caracteres
        expect(result).toMatch(/^[a-f0-9]{64}$/);
    });

    it('deve ser determinístico (a mesma string sempre gera o mesmo hash)', () => {
        const rawToken = 'my-deterministic-token';
        expect(hashToken(rawToken)).toBe(hashToken(rawToken));
    });

    it('deve gerar hashes completamente diferentes para strings diferentes', () => {
        const hash1 = hashToken('token-1');
        const hash2 = hashToken('token-2');

        expect(hash1).not.toBe(hash2);
    });
});

```

# File: src\common\utils\tests\sanitize-body.spec.ts

```typescript
import { describe, expect, it } from 'vitest';
import { sanitizeBody } from '../sanitize-body';

describe('[UNIT TEST]: Util - Sanitize Body', () => {
    it('deve retornar o mesmo valor se a entrada não for um objeto ou array', () => {
        expect(sanitizeBody('simples string')).toBe('simples string');
        expect(sanitizeBody(123)).toBe(123);
        expect(sanitizeBody(null)).toBeNull();
        expect(sanitizeBody(undefined)).toBeUndefined();
    });

    it('deve retornar o objeto intacto se não houver propriedades sensíveis', () => {
        const payload = { name: 'John Doe', age: 30, isAdmin: true };
        const result = sanitizeBody(payload);

        expect(result).toEqual(payload);
    });

    it('deve substituir o valor de propriedades sensíveis e PII (LGPD) no primeiro nível por [REDACTED]', () => {
        const payload = {
            email: 'test@example.com',
            firstName: 'João',
            lastName: 'Silva',
            cpf: '123.456.789-00',
            phone: '11999999999',
            password: 'secretPassword123!',
            token: 'eyJhbGci...',
            role: 'member',
        };

        const result = sanitizeBody(payload);

        expect(result).toEqual({
            email: '[REDACTED]',
            firstName: '[REDACTED]',
            lastName: '[REDACTED]',
            cpf: '[REDACTED]',
            phone: '[REDACTED]',
            password: '[REDACTED]',
            token: '[REDACTED]',
            role: 'member',
        });
    });

    it('deve aplicar a sanitização recursivamente em objetos profundamente aninhados', () => {
        const payload = {
            user: {
                id: 1,
                passwordConfirmation: 'secretPassword123!',
                settings: { theme: 'dark', resetPasswordToken: 'xyz123' },
            },
        };

        const result = sanitizeBody(payload);

        expect(result).toEqual({
            user: {
                id: 1,
                passwordConfirmation: '[REDACTED]',
                settings: { theme: 'dark', resetPasswordToken: '[REDACTED]' },
            },
        });
    });

    it('deve aplicar a sanitização dentro de estruturas de array iterando corretamente', () => {
        const payload = [
            { id: 1, currentPassword: 'p1' },
            { id: 2, newPassword: 'p2' },
        ];

        const result = sanitizeBody(payload);

        expect(result).toEqual([
            { id: 1, currentPassword: '[REDACTED]' },
            { id: 2, newPassword: '[REDACTED]' },
        ]);
    });

    it('deve redigir o campo oldPassword (nome real usado em changePasswordUserSchema, não currentPassword)', () => {
        const payload = { oldPassword: 'senha-antiga-123', newPassword: 'senha-nova-456' };
        const result = sanitizeBody(payload);

        expect(result).toEqual({ oldPassword: '[REDACTED]', newPassword: '[REDACTED]' });
    });
});

```

# File: src\common\utils\tests\set-refresh-token-cookie.spec.ts

```typescript
import { env } from '@/env';
import { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { clearRefreshTokenCookie, setRefreshTokenCookie } from '../set-refresh-token-cookie';

describe('[UNIT TEST]: Util - Set Refresh Token Cookie', () => {
    it('deve injetar o cookie no objeto de Response com todas as bandeiras de segurança', () => {
        const mockRes = {
            cookie: vi.fn(),
        } as unknown as Response;

        const token = 'super-secure-refresh-token';
        const expiresAt = new Date('2026-12-31T00:00:00.000Z');

        setRefreshTokenCookie(mockRes, token, expiresAt);

        expect(mockRes.cookie).toHaveBeenCalledWith('refreshToken', token, {
            httpOnly: true,
            secure: env.NODE_ENV === 'production' || env.COOKIE_SAME_SITE === 'none',
            sameSite: env.COOKIE_SAME_SITE,
            expires: expiresAt,
            path: env.AUTH_ROUTE_PREFIX,
        });
    });

    it('deve criar um session cookie (sem propriedade expires) quando expiresAt não for informado (rememberMe = false)', () => {
        const mockRes = {
            cookie: vi.fn(),
        } as unknown as Response;

        setRefreshTokenCookie(mockRes, 'ephemeral-refresh-token');

        expect(mockRes.cookie).toHaveBeenCalledWith('refreshToken', 'ephemeral-refresh-token', {
            httpOnly: true,
            secure: env.NODE_ENV === 'production' || env.COOKIE_SAME_SITE === 'none',
            sameSite: env.COOKIE_SAME_SITE,
            path: env.AUTH_ROUTE_PREFIX,
        });
        const cookieOptions = (mockRes.cookie as ReturnType<typeof vi.fn>).mock.calls[0][2];
        expect(cookieOptions).not.toHaveProperty('expires');
    });

    it('deve forçar secure: true quando COOKIE_SAME_SITE for "none" e repassar as mesmas opções no clearRefreshTokenCookie', () => {
        const originalSameSite = env.COOKIE_SAME_SITE;
        (env as { COOKIE_SAME_SITE: 'strict' | 'lax' | 'none' }).COOKIE_SAME_SITE = 'none';

        try {
            const mockRes = {
                cookie: vi.fn(),
                clearCookie: vi.fn(),
            } as unknown as Response;

            const expiresAt = new Date('2026-12-31T00:00:00.000Z');
            setRefreshTokenCookie(mockRes, 'token', expiresAt);
            clearRefreshTokenCookie(mockRes);

            expect(mockRes.cookie).toHaveBeenCalledWith('refreshToken', 'token', {
                httpOnly: true,
                secure: true,
                sameSite: 'none',
                expires: expiresAt,
                path: env.AUTH_ROUTE_PREFIX,
            });
            expect(mockRes.clearCookie).toHaveBeenCalledWith('refreshToken', {
                httpOnly: true,
                secure: true,
                sameSite: 'none',
                path: env.AUTH_ROUTE_PREFIX,
            });
        } finally {
            (env as { COOKIE_SAME_SITE: 'strict' | 'lax' | 'none' }).COOKIE_SAME_SITE = originalSameSite;
        }
    });
});

```

# File: src\common\utils\tests\simulate-hash-delay.spec.ts

```typescript
import { IHashProvider } from '@/common/infra/providers/hash.provider';
import { env } from '@/env';
import { describe, expect, it, vi } from 'vitest';
import { simulateHashDelay } from '../simulate-hash-delay';

describe('[UNIT TEST]: Util - Simulate Hash Delay', () => {
    it('deve chamar o método hash do provider passando o DUMMY_HASH do ambiente', async () => {
        // Cria um provedor mockado
        const mockHashProvider: IHashProvider = {
            hash: vi.fn().mockResolvedValue('hashed-string-fake'),
            compare: vi.fn(),
        };

        await simulateHashDelay(mockHashProvider);

        // Garante que o método custoso de CPU foi chamado para absorver o tempo
        expect(mockHashProvider.hash).toHaveBeenCalledOnce();
        expect(mockHashProvider.hash).toHaveBeenCalledWith(env.DUMMY_HASH);
    });
});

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

const envSchema = z.object({
    // Configurações do Servidor
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    SERVER_PORT: z.coerce.number().default(3333),
    TRUST_PROXY_HOPS: z.coerce.number().default(0),
    FRONTEND_URL: z.url('A URL do frontend deve ser uma URL válida'),
    LOG_LEVEL: z.enum(['info', 'trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
    SENTRY_DSN: z.url().optional(),
    SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0, 'Deve ser no mínimo 0').max(1, 'Deve ser no máximo 1').optional(), // Sem valor definido, o app.ts decide o default certo por ambiente / (baixo em produção pra economizar quota, alto em dev/test pra ver tudo).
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

        // TODO: Chamar futuro Provedor de E-mail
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

        // Gera o token de acesso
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
        await this.userSessionRevocationProvider.revokeAllTokens(userId);

        if (keepCurrentSession && currentRefreshToken) {
            // Mantém apenas o Refresh Token atual vivo no banco
            const hashedToken = hashToken(currentRefreshToken);
            await this.refreshTokenRepository.revokeAllTokensByUser(userId, hashedToken);
            await this.trustedDevicesRepository.revokeAllByUser(userId, currentTrustedDeviceToken ? hashToken(currentTrustedDeviceToken) : undefined);
            const keptSession = await this.refreshTokenRepository.findByTokenHash(hashedToken);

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

# File: src\modules\authentication\tests\authentication.controller.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from '@/common/exceptions/AppError';
import { logger } from '@/common/utils/logger';
import { TRUSTED_DEVICE_COOKIE_NAME } from '@/common/utils/set-trusted-device-cookie';
import { env } from '@/env';
import { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthenticationController } from '../authentication.controller';
import { AuthenticationService } from '../authentication.service';

vi.mock('@/common/utils/logger', () => ({
    logger: {
        warn: vi.fn(),
        error: vi.fn(),
        info: vi.fn(),
    },
}));

describe('[UNIT TEST]: Módulo de Autenticação - Controller', () => {
    let authenticationController: AuthenticationController;
    let mockAuthService: any;

    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;

    beforeEach(() => {
        mockAuthService = {
            loginUser: vi.fn(),
            verifyTwoFactorLogin: vi.fn(),
            refresh: vi.fn(),
            revokeByRawToken: vi.fn(),
            createResetPassword: vi.fn(),
            resetPassword: vi.fn(),
            changeAuthenticatedUserPassword: vi.fn(),
            revokeSessionsService: vi.fn(),
        };

        authenticationController = new AuthenticationController(mockAuthService as AuthenticationService);

        mockReq = {
            body: {},
            cookies: {},
            headers: {},
            ip: '192.168.0.1',
            socket: { remoteAddress: '192.168.0.1' } as any,
            user: { id: 'user-123' } as any,
        };

        mockRes = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn(),
            send: vi.fn(),
            cookie: vi.fn(),
            clearCookie: vi.fn(),
        };
    });

    describe('[method]: #loginUser', () => {
        it('deve extrair e-mail, senha, ip, user-agent e cookie trustedDevice da request e repassar ao service', async () => {
            mockReq.body = { email: 'john@example.com', password: '123' };
            mockReq.headers = { 'user-agent': 'Mozilla/5.0' };
            mockReq.cookies = { [TRUSTED_DEVICE_COOKIE_NAME]: 'trusted-cookie-value' };

            const fakeExpiresAt = new Date();
            mockAuthService.loginUser.mockResolvedValue({
                requiresTwoFactor: false,
                user: { id: 'user-123', email: 'john@example.com' },
                accessToken: 'access-token',
                refreshToken: 'refresh-token',
                refreshTokenExpiresAt: fakeExpiresAt,
            });

            await authenticationController.loginUser(mockReq as Request, mockRes as Response);

            expect(mockAuthService.loginUser).toHaveBeenCalledWith(
                { email: 'john@example.com', password: '123', rememberMe: undefined },
                '192.168.0.1',
                'Mozilla/5.0',
                'trusted-cookie-value',
            );
            expect(mockRes.cookie).toHaveBeenCalledWith('refreshToken', 'refresh-token', expect.objectContaining({ expires: fakeExpiresAt }));
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({
                user: { id: 'user-123', email: 'john@example.com' },
                accessToken: 'access-token',
            });
        });

        it('deve retornar requiresTwoFactor e challengeToken sem emitir cookie quando 2FA for exigido', async () => {
            mockReq.body = { email: 'john@example.com', password: '123', rememberMe: true };

            mockAuthService.loginUser.mockResolvedValue({
                requiresTwoFactor: true,
                challengeToken: 'challenge-token-abc',
            });

            await authenticationController.loginUser(mockReq as Request, mockRes as Response);

            expect(mockRes.cookie).not.toHaveBeenCalled();
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({
                requiresTwoFactor: true,
                challengeToken: 'challenge-token-abc',
            });
        });

        it('deve emitir session cookie (sem expires) quando rememberMe for false (isPersistent = false)', async () => {
            mockReq.body = { email: 'john@example.com', password: '123', rememberMe: false };

            mockAuthService.loginUser.mockResolvedValue({
                requiresTwoFactor: false,
                user: { id: 'user-123', email: 'john@example.com' },
                accessToken: 'access-token',
                refreshToken: 'ephemeral-token',
                refreshTokenExpiresAt: new Date(),
                isPersistent: false,
            });

            await authenticationController.loginUser(mockReq as Request, mockRes as Response);

            expect(mockAuthService.loginUser).toHaveBeenCalledWith({ email: 'john@example.com', password: '123', rememberMe: false }, '192.168.0.1', 'unknown', undefined);
            const cookieOptions = (mockRes.cookie as ReturnType<typeof vi.fn>).mock.calls[0][2];
            expect(cookieOptions).not.toHaveProperty('expires');
        });

        it('deve usar fallbacks (0.0.0.0 e unknown) quando ip e user-agent não estiverem disponíveis na request', async () => {
            mockReq = {
                body: { email: 'john@example.com', password: '123' },
                headers: {},
                socket: {} as any,
            };

            mockAuthService.loginUser.mockResolvedValue({
                requiresTwoFactor: false,
                user: {},
                accessToken: 'access-token',
                refreshToken: 'refresh-token',
                refreshTokenExpiresAt: new Date(),
            });

            await authenticationController.loginUser(mockReq as Request, mockRes as Response);

            expect(mockAuthService.loginUser).toHaveBeenCalledWith(expect.anything(), '0.0.0.0', 'unknown', undefined);
        });
    });

    describe('[method]: #verifyTwoFactorLogin', () => {
        it('deve concluir login 2FA, emitir cookie refreshToken e retornar user e accessToken sem trustedDevice', async () => {
            mockReq.body = { challengeToken: 'challenge-123', code: '123456', trustDevice: false };
            mockReq.headers = { 'user-agent': 'Mozilla/5.0' };

            const fakeExpiresAt = new Date();
            mockAuthService.verifyTwoFactorLogin.mockResolvedValue({
                user: { id: 'user-123', email: 'john@example.com' },
                accessToken: 'access-after-2fa',
                refreshToken: 'refresh-after-2fa',
                refreshTokenExpiresAt: fakeExpiresAt,
                isPersistent: true,
            });

            await authenticationController.verifyTwoFactorLogin(mockReq as Request, mockRes as Response);

            expect(mockAuthService.verifyTwoFactorLogin).toHaveBeenCalledWith(mockReq.body, '192.168.0.1', 'Mozilla/5.0');
            expect(mockRes.cookie).toHaveBeenCalledTimes(1);
            expect(mockRes.cookie).toHaveBeenCalledWith('refreshToken', 'refresh-after-2fa', expect.objectContaining({ expires: fakeExpiresAt }));
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({
                user: { id: 'user-123', email: 'john@example.com' },
                accessToken: 'access-after-2fa',
            });
        });

        it('deve emitir também o cookie trustedDevice quando trustDevice for confirmado pelo service', async () => {
            mockReq.body = { challengeToken: 'challenge-123', code: '123456', trustDevice: true };

            const refreshExp = new Date('2026-12-20T00:00:00.000Z');
            const trustedExp = new Date('2027-01-10T00:00:00.000Z');
            mockAuthService.verifyTwoFactorLogin.mockResolvedValue({
                user: { id: 'user-123', email: 'john@example.com' },
                accessToken: 'access-after-2fa',
                refreshToken: 'refresh-after-2fa',
                refreshTokenExpiresAt: refreshExp,
                isPersistent: true,
                trustedDeviceToken: 'trusted-raw-token',
                trustedDeviceExpiresAt: trustedExp,
            });

            await authenticationController.verifyTwoFactorLogin(mockReq as Request, mockRes as Response);

            expect(mockRes.cookie).toHaveBeenCalledTimes(2);
            expect(mockRes.cookie).toHaveBeenCalledWith('refreshToken', 'refresh-after-2fa', expect.objectContaining({ expires: refreshExp }));
            expect(mockRes.cookie).toHaveBeenCalledWith(
                TRUSTED_DEVICE_COOKIE_NAME,
                'trusted-raw-token',
                expect.objectContaining({
                    httpOnly: true,
                    sameSite: env.COOKIE_SAME_SITE,
                    path: env.AUTH_ROUTE_PREFIX,
                    expires: trustedExp,
                }),
            );
            expect(mockRes.status).toHaveBeenCalledWith(200);
        });

        it('deve emitir session cookie para refreshToken quando isPersistent for false', async () => {
            mockReq.body = { challengeToken: 'challenge-123', code: '123456', trustDevice: false };

            mockAuthService.verifyTwoFactorLogin.mockResolvedValue({
                user: { id: 'user-123' },
                accessToken: 'access-ephemeral',
                refreshToken: 'refresh-ephemeral',
                refreshTokenExpiresAt: new Date(),
                isPersistent: false,
            });

            await authenticationController.verifyTwoFactorLogin(mockReq as Request, mockRes as Response);

            const cookieOptions = (mockRes.cookie as ReturnType<typeof vi.fn>).mock.calls[0][2];
            expect(cookieOptions).not.toHaveProperty('expires');
        });
    });

    describe('[method]: #refreshToken', () => {
        it('deve lançar AppError 401 se o cookie de refreshToken não for enviado', async () => {
            mockReq.cookies = {};

            await expect(authenticationController.refreshToken(mockReq as Request, mockRes as Response)).rejects.toMatchObject({
                statusCode: 401,
                message: 'Refresh token não encontrado.',
            });
        });

        it('deve renovar o token e injetar o novo cookie de refresh token na resposta quando a rotação ocorrer', async () => {
            mockReq.cookies = { refreshToken: 'old-refresh-token' };
            mockReq.headers = { 'user-agent': 'Postman' };

            const fakeExpiresAt = new Date();
            mockAuthService.refresh.mockResolvedValue({
                accessToken: 'new-access-token',
                refreshToken: 'new-refresh-token',
                expiresAt: fakeExpiresAt,
            });

            await authenticationController.refreshToken(mockReq as Request, mockRes as Response);

            expect(mockAuthService.refresh).toHaveBeenCalledWith('old-refresh-token', '192.168.0.1', 'Postman');
            expect(mockRes.cookie).toHaveBeenCalledWith('refreshToken', 'new-refresh-token', expect.objectContaining({ expires: fakeExpiresAt }));
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({ accessToken: 'new-access-token' });
        });

        it('deve preservar o session cookie (sem expires) na rotação quando isPersistent for false', async () => {
            mockReq.cookies = { refreshToken: 'ephemeral-old-token' };

            mockAuthService.refresh.mockResolvedValue({
                accessToken: 'new-access-token',
                refreshToken: 'ephemeral-new-token',
                expiresAt: new Date(),
                isPersistent: false,
            });

            await authenticationController.refreshToken(mockReq as Request, mockRes as Response);

            const cookieOptions = (mockRes.cookie as ReturnType<typeof vi.fn>).mock.calls[0][2];
            expect(cookieOptions).not.toHaveProperty('expires');
        });

        it('não deve mexer no cookie existente caso esteja dentro do grace period (refreshToken e expiresAt null)', async () => {
            mockReq.cookies = { refreshToken: 'current-refresh-token' };

            mockAuthService.refresh.mockResolvedValue({
                accessToken: 'new-access-token',
                refreshToken: null,
                expiresAt: null,
            });

            await authenticationController.refreshToken(mockReq as Request, mockRes as Response);

            expect(mockRes.cookie).not.toHaveBeenCalled();
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({ accessToken: 'new-access-token' });
        });
    });

    describe('[method]: #logout', () => {
        it('deve revogar o token, limpar o cookie e retornar 204 com sucesso', async () => {
            mockReq.cookies = { refreshToken: 'token-to-revoke' };

            await authenticationController.logout(mockReq as Request, mockRes as Response);

            expect(mockAuthService.revokeByRawToken).toHaveBeenCalledWith('token-to-revoke', 'user-123');
            expect(mockRes.clearCookie).toHaveBeenCalledWith('refreshToken', {
                httpOnly: true,
                secure: env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: env.AUTH_ROUTE_PREFIX,
            });
            expect(mockRes.status).toHaveBeenCalledWith(204);
            expect(mockRes.send).toHaveBeenCalled();
        });

        it('não deve chamar revokeByRawToken quando o cookie refreshToken não estiver presente', async () => {
            mockReq.cookies = {};

            await authenticationController.logout(mockReq as Request, mockRes as Response);

            expect(mockAuthService.revokeByRawToken).not.toHaveBeenCalled();
            expect(mockRes.clearCookie).toHaveBeenCalledWith('refreshToken', {
                httpOnly: true,
                secure: env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: env.AUTH_ROUTE_PREFIX,
            });
            expect(mockRes.status).toHaveBeenCalledWith(204);
        });

        it('deve silenciar o erro caso a revogação falhe, registrar no logger e continuar o logout forçado', async () => {
            mockReq.cookies = { refreshToken: 'invalid-token' };

            mockAuthService.revokeByRawToken.mockRejectedValue(new AppError('Token inválido'));
            const spyLogger = vi.spyOn(logger, 'warn');

            await authenticationController.logout(mockReq as Request, mockRes as Response);

            expect(spyLogger).toHaveBeenCalledWith(expect.any(Object), 'Falha ao revogar refresh token durante logout');
            expect(mockRes.clearCookie).toHaveBeenCalledWith('refreshToken', {
                httpOnly: true,
                secure: env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: env.AUTH_ROUTE_PREFIX,
            });
            expect(mockRes.status).toHaveBeenCalledWith(204);
            expect(mockRes.send).toHaveBeenCalled();
        });
    });

    describe('[method]: #forgotPassword', () => {
        it('deve repassar o email para o service e retornar status 200', async () => {
            mockReq.body = { email: 'john@example.com' };

            await authenticationController.forgotPassword(mockReq as Request, mockRes as Response);

            expect(mockAuthService.createResetPassword).toHaveBeenCalledWith('john@example.com');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.send).toHaveBeenCalled();
        });
    });

    describe('[method]: #resetPassword', () => {
        it('deve repassar o token de reset e a nova senha e retornar status 200', async () => {
            mockReq.body = { resetPasswordToken: 'reset-token-123', password: 'NewPassword@123' };

            await authenticationController.resetPassword(mockReq as Request, mockRes as Response);

            expect(mockAuthService.resetPassword).toHaveBeenCalledWith('reset-token-123', 'NewPassword@123');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({ message: 'Operação realizada com sucesso.' });
        });
    });

    describe('[method]: #changeAuthenticatedUserPassword', () => {
        it('deve extrair userId, refreshToken e trustedDevice e passar as senhas para alteração', async () => {
            mockReq.user = { id: 'user-777' };
            mockReq.cookies = { refreshToken: 'current-session-token', [TRUSTED_DEVICE_COOKIE_NAME]: 'current-trusted-cookie' };
            mockReq.body = { oldPassword: 'OldPass@123', newPassword: 'NewPass@123' };

            const fakeResponse = { user: { id: 'user-777' }, accessToken: 'new-access' };
            mockAuthService.changeAuthenticatedUserPassword.mockResolvedValue(fakeResponse);

            await authenticationController.changeAuthenticatedUserPassword(mockReq as Request, mockRes as Response);

            expect(mockAuthService.changeAuthenticatedUserPassword).toHaveBeenCalledWith(
                'user-777',
                'NewPass@123',
                'current-session-token',
                'OldPass@123',
                'current-trusted-cookie',
            );
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(fakeResponse);
        });
    });

    describe('[method]: #revokeAllUserTokens', () => {
        it('deve limpar os cookies refreshToken e trustedDevice e informar logout global se accessToken retornar nulo', async () => {
            mockReq.user = { id: 'user-888' };
            mockReq.body = { keepCurrentSession: false };

            mockAuthService.revokeSessionsService.mockResolvedValue({ accessToken: null });

            await authenticationController.revokeAllUserTokens(mockReq as Request, mockRes as Response);

            expect(mockAuthService.revokeSessionsService).toHaveBeenCalledWith('user-888', false, undefined, undefined);
            expect(mockRes.clearCookie).toHaveBeenCalledWith('refreshToken', {
                httpOnly: true,
                secure: env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: env.AUTH_ROUTE_PREFIX,
            });
            expect(mockRes.clearCookie).toHaveBeenCalledWith(TRUSTED_DEVICE_COOKIE_NAME, {
                httpOnly: true,
                secure: env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: env.AUTH_ROUTE_PREFIX,
            });
            expect(mockRes.json).toHaveBeenCalledWith({ message: 'Você foi desconectado de todos os dispositivos.' });
        });

        it('deve preservar os cookies e devolver novo acesso se keepCurrentSession for verdadeiro', async () => {
            mockReq.user = { id: 'user-888' };
            mockReq.body = { keepCurrentSession: true };
            mockReq.cookies = { refreshToken: 'my-current-token', [TRUSTED_DEVICE_COOKIE_NAME]: 'my-trusted-token' };

            mockAuthService.revokeSessionsService.mockResolvedValue({ accessToken: 'new-access-token' });

            await authenticationController.revokeAllUserTokens(mockReq as Request, mockRes as Response);

            expect(mockAuthService.revokeSessionsService).toHaveBeenCalledWith('user-888', true, 'my-current-token', 'my-trusted-token');
            expect(mockRes.clearCookie).not.toHaveBeenCalled();
            expect(mockRes.json).toHaveBeenCalledWith({
                message: 'Todos os outros dispositivos foram desconectados. Sua sessão atual foi mantida.',
                accessToken: 'new-access-token',
            });
        });
    });
});

```

# File: src\modules\authentication\tests\authentication.provider.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { IRedisCache, UserSessionsRevocationProvider } from '@/modules/authentication/providers/authentication.provider';
import { InMemoryRefreshTokensRepository } from '@/modules/authentication/tests/repositories/in-memory-refresh-tokens.repository';
import { InMemoryUsersRepository } from '@/modules/users/tests/repositories/in-memory-users.repository';
import { User } from '@/modules/users/types/users.types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

class InMemoryRedisCache implements IRedisCache {
    private readonly store = new Map<string, string>();

    public shouldThrowOnGet = false;
    public shouldThrowOnSet = false;
    public shouldThrowOnDel = false;

    async get(key: string): Promise<string | null> {
        if (this.shouldThrowOnGet) throw new Error('Redis indisponível (simulado)');
        return this.store.get(key) ?? null;
    }

    async set(key: string, value: string): Promise<'OK' | null> {
        if (this.shouldThrowOnSet) throw new Error('Redis indisponível (simulado)');
        this.store.set(key, value);
        return 'OK';
    }

    async del(key: string): Promise<number> {
        if (this.shouldThrowOnDel) throw new Error('Redis indisponível (simulado)');
        const existed = this.store.has(key);
        this.store.delete(key);
        return existed ? 1 : 0;
    }

    public has(key: string): boolean {
        return this.store.has(key);
    }

    public seed(key: string, value: string): void {
        this.store.set(key, value);
    }
}

function buildUser(overrides: Partial<User> = {}): User {
    return {
        id: 'user-1',
        firstName: 'John',
        lastName: 'Doe',
        phone: null,
        email: 'john@example.com',
        passwordHash: 'hash',
        isEmailConfirmed: true,
        isSuperUser: false,
        totpSecret: null,
        isTwoFactorEnabled: false,
        tokensRevokedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastLoginAt: null,
        ...overrides,
    };
}

describe('[UNIT TEST]: UserSessionsRevocationProvider', () => {
    let userRepository: InMemoryUsersRepository;
    let refreshTokenRepository: InMemoryRefreshTokensRepository;
    let cache: InMemoryRedisCache;

    let service: UserSessionsRevocationProvider;

    beforeEach(() => {
        userRepository = new InMemoryUsersRepository();
        refreshTokenRepository = new InMemoryRefreshTokensRepository();
        cache = new InMemoryRedisCache();

        service = new UserSessionsRevocationProvider(userRepository, cache, refreshTokenRepository);
    });

    describe('[method]: #getRevokedAt', () => {
        it('deve retornar do cache (cache hit) sem consultar o repositório, convertendo o timestamp de volta pra Date', async () => {
            const revokedDate = new Date('2026-03-10T12:00:00.000Z');
            cache.seed('tokens-revoked-at:user-1', revokedDate.getTime().toString());
            const spyRepo = vi.spyOn(userRepository, 'getTokensRevokedAt');

            const result = await service.getRevokedAt('user-1');

            expect(result).toEqual(revokedDate);
            expect(spyRepo).not.toHaveBeenCalled();
        });

        it('deve retornar null quando o cache tem a string literal "null" (usuário nunca revogado)', async () => {
            cache.seed('tokens-revoked-at:user-1', 'null');
            const spyRepo = vi.spyOn(userRepository, 'getTokensRevokedAt');

            const result = await service.getRevokedAt('user-1');

            expect(result).toBeNull();
            expect(spyRepo).not.toHaveBeenCalled();
        });

        it('deve consultar o repositório e gravar no cache quando houver cache miss', async () => {
            const revokedDate = new Date('2026-03-10T12:00:00.000Z');
            const user = buildUser({ id: 'user-1', tokensRevokedAt: revokedDate });
            await userRepository.create({ ...user, passwordHash: user.passwordHash } as any);
            vi.spyOn(userRepository, 'getTokensRevokedAt').mockResolvedValue(revokedDate);

            const result = await service.getRevokedAt('user-1');

            expect(result).toEqual(revokedDate);
            expect(cache.has('tokens-revoked-at:user-1')).toBe(true);
        });

        it('deve gravar "null" no cache (não a ausência da chave) quando o usuário nunca teve sessões revogadas', async () => {
            vi.spyOn(userRepository, 'getTokensRevokedAt').mockResolvedValue(null);

            const result = await service.getRevokedAt('user-1');

            expect(result).toBeNull();
            expect(cache.has('tokens-revoked-at:user-1')).toBe(true);
        });

        it('deve cair para o repositório (fail-open) quando o Redis falha na leitura', async () => {
            const revokedDate = new Date('2026-03-10T12:00:00.000Z');
            vi.spyOn(userRepository, 'getTokensRevokedAt').mockResolvedValue(revokedDate);
            cache.shouldThrowOnGet = true;

            await expect(service.getRevokedAt('user-1')).resolves.toEqual(revokedDate);
        });

        it('não deve lançar erro (fail-open) quando o Redis falha ao gravar no cache', async () => {
            const revokedDate = new Date('2026-03-10T12:00:00.000Z');
            vi.spyOn(userRepository, 'getTokensRevokedAt').mockResolvedValue(revokedDate);
            cache.shouldThrowOnSet = true;

            await expect(service.getRevokedAt('user-1')).resolves.toEqual(revokedDate);
        });
    });

    describe('[method]: #revokeAllTokens', () => {
        it('deve persistir o momento da revogação no banco de dados', async () => {
            const spySetRevoked = vi.spyOn(userRepository, 'setTokensRevokedAt');

            await service.revokeAllTokens('user-1');

            expect(spySetRevoked).toHaveBeenCalledWith('user-1', expect.any(Date));
        });

        it('deve apagar a chave do cache para refletir a revogação imediatamente (não esperar o TTL)', async () => {
            cache.seed('tokens-revoked-at:user-1', 'null');

            await service.revokeAllTokens('user-1');

            expect(cache.has('tokens-revoked-at:user-1')).toBe(false);
        });

        it('não deve lançar erro (fail-open) quando o Redis falha ao apagar a chave — a revogação no banco já é o suficiente', async () => {
            cache.shouldThrowOnDel = true;
            const spySetRevoked = vi.spyOn(userRepository, 'setTokensRevokedAt');

            await expect(service.revokeAllTokens('user-1')).resolves.toBeUndefined();
            expect(spySetRevoked).toHaveBeenCalled();
        });
    });

    describe('[methods]: #revokeSession & #isSessionRevoked', () => {
        it('deve marcar uma sessão específica como revogada no Redis e detectá-la em isSessionRevoked', async () => {
            await service.revokeSession('session-123');

            await expect(service.isSessionRevoked('session-123')).resolves.toBe(true);
        });

        it('deve fazer fallback para o repositório de refresh tokens caso o Redis esteja fora do ar', async () => {
            const sessionId = await refreshTokenRepository.create(
                'user-1',
                'hashed-1',
                new Date(Date.now() + 60_000),
                '127.0.0.1',
                null,
                null,
                null,
                null,
                null,
            );
            await refreshTokenRepository.revokeToken(sessionId, undefined, true);

            cache.shouldThrowOnGet = true;
            await expect(service.isSessionRevoked(sessionId)).resolves.toBe(true);
        });
    });
});

```

# File: src\modules\authentication\tests\authentication.schemas.spec.ts

```typescript
import { describe, expect, it } from 'vitest';
import {
    authenticateUserSchema,
    changePasswordUserSchema,
    forgotPasswordSchema,
    logoutAllDevicesSchema,
    refreshTokenSchema,
    resetPasswordSchema,
} from '../schemas/authentication.schemas';

describe('[UNIT TEST]: Módulo de Autenticação - Schemas', () => {
    describe('[schema]: authenticateUserSchema', () => {
        it('deve formatar o e-mail (trim e lowercase) e validar dados corretos', () => {
            const payload = {
                email: '   JOHN.DOE@EXAMPLE.COM   ',
                password: 'password123',
            };

            const result = authenticateUserSchema.safeParse(payload);

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.email).toBe('john.doe@example.com');
                expect(result.data.rememberMe).toBe(true);
            }
        });

        it('deve aceitar rememberMe: false quando informado explicitamente', () => {
            const result = authenticateUserSchema.safeParse({
                email: 'john.doe@example.com',
                password: 'password123',
                rememberMe: false,
            });

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.rememberMe).toBe(false);
            }
        });

        it('deve retornar erro se o e-mail for inválido', () => {
            const payload = { email: 'invalid-email', password: '123' };
            const result = authenticateUserSchema.safeParse(payload);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('Formato de e-mail inválido');
            }
        });

        it('deve retornar erro se a senha estiver vazia', () => {
            const payload = { email: 'test@example.com', password: '' };
            const result = authenticateUserSchema.safeParse(payload);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('A senha é obrigatória');
            }
        });
    });

    describe('[schema]: forgotPasswordSchema', () => {
        it('deve retornar erro se o formato do e-mail for inválido', () => {
            const result = forgotPasswordSchema.safeParse({ email: 'ghost.com' });

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('Formato de e-mail inválido');
            }
        });

        it('deve ser válido e formatar o e-mail corretamente', () => {
            const result = forgotPasswordSchema.safeParse({ email: '  TEST@EXAMPLE.COM ' });

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.email).toBe('test@example.com');
            }
        });
    });

    describe('[schema]: refreshTokenSchema', () => {
        it('deve retornar a mensagem de erro customizada caso o token não seja informado', () => {
            const result = refreshTokenSchema.safeParse({});

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('O refresh token é obrigatório.');
            }
        });
    });

    describe('[schema]: resetPasswordSchema', () => {
        const validPayload = {
            resetPasswordToken: 'header.payload.signature',
            password: 'NewPassword@123',
            passwordConfirmation: 'NewPassword@123',
        };

        it('deve retornar erro se o token não tiver formato de JWT válido', () => {
            const result = resetPasswordSchema.safeParse({ ...validPayload, resetPasswordToken: 'token invalido com espacos' });

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('Token com formato inválido');
            }
        });

        it('deve retornar erro se a senha não atender aos requisitos (mínimo, maiúscula, especial)', () => {
            // Sem especial e sem maiúscula
            const result = resetPasswordSchema.safeParse({ ...validPayload, password: 'password123', passwordConfirmation: 'password123' });

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('A senha deve conter pelo menos uma letra maiúscula'); // Bate na primeira regex que falhar
            }
        });

        it('deve retornar erro se as senhas não coincidirem (refine validation)', () => {
            const result = resetPasswordSchema.safeParse({ ...validPayload, passwordConfirmation: 'DifferentPass@123' });

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('As senhas não coincidem');
                expect(result.error.issues[0].path[0]).toBe('passwordConfirmation');
            }
        });

        it('deve passar se todos os requisitos forem atendidos', () => {
            const result = resetPasswordSchema.safeParse(validPayload);
            expect(result.success).toBe(true);
        });
    });

    describe('[schema]: changePasswordUserSchema', () => {
        const validPayload = {
            oldPassword: 'OldPassword@123',
            newPassword: 'NewPassword@123',
            passwordConfirmation: 'NewPassword@123',
        };

        it('deve retornar erro se a nova senha e a confirmação não coincidirem', () => {
            const result = changePasswordUserSchema.safeParse({ ...validPayload, passwordConfirmation: 'Oops@123' });

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('As senhas não coincidem');
            }
        });

        it('deve retornar erro se a nova senha for igual à senha atual', () => {
            const result = changePasswordUserSchema.safeParse({
                oldPassword: 'SamePassword@123',
                newPassword: 'SamePassword@123',
                passwordConfirmation: 'SamePassword@123',
            });

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('A nova senha não pode ser igual à senha atual');
                expect(result.error.issues[0].path[0]).toBe('newPassword');
            }
        });

        it('deve passar quando as senhas antigas e novas forem diferentes, e a confirmação bater', () => {
            const result = changePasswordUserSchema.safeParse(validPayload);
            expect(result.success).toBe(true);
        });
    });

    describe('[schema]: logoutAllDevicesSchema', () => {
        it('deve assumir keepCurrentSession como false quando não informado (default value)', () => {
            const result = logoutAllDevicesSchema.safeParse({});

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.keepCurrentSession).toBe(false);
            }
        });

        it('deve aceitar true ou false corretamente', () => {
            const result = logoutAllDevicesSchema.safeParse({ keepCurrentSession: true });

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.keepCurrentSession).toBe(true);
            }
        });

        it('deve rejeitar se for passado um tipo diferente de boolean', () => {
            const result = logoutAllDevicesSchema.safeParse({ keepCurrentSession: 'true' });

            expect(result.success).toBe(false);
        });
    });
});

```

# File: src\modules\authentication\tests\authentication.service.spec.ts

```typescript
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

```

# File: src\modules\authentication\tests\repositories\in-memory-login-attempts.repository.ts

```typescript
import { ILoginAttemptsRepository } from '../../repositories/login-attempts.repository';
import { LoginAttempt } from '../../types/authentication.types';

export class InMemoryLoginAttemptsRepository implements ILoginAttemptsRepository {
    // ---------------------------------------------------------
    // Estrutura auxiliar pública para verificarmos os testes
    // ---------------------------------------------------------
    public items: LoginAttempt[] = [];

    // ---------------------------------------------------------
    // Implementação da Interface
    // ---------------------------------------------------------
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
        // Criamos o objeto simulando o retorno do banco de dados
        const newAttempt: LoginAttempt = {
            id: `attempt-${Math.random().toString(36).substring(2, 9)}`,
            status,
            ipAddress,
            city,
            region,
            country,
            os,
            deviceType,
            browser: null,
            email: email ?? null,
            userId: userId ?? null,
            createdAt: new Date(),
        };

        // Salvamos no nosso "banco de dados" em memória
        this.items.push(newAttempt);

        return newAttempt;
    }

    async findByUserId(userId: string, page: number, limit: number): Promise<{ attempts: LoginAttempt[]; total: number }> {
        const userAttempts = this.items.filter((a) => a.userId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        const offset = (page - 1) * limit;

        return {
            attempts: userAttempts.slice(offset, offset + limit),
            total: userAttempts.length,
        };
    }

    async anonymizeByUser(userId: string, email?: string): Promise<void> {
        this.items = this.items.map((attempt) => {
            const matchesUser = attempt.userId === userId;
            const matchesEmail = Boolean(email && attempt.email === email);
            if (!matchesUser && !matchesEmail) {
                return attempt;
            }

            return {
                ...attempt,
                userId: null,
                email: null,
                ipAddress: '0.0.0.0',
                city: null,
                region: null,
                country: null,
                browser: null,
                os: null,
                deviceType: null,
            };
        });
    }

    async deleteOlderThan(beforeDate: Date): Promise<number> {
        const beforeCount = this.items.length;
        this.items = this.items.filter((a) => a.createdAt >= beforeDate);
        return beforeCount - this.items.length;
    }
}

```

# File: src\modules\authentication\tests\repositories\in-memory-refresh-tokens.repository.ts

```typescript
import { TransactionClient } from '@/database';
import { IRefreshTokensRepository } from '../../repositories/refresh-tokens.repository';
import { RefreshToken } from '../../types/authentication.types';

export class InMemoryRefreshTokensRepository implements IRefreshTokensRepository {
    // ---------------------------------------------------------
    // Estrutura auxiliar pública para popular os dados nos testes
    // ---------------------------------------------------------
    public items: RefreshToken[] = [];
    private txQueue: Promise<unknown> = Promise.resolve();

    // ---------------------------------------------------------
    // Implementação da Interface
    // ---------------------------------------------------------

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
        _db?: TransactionClient,
        isPersistent = true,
    ): Promise<string> {
        const newToken: RefreshToken = {
            id: `rt-${Math.random().toString(36).substring(2, 9)}`,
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
            browser: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        this.items.push(newToken);
        return newToken.id;
    }

    async findById(id: string): Promise<RefreshToken | null> {
        return this.items.find((token) => token.id === id) || null;
    }

    async findByTokenHash(hashedToken: string): Promise<RefreshToken | null> {
        return this.items.find((token) => token.hashedToken === hashedToken) || null;
    }

    async findActiveByUserId(userId: string): Promise<RefreshToken[]> {
        const now = new Date();
        return this.items
            .filter((token) => token.userId === userId && token.revokedAt === null && token.expiresAt > now)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }

    async revokeToken(id: string, _db?: TransactionClient, expireImmediately = false): Promise<boolean> {
        const tokenIndex = this.items.findIndex((token) => token.id === id && token.revokedAt === null);

        if (tokenIndex === -1) {
            return false;
        }

        const now = new Date();
        this.items[tokenIndex].revokedAt = now;
        this.items[tokenIndex].updatedAt = now;
        if (expireImmediately) {
            this.items[tokenIndex].expiresAt = new Date(now.getTime() - 1);
        }
        return true;
    }

    async revokeAllTokensByUser(userId: string, exceptHashedToken?: string, _db?: TransactionClient): Promise<void> {
        const now = new Date();

        for (let i = 0; i < this.items.length; i++) {
            const token = this.items[i];

            // Aplica exatamente a mesma regra: Pertence ao usuário e ainda não foi revogado (revokedAt IS NULL)
            if (token.userId === userId && token.revokedAt === null) {
                // Se o token for a exceção, pula a iteração
                if (exceptHashedToken && token.hashedToken === exceptHashedToken) {
                    continue;
                }

                this.items[i].revokedAt = now;
                this.items[i].updatedAt = now;
            }
        }
    }

    async deleteExpiredOrOldRevoked(revokedBeforeDate: Date): Promise<number> {
        const now = new Date();
        const beforeCount = this.items.length;
        this.items = this.items.filter((token) => {
            const isExpired = token.expiresAt < now;
            const isOldRevoked = token.revokedAt !== null && token.revokedAt < revokedBeforeDate;
            return !isExpired && !isOldRevoked;
        });
        return beforeCount - this.items.length;
    }

    async findByTokenHashForUpdate(hashedToken: string, _db: TransactionClient): Promise<RefreshToken | null> {
        return this.findByTokenHash(hashedToken);
    }

    async transaction<T>(fn: (db: TransactionClient) => Promise<T>): Promise<T> {
        // Serializa transações em memória para espelhar o lock FOR UPDATE do PostgreSQL nos testes de concorrência
        const run = this.txQueue.then(() => fn({} as TransactionClient));
        this.txQueue = run.catch(() => undefined);
        return run;
    }
}

```

# File: src\modules\authentication\tests\repositories\in-memory-trusted-devices.repository.ts

```typescript
import { randomUUID } from 'node:crypto';
import { CreateTrustedDeviceInput, ITrustedDevicesRepository } from '../../repositories/trusted-devices.repository';
import { TrustedDevice } from '../../types/authentication.types';

export class InMemoryTrustedDevicesRepository implements ITrustedDevicesRepository {
    public items: TrustedDevice[] = [];

    async create(data: CreateTrustedDeviceInput): Promise<TrustedDevice> {
        const now = new Date();
        const device: TrustedDevice = {
            id: randomUUID(),
            userId: data.userId,
            tokenHash: data.tokenHash,
            expiresAt: data.expiresAt,
            revokedAt: null,
            lastUsedAt: now,
            ipAddress: data.ipAddress,
            browser: data.browser,
            os: data.os,
            deviceType: data.deviceType,
            createdAt: now,
        };
        this.items.push(device);
        return device;
    }

    async findValidByTokenHash(userId: string, tokenHash: string): Promise<TrustedDevice | null> {
        const now = new Date();
        return this.items.find((item) => item.userId === userId && item.tokenHash === tokenHash && item.revokedAt === null && item.expiresAt > now) || null;
    }

    async touchLastUsed(id: string): Promise<void> {
        const item = this.items.find((d) => d.id === id);
        if (item) item.lastUsedAt = new Date();
    }

    async findActiveByUserId(userId: string): Promise<TrustedDevice[]> {
        const now = new Date();
        return this.items.filter((item) => item.userId === userId && item.revokedAt === null && item.expiresAt > now).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }

    async revokeById(userId: string, deviceId: string): Promise<TrustedDevice | null> {
        const item = this.items.find((d) => d.id === deviceId && d.userId === userId && d.revokedAt === null);
        if (!item) return null;
        item.revokedAt = new Date();
        return item;
    }

    async revokeAllByUser(userId: string, exceptTokenHash?: string): Promise<void> {
        const now = new Date();
        for (const item of this.items) {
            if (item.userId === userId && item.revokedAt === null && item.tokenHash !== exceptTokenHash) {
                item.revokedAt = now;
            }
        }
    }

    async deleteExpiredOrOldRevoked(revokedBeforeDate: Date): Promise<number> {
        const now = new Date();
        const before = this.items.length;
        this.items = this.items.filter((item) => {
            const isExpired = item.expiresAt < now;
            const isOldRevoked = item.revokedAt !== null && item.revokedAt < revokedBeforeDate;
            return !isExpired && !isOldRevoked;
        });
        return before - this.items.length;
    }
}

```

# File: src\modules\authentication\tests\repositories\in-memory-user-backup-codes.repository.ts

```typescript
import { TransactionClient } from '@/database';
import { randomUUID } from 'node:crypto';
import { IUserBackupCodesRepository } from '../../repositories/user-backup-codes.repository';
import { UserBackupCode } from '../../types/authentication.types';

export class InMemoryUserBackupCodesRepository implements IUserBackupCodesRepository {
    public items: UserBackupCode[] = [];

    async replaceForUser(userId: string, codeHashes: string[], _db?: TransactionClient): Promise<void> {
        this.items = this.items.filter((item) => item.userId !== userId);
        const now = new Date();
        for (const codeHash of codeHashes) {
            this.items.push({
                id: randomUUID(),
                userId,
                codeHash,
                usedAt: null,
                createdAt: now,
            });
        }
    }

    async consumeByHash(userId: string, codeHash: string): Promise<boolean> {
        const match = this.items.find((item) => item.userId === userId && item.codeHash === codeHash && item.usedAt === null);
        if (!match) return false;
        match.usedAt = new Date();
        return true;
    }

    async countRemaining(userId: string): Promise<number> {
        return this.items.filter((item) => item.userId === userId && item.usedAt === null).length;
    }

    async deleteAllByUser(userId: string, _db?: TransactionClient): Promise<void> {
        this.items = this.items.filter((item) => item.userId !== userId);
    }
}

```

# File: src\modules\authentication\tests\two-factor-state.provider.spec.ts

```typescript
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ITwoFactorRedisClient, TwoFactorStateProvider } from '../providers/two-factor-state.provider';

vi.mock('@/common/utils/logger', () => ({
    logger: {
        error: vi.fn(),
        warn: vi.fn(),
    },
}));

class FakeTwoFactorRedis implements ITwoFactorRedisClient {
    public store = new Map<string, string>();
    public ttls = new Map<string, number>();
    public failAll = false;

    async get(key: string): Promise<string | null> {
        if (this.failAll) throw new Error('Redis down');
        return this.store.get(key) ?? null;
    }

    async set(key: string, value: string, _mode: 'EX', seconds: number, nx?: 'NX'): Promise<'OK' | null> {
        if (this.failAll) throw new Error('Redis down');
        if (nx === 'NX' && this.store.has(key)) {
            return null;
        }
        this.store.set(key, value);
        this.ttls.set(key, seconds);
        return 'OK';
    }

    async del(key: string): Promise<number> {
        if (this.failAll) throw new Error('Redis down');
        const had = this.store.delete(key);
        this.ttls.delete(key);
        return had ? 1 : 0;
    }

    async incr(key: string): Promise<number> {
        if (this.failAll) throw new Error('Redis down');
        const next = Number(this.store.get(key) ?? '0') + 1;
        this.store.set(key, String(next));
        return next;
    }

    async expire(key: string, seconds: number): Promise<number> {
        if (this.failAll) throw new Error('Redis down');
        if (!this.store.has(key)) return 0;
        this.ttls.set(key, seconds);
        return 1;
    }
}

describe('[UNIT TEST]: TwoFactorStateProvider', () => {
    let redis: FakeTwoFactorRedis;
    let provider: TwoFactorStateProvider;

    beforeEach(() => {
        redis = new FakeTwoFactorRedis();
        provider = new TwoFactorStateProvider(redis);
    });

    it('deve incrementar tentativas atomicamente, definir TTL na 1ª tentativa e consumir o challenge apenas uma vez', async () => {
        await provider.saveLoginChallenge('hash-1', { userId: 'u-1', rememberMe: true, createdAt: 1000 }, 300);

        expect(await provider.incrementChallengeAttempts('hash-1', 300)).toBe(1);
        expect(redis.ttls.get('2fa-challenge-attempts:hash-1')).toBe(300);
        expect(await provider.incrementChallengeAttempts('hash-1', 300)).toBe(2);

        expect(await provider.consumeLoginChallenge('hash-1')).toBe(true);
        expect(await provider.consumeLoginChallenge('hash-1')).toBe(false);
        expect(await provider.getLoginChallenge('hash-1')).toBeNull();
    });

    it('tryMarkTotpCounterUsed: deve aceitar apenas a 1ª marcação (SET NX) e rejeitar replays subsequentes', async () => {
        expect(await provider.tryMarkTotpCounterUsed('u-1', 55000)).toBe(true);
        expect(await provider.tryMarkTotpCounterUsed('u-1', 55000)).toBe(false);
        expect(await provider.tryMarkTotpCounterUsed('u-1', 55001)).toBe(true);
    });

    it('FAIL-CLOSED (503): deve lançar AppError 503 quando o Redis falhar em operações de setup ou challenge', async () => {
        redis.failAll = true;

        await expect(provider.savePendingSetup('u-1', 'enc', 600)).rejects.toMatchObject({ statusCode: 503 });
        await expect(provider.getPendingSetup('u-1')).rejects.toMatchObject({ statusCode: 503 });
        await expect(provider.saveLoginChallenge('h-1', { userId: 'u-1', rememberMe: true, createdAt: 1 }, 300)).rejects.toMatchObject({ statusCode: 503 });
        await expect(provider.getLoginChallenge('h-1')).rejects.toMatchObject({ statusCode: 503 });
        await expect(provider.incrementChallengeAttempts('h-1', 300)).rejects.toMatchObject({ statusCode: 503 });
        await expect(provider.consumeLoginChallenge('h-1')).rejects.toMatchObject({ statusCode: 503 });
    });

    it('FAIL-OPEN: deve permitir seguir em tryMarkTotpCounterUsed caso o Redis esteja indisponível', async () => {
        redis.failAll = true;

        await expect(provider.tryMarkTotpCounterUsed('u-1', 55000)).resolves.toBe(true);
    });
});

```

# File: src\modules\authentication\tests\two-factor.controller.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { TRUSTED_DEVICE_COOKIE_NAME } from '@/common/utils/set-trusted-device-cookie';
import { env } from '@/env';
import { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TwoFactorController } from '../two-factor.controller';
import { TwoFactorService } from '../two-factor.service';

describe('[UNIT TEST]: TwoFactorController', () => {
    let mockService: { [K in keyof TwoFactorService]: ReturnType<typeof vi.fn> };
    let controller: TwoFactorController;
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;

    beforeEach(() => {
        mockService = {
            getStatus: vi.fn(),
            setup: vi.fn(),
            confirm: vi.fn(),
            disable: vi.fn(),
            regenerateBackupCodes: vi.fn(),
            listTrustedDevices: vi.fn(),
            revokeTrustedDevice: vi.fn(),
            revokeAllTrustedDevices: vi.fn(),
        };

        controller = new TwoFactorController(mockService as unknown as TwoFactorService);

        mockReq = {
            user: { id: 'user-1' } as any,
            body: {},
            params: {},
            cookies: {},
        };

        mockRes = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis(),
            send: vi.fn().mockReturnThis(),
            clearCookie: vi.fn().mockReturnThis(),
        };
    });

    it('status: deve retornar 200 com o status do 2FA do usuário autenticado', async () => {
        const fakeStatus = { isTwoFactorEnabled: true, remainingBackupCodes: 8, trustedDevicesCount: 1 };
        mockService.getStatus.mockResolvedValue(fakeStatus);

        await controller.status(mockReq as Request, mockRes as Response);

        expect(mockService.getStatus).toHaveBeenCalledWith('user-1');
        expect(mockRes.status).toHaveBeenCalledWith(200);
        expect(mockRes.json).toHaveBeenCalledWith(fakeStatus);
    });

    it('disable: deve desativar 2FA, limpar cookie trustedDevice e retornar 204', async () => {
        mockReq.body = { password: 'Password@123' };
        mockService.disable.mockResolvedValue(undefined);

        await controller.disable(mockReq as Request, mockRes as Response);

        expect(mockService.disable).toHaveBeenCalledWith('user-1', 'Password@123');
        expect(mockRes.clearCookie).toHaveBeenCalledWith(TRUSTED_DEVICE_COOKIE_NAME, expect.objectContaining({ path: env.AUTH_ROUTE_PREFIX }));
        expect(mockRes.status).toHaveBeenCalledWith(204);
        expect(mockRes.send).toHaveBeenCalled();
    });

    it('listTrustedDevices: deve repassar o cookie trustedDevice atual para marcar isCurrent', async () => {
        mockReq.cookies = { [TRUSTED_DEVICE_COOKIE_NAME]: 'raw-cookie-token' };
        mockService.listTrustedDevices.mockResolvedValue([{ id: 'dev-1', isCurrent: true }]);

        await controller.listTrustedDevices(mockReq as Request, mockRes as Response);

        expect(mockService.listTrustedDevices).toHaveBeenCalledWith('user-1', 'raw-cookie-token');
        expect(mockRes.status).toHaveBeenCalledWith(200);
        expect(mockRes.json).toHaveBeenCalledWith({ devices: [{ id: 'dev-1', isCurrent: true }] });
    });

    it('revokeTrustedDevice: deve limpar o cookie quando o dispositivo revogado for o atual', async () => {
        mockReq.params = { id: 'dev-current' };
        mockReq.cookies = { [TRUSTED_DEVICE_COOKIE_NAME]: 'raw-cookie-token' };
        mockService.revokeTrustedDevice.mockResolvedValue({ isCurrentDevice: true });

        await controller.revokeTrustedDevice(mockReq as Request, mockRes as Response);

        expect(mockService.revokeTrustedDevice).toHaveBeenCalledWith('user-1', 'dev-current', 'raw-cookie-token');
        expect(mockRes.clearCookie).toHaveBeenCalledWith(TRUSTED_DEVICE_COOKIE_NAME, expect.objectContaining({ path: env.AUTH_ROUTE_PREFIX }));
        expect(mockRes.status).toHaveBeenCalledWith(204);
    });

    it('revokeTrustedDevice: não deve limpar o cookie quando o dispositivo revogado for outro', async () => {
        mockReq.params = { id: 'dev-other' };
        mockReq.cookies = { [TRUSTED_DEVICE_COOKIE_NAME]: 'raw-cookie-token' };
        mockService.revokeTrustedDevice.mockResolvedValue({ isCurrentDevice: false });

        await controller.revokeTrustedDevice(mockReq as Request, mockRes as Response);

        expect(mockRes.clearCookie).not.toHaveBeenCalled();
        expect(mockRes.status).toHaveBeenCalledWith(204);
    });

    it('revokeAllTrustedDevices: deve revogar todos os dispositivos, limpar cookie e retornar 204', async () => {
        mockService.revokeAllTrustedDevices.mockResolvedValue(undefined);

        await controller.revokeAllTrustedDevices(mockReq as Request, mockRes as Response);

        expect(mockService.revokeAllTrustedDevices).toHaveBeenCalledWith('user-1');
        expect(mockRes.clearCookie).toHaveBeenCalledWith(TRUSTED_DEVICE_COOKIE_NAME, expect.objectContaining({ path: env.AUTH_ROUTE_PREFIX }));
        expect(mockRes.status).toHaveBeenCalledWith(204);
    });
});

```

# File: src\modules\authentication\tests\two-factor.schemas.spec.ts

```typescript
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

```

# File: src\modules\authentication\tests\two-factor.service.spec.ts

```typescript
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
consentsRoutes.get('/users/:id', authMiddleware, authorize(['users:show']), validateParamsMiddleware(idParamSchema), consentsController.listByUser);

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

# File: src\modules\consents\tests\consents.controller.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConsentsController } from '../consents.controller';
import { ConsentsService } from '../consents.service';

describe('[UNIT TEST]: Módulo de Consentimentos - Controller', () => {
    let consentsController: ConsentsController;
    let mockConsentsService: any;
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;

    beforeEach(() => {
        mockConsentsService = {
            getMyConsents: vi.fn(),
            registerConsent: vi.fn(),
            revokeMyConsent: vi.fn(),
            getUserConsents: vi.fn(),
        };

        consentsController = new ConsentsController(mockConsentsService as ConsentsService);

        mockReq = {
            params: {},
            body: {},
            headers: { 'user-agent': 'Vitest/1.0' },
            ip: '203.0.113.42',
            user: { id: 'user-123' } as any,
        };

        mockRes = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn(),
        };
    });

    it('#listMine deve retornar 200 com consentimentos ativos e histórico do usuário logado', async () => {
        const fakeOverview = { active: [], history: [] };
        mockConsentsService.getMyConsents.mockResolvedValue(fakeOverview);

        await consentsController.listMine(mockReq as Request, mockRes as Response);

        expect(mockConsentsService.getMyConsents).toHaveBeenCalledWith('user-123');
        expect(mockRes.status).toHaveBeenCalledWith(200);
        expect(mockRes.json).toHaveBeenCalledWith(fakeOverview);
    });

    it('#register deve extrair IP e User-Agent e retornar 201 com o consentimento registrado', async () => {
        mockReq.body = { type: 'privacy_policy', version: 'v1.0' };
        const fakeConsent = { id: 'consent-1', type: 'privacy_policy', version: 'v1.0' };
        mockConsentsService.registerConsent.mockResolvedValue(fakeConsent);

        await consentsController.register(mockReq as Request, mockRes as Response);

        expect(mockConsentsService.registerConsent).toHaveBeenCalledWith('user-123', mockReq.body, '203.0.113.42', 'Vitest/1.0');
        expect(mockRes.status).toHaveBeenCalledWith(201);
        expect(mockRes.json).toHaveBeenCalledWith(fakeConsent);
    });

    it('#revoke deve extrair o tipo da rota e retornar 200 com o registro revogado', async () => {
        mockReq.params = { type: 'marketing' };
        const fakeRevoked = { id: 'consent-2', type: 'marketing', revokedAt: new Date() };
        mockConsentsService.revokeMyConsent.mockResolvedValue(fakeRevoked);

        await consentsController.revoke(mockReq as Request, mockRes as Response);

        expect(mockConsentsService.revokeMyConsent).toHaveBeenCalledWith('user-123', 'marketing');
        expect(mockRes.status).toHaveBeenCalledWith(200);
        expect(mockRes.json).toHaveBeenCalledWith(fakeRevoked);
    });

    it('#listByUser deve retornar 200 com os consentimentos do usuário informado em :id', async () => {
        mockReq.params = { id: 'target-user-999' };
        const fakeOverview = { active: [{ id: 'c1' }], history: [{ id: 'c1' }] };
        mockConsentsService.getUserConsents.mockResolvedValue(fakeOverview);

        await consentsController.listByUser(mockReq as Request, mockRes as Response);

        expect(mockConsentsService.getUserConsents).toHaveBeenCalledWith('target-user-999');
        expect(mockRes.status).toHaveBeenCalledWith(200);
        expect(mockRes.json).toHaveBeenCalledWith(fakeOverview);
    });
});

```

# File: src\modules\consents\tests\consents.schemas.spec.ts

```typescript
import { describe, expect, it } from 'vitest';
import { consentTypeParamSchema, registerConsentSchema } from '../schemas/consents.schemas';

describe('[UNIT TEST]: Módulo de Consentimentos - Schemas', () => {
    describe('registerConsentSchema', () => {
        it('deve validar payload válido e fazer trim na versão', () => {
            const parsed = registerConsentSchema.parse({
                type: 'privacy_policy',
                version: '  v1.2.0  ',
            });

            expect(parsed).toEqual({
                type: 'privacy_policy',
                version: 'v1.2.0',
            });
        });

        it('deve rejeitar tipo de consentimento inválido', () => {
            const result = registerConsentSchema.safeParse({
                type: 'invalid_type',
                version: 'v1.0',
            });

            expect(result.success).toBe(false);
        });

        it('deve rejeitar versão vazia ou acima de 50 caracteres', () => {
            expect(registerConsentSchema.safeParse({ type: 'terms_of_service', version: '   ' }).success).toBe(false);
            expect(registerConsentSchema.safeParse({ type: 'terms_of_service', version: 'a'.repeat(51) }).success).toBe(false);
        });
    });

    describe('consentTypeParamSchema', () => {
        it('deve aceitar todos os tipos de consentimento suportados', () => {
            for (const type of ['terms_of_service', 'privacy_policy', 'marketing', 'data_processing']) {
                expect(consentTypeParamSchema.safeParse({ type }).success).toBe(true);
            }
        });

        it('deve rejeitar parâmetro de tipo desconhecido', () => {
            expect(consentTypeParamSchema.safeParse({ type: 'cookies_banner' }).success).toBe(false);
        });
    });
});

```

# File: src\modules\consents\tests\consents.service.spec.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { makeCreateUser } from '@/modules/users/tests/factories/users.factory';
import { InMemoryUsersRepository } from '@/modules/users/tests/repositories/in-memory-users.repository';
import { beforeEach, describe, expect, it } from 'vitest';
import { ConsentsService } from '../consents.service';
import { InMemoryConsentsRepository } from './repositories/in-memory-consents.repository';

describe('[UNIT TEST]: Módulo de Consentimentos - Service', () => {
    let consentsRepository: InMemoryConsentsRepository;
    let usersRepository: InMemoryUsersRepository;
    let consentsService: ConsentsService;

    beforeEach(() => {
        consentsRepository = new InMemoryConsentsRepository();
        usersRepository = new InMemoryUsersRepository();
        consentsService = new ConsentsService(consentsRepository, usersRepository);
    });

    describe('[method]: #registerConsent', () => {
        it('deve lançar AppError 404 quando o usuário não existir', async () => {
            await expect(
                consentsService.registerConsent('user-inexistente', { type: 'privacy_policy', version: 'v1.0' }, '203.0.113.10', 'Mozilla/5.0'),
            ).rejects.toBeInstanceOf(AppError);

            await expect(
                consentsService.registerConsent('user-inexistente', { type: 'privacy_policy', version: 'v1.0' }, '203.0.113.10', 'Mozilla/5.0'),
            ).rejects.toMatchObject({
                statusCode: 404,
                message: 'Usuário não encontrado.',
            });
        });

        it('deve registrar um novo consentimento com IP, User-Agent e versão', async () => {
            const user = await usersRepository.create(makeCreateUser());

            const consent = await consentsService.registerConsent(
                user.id,
                { type: 'terms_of_service', version: 'v1.0' },
                '203.0.113.10',
                'Mozilla/5.0 (Windows NT 10.0)',
            );

            expect(consent).toMatchObject({
                userId: user.id,
                type: 'terms_of_service',
                version: 'v1.0',
                ipAddress: '203.0.113.10',
                userAgent: 'Mozilla/5.0 (Windows NT 10.0)',
                revokedAt: null,
            });
            expect(consent.acceptedAt).toBeInstanceOf(Date);
        });

        it('deve ser idempotente quando o mesmo tipo e mesma versão já estiverem ativos', async () => {
            const user = await usersRepository.create(makeCreateUser());

            const first = await consentsService.registerConsent(user.id, { type: 'privacy_policy', version: 'v1.0' }, '203.0.113.10', 'Agent/1');
            const second = await consentsService.registerConsent(user.id, { type: 'privacy_policy', version: 'v1.0' }, '203.0.113.20', 'Agent/2');

            expect(second.id).toBe(first.id);
            expect(consentsRepository.items).toHaveLength(1);
        });

        it('deve revogar a versão anterior e preservar o histórico (LGPD Art. 8º) ao aceitar nova versão', async () => {
            const user = await usersRepository.create(makeCreateUser());

            const v1 = await consentsService.registerConsent(user.id, { type: 'privacy_policy', version: 'v1.0' }, '203.0.113.10', 'Agent/1');
            const v2 = await consentsService.registerConsent(user.id, { type: 'privacy_policy', version: 'v2.0' }, '203.0.113.20', 'Agent/2');

            expect(v2.id).not.toBe(v1.id);
            expect(v2.revokedAt).toBeNull();

            const overview = await consentsService.getMyConsents(user.id);
            expect(overview.active).toHaveLength(1);
            expect(overview.active[0].version).toBe('v2.0');
            expect(overview.history).toHaveLength(2);
            expect(overview.history.find((c) => c.id === v1.id)?.revokedAt).toBeInstanceOf(Date);
        });
    });

    describe('[method]: #revokeMyConsent', () => {
        it('deve revogar consentimento ativo mantendo o registro histórico (LGPD Art. 18, IX)', async () => {
            const user = await usersRepository.create(makeCreateUser());
            await consentsService.registerConsent(user.id, { type: 'marketing', version: 'v1.0' }, '203.0.113.10', 'Mozilla/5.0');

            const revoked = await consentsService.revokeMyConsent(user.id, 'marketing');

            expect(revoked.revokedAt).toBeInstanceOf(Date);

            const overview = await consentsService.getMyConsents(user.id);
            expect(overview.active).toHaveLength(0);
            expect(overview.history).toHaveLength(1);
        });

        it('deve lançar AppError 404 ao tentar revogar consentimento inexistente ou já revogado', async () => {
            const user = await usersRepository.create(makeCreateUser());

            await expect(consentsService.revokeMyConsent(user.id, 'marketing')).rejects.toMatchObject({
                statusCode: 404,
                message: 'Nenhum consentimento ativo encontrado para este tipo.',
            });
        });
    });

    describe('[method]: #getUserConsents', () => {
        it('deve permitir auditoria administrativa de consentimentos de um usuário existente e retornar 404 para inexistente', async () => {
            const user = await usersRepository.create(makeCreateUser());
            await consentsService.registerConsent(user.id, { type: 'data_processing', version: '2026.1' }, '203.0.113.15', 'Mozilla/5.0');

            const audit = await consentsService.getUserConsents(user.id);
            expect(audit.active).toHaveLength(1);
            expect(audit.history).toHaveLength(1);

            await expect(consentsService.getUserConsents('id-inexistente')).rejects.toMatchObject({
                statusCode: 404,
                message: 'Usuário não encontrado.',
            });
        });
    });
});

```

# File: src\modules\consents\tests\repositories\in-memory-consents.repository.ts

```typescript
import { randomUUID } from 'node:crypto';
import { IConsentsRepository } from '../../repositories/consents.repository';
import { ConsentType, GrantConsentInput, UserConsent } from '../../types/consents.types';

export class InMemoryConsentsRepository implements IConsentsRepository {
    public items: UserConsent[] = [];

    async grantConsent(data: GrantConsentInput): Promise<UserConsent> {
        const existingActive = this.items.find(
            (item) => item.userId === data.userId && item.type === data.type && item.revokedAt === null,
        );

        if (existingActive && existingActive.version === data.version) {
            return existingActive;
        }

        const now = new Date();

        if (existingActive) {
            for (const item of this.items) {
                if (item.userId === data.userId && item.type === data.type && item.revokedAt === null) {
                    item.revokedAt = now;
                }
            }
        }

        const created: UserConsent = {
            id: randomUUID(),
            userId: data.userId,
            type: data.type,
            version: data.version,
            ipAddress: data.ipAddress,
            userAgent: data.userAgent,
            acceptedAt: now,
            revokedAt: null,
        };

        this.items.push(created);
        return created;
    }

    async findActiveByUserId(userId: string): Promise<UserConsent[]> {
        return this.items
            .filter((item) => item.userId === userId && item.revokedAt === null)
            .sort((a, b) => b.acceptedAt.getTime() - a.acceptedAt.getTime());
    }

    async findAllByUserId(userId: string): Promise<UserConsent[]> {
        return this.items
            .filter((item) => item.userId === userId)
            .sort((a, b) => b.acceptedAt.getTime() - a.acceptedAt.getTime());
    }

    async revokeActiveByType(userId: string, type: ConsentType): Promise<UserConsent | null> {
        const active = this.items.find((item) => item.userId === userId && item.type === type && item.revokedAt === null);
        if (!active) {
            return null;
        }

        active.revokedAt = new Date();
        return active;
    }
}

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

        const department = await this.departmentsService.create(data);

        return res.status(201).json({ department });
    };

    update = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };
        const data = { ...req.body, updatedById: req.user.id };

        const department = await this.departmentsService.update(id, data);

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
import { authMiddleware, authorize } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { validateQueryMiddleware } from '@/common/http/middlewares/validate-query-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { Router } from 'express';
import { departmentsController } from './departments.composition';
import { departmentsCreateSchema, departmentsListQuerySchema, departmentsUpdateSchema } from './schemas/departments.schemas';

export const departmentsRoutes = Router();

departmentsRoutes.get('/', authMiddleware, authorize(['departments:show']), validateQueryMiddleware(departmentsListQuerySchema), departmentsController.list);
departmentsRoutes.get('/:id', authMiddleware, authorize(['departments:show']), validateParamsMiddleware(idParamSchema), departmentsController.show);
departmentsRoutes.post('/', authMiddleware, authorize(['departments:create']), validateDataMiddleware(departmentsCreateSchema), departmentsController.create);
departmentsRoutes.patch(
    '/:id',
    authMiddleware,
    authorize(['departments:update']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(departmentsUpdateSchema),
    departmentsController.update,
);
departmentsRoutes.delete('/:id', authMiddleware, authorize(['departments:delete']), validateParamsMiddleware(idParamSchema), departmentsController.delete);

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

    async create(data: CreateDepartmentDTO): Promise<DepartmentWithPermissions> {
        const department = await this.departmentsRepository.findByName(data.name);
        if (department) {
            throw new AppError('Já existe um departamento vinculado a esse nome.', 409);
        }

        // 🛡️ Valida se todas as permissões informadas realmente existem no banco
        if (data.permissions && data.permissions.length > 0) {
            const permissionsExist = await this.departmentsRepository.checkPermissionsExist(data.permissions);
            if (!permissionsExist) {
                throw new AppError('Um ou mais IDs de permissão informados são inválidos ou não existem.', 400);
            }
        }

        const createdDepartment = await this.departmentsRepository.create(data);
        if (!createdDepartment) {
            throw new AppError('Ocorreu algum problema durante a criação do departamento.', 500);
        }

        return createdDepartment;
    }

    async update(id: string, data: UpdateDepartmentDTO): Promise<DepartmentWithPermissions> {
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
            // 🛡️ Valida se as permissões enviadas existem antes de processar a comparação
            if (data.permissions.length > 0) {
                const permissionsExist = await this.departmentsRepository.checkPermissionsExist(data.permissions);
                if (!permissionsExist) {
                    throw new AppError('Um ou mais IDs de permissão informados são inválidos ou não existem.', 400);
                }
            }

            const currentPermissionIds = department.permissions?.map((p) => p.id) || [];
            const incomingIds = [...data.permissions].sort();
            const existingIds = [...currentPermissionIds].sort();

            hasPermissionChanges = JSON.stringify(incomingIds) !== JSON.stringify(existingIds);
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

# File: src\modules\departments\tests\departments.controller.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DepartmentsController } from '../departments.controller';
import { DepartmentsService } from '../departments.service';

describe('[UNIT TEST]: Módulo de Departamentos - Controller', () => {
    let departmentsController: DepartmentsController;

    let mockDepartmentsService: any;

    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;

    beforeEach(() => {
        mockDepartmentsService = {
            list: vi.fn(),
            show: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
        };

        departmentsController = new DepartmentsController(mockDepartmentsService as DepartmentsService);

        mockReq = {
            query: {},
            params: {},
            body: {},
            user: { id: '456-789' } as any,
        };

        mockRes = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn(),
        };
    });

    describe('[method]: #list', () => {
        it('deve repassar os parâmetros de paginação e filtros extraídos pelo Zod para o service', async () => {
            // Simulamos o objeto req.query JÁ tipado e convertido pelo middleware do Zod
            mockReq.query = { page: 2 as any, limit: 15 as any, name: 'TI' as any };
            mockDepartmentsService.list.mockResolvedValue({ departments: [], total: 0 });

            await departmentsController.list(mockReq as Request, mockRes as Response);

            // O service agora espera: page, limit, withPermissions (undefined), e o objeto de filtros
            expect(mockDepartmentsService.list).toHaveBeenCalledWith(2, 15, undefined, {
                name: 'TI',
                startDate: undefined,
                endDate: undefined,
            });
            expect(mockRes.status).toHaveBeenCalledWith(200);
        });
    });

    describe('[method]: #show', () => {
        it('deve converter id para um número, retornar status 200 e o corpo contendo o departamento achado', async () => {
            mockReq.params = { id: '123' };

            const fakeFoundedDepartment = { name: 'teste departamento', description: 'teste de descrição' };
            mockDepartmentsService.show.mockResolvedValue(fakeFoundedDepartment);

            await departmentsController.show(mockReq as Request, mockRes as Response);

            expect(mockDepartmentsService.show).toHaveBeenCalledWith('123');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({ department: fakeFoundedDepartment });
        });
    });

    describe('[method]: #create', () => {
        it('deve retornar status 201 e o corpo contendo o departamento criado', async () => {
            mockReq.params = { id: '123' };
            mockReq.body = { name: 'teste departamento', description: 'teste de descrição', createdById: '456-789' };

            const fakeFoundedDepartment = { id: '123', name: 'teste departamento', description: 'teste de descrição' };
            mockDepartmentsService.create.mockResolvedValue(fakeFoundedDepartment);

            await departmentsController.create(mockReq as Request, mockRes as Response);

            expect(mockDepartmentsService.create).toHaveBeenCalledWith(mockReq.body);
            expect(mockRes.status).toHaveBeenCalledWith(201);
            expect(mockRes.json).toHaveBeenCalledWith({ department: fakeFoundedDepartment });
        });
    });

    describe('[method]: #update', () => {
        it('deve retornar status 200 e o corpo contendo o departamento com os dados atualizados', async () => {
            mockReq.params = { id: '123-456' };
            mockReq.body = { name: 'teste departamento', description: 'teste de descrição' };

            const fakeFoundedDepartment = { id: '123-987', name: 'teste departamento 2', description: 'teste de descrição 2', updatedById: '456-789' };
            mockDepartmentsService.update.mockResolvedValue(fakeFoundedDepartment);

            await departmentsController.update(mockReq as Request, mockRes as Response);

            expect(mockDepartmentsService.update).toHaveBeenCalledWith('123-456', {
                ...mockReq.body,
                updatedById: '456-789',
            });
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({ department: fakeFoundedDepartment });
        });
    });

    describe('[method]: #delete', () => {
        it('deve retornar status 200 quando o departamento for deletado', async () => {
            mockReq.params = { id: '123' };

            await departmentsController.delete(mockReq as Request, mockRes as Response);

            expect(mockDepartmentsService.delete).toHaveBeenCalledWith('123');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({});
        });
    });
});

```

# File: src\modules\departments\tests\departments.schemas.spec.ts

```typescript
import { describe, expect, it } from 'vitest';
import { departmentsCreateSchema, departmentsUpdateSchema } from '../schemas/departments.schemas';

describe('[UNIT TEST]: Módulo de Departamentos - Schemas', () => {
    describe('[schema]: departmentsCreateSchema', () => {
        describe('[property]: name', () => {
            it('deve retornar erro se o campo nome não estiver presente', () => {
                const payload = {
                    description: 'testando descrição',
                };

                const result = departmentsCreateSchema.safeParse(payload);

                expect(result.success).toBe(false);

                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O nome do departamento é obrigatório.');
                }
            });

            it('deve retornar erro se o campo nome tiver menos de 2 caracteres', () => {
                const payload = {
                    name: 'a',
                };

                const result = departmentsCreateSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O nome do departamento deve ter no mínimo 2 caracteres.');
                }
            });

            it('deve retornar erro se o campo nome tiver mais de 100 caracteres', () => {
                const payload = {
                    name: 'a'.repeat(101),
                };

                const result = departmentsCreateSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O nome do departamento deve ter no máximo 100 caracteres.');
                }
            });

            it('deve conseguir ser validado informado apenas o nome do departamento', () => {
                const payload = {
                    name: 'teste de departamento',
                };

                const result = departmentsCreateSchema.safeParse(payload);

                expect(result.success).toBe(true);
            });
        });

        describe('[property]: description', () => {
            it('deve retornar erro se o campo description tiver mais de 100 caracteres', () => {
                const payload = {
                    name: 'teste de departamento',
                    description: 'a'.repeat(501),
                };

                const result2 = departmentsCreateSchema.safeParse(payload);

                expect(result2.success).toBe(false);
                if (!result2.success) {
                    expect(result2.error.issues[0].message).toBe('A descrição deve ter no máximo 500 caracteres.');
                }
            });
        });

        describe('[property]: permissions', () => {
            it('deve retornar erro se o permissions não for um array de string', () => {
                const payload = {
                    name: 'teste de departamento',
                    permissions: 'teste-asf',
                };

                const result = departmentsCreateSchema.safeParse(payload);

                expect(result.success).toBe(false);
            });

            it('deve retornar erro se o permissions não for um array com uuid válido', () => {
                const payload = {
                    name: 'teste de departamento',
                    permissions: ['1223'],
                };

                const result = departmentsCreateSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('Cada ID de permissão deve ser um UUID válido.');
                }
            });
        });
    });

    describe('[schema]: departmentsUpdateSchema', () => {
        it('deve ser válido se um objeto vazio for passado', () => {
            const result = departmentsUpdateSchema.safeParse({});

            expect(result.success).toBe(true);
        });

        describe('[property]: name', () => {
            it('deve retornar erro se o campo nome tiver menos de 2 caracteres', () => {
                const payload = {
                    name: 'a',
                };

                const result = departmentsUpdateSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O nome do departamento deve ter no mínimo 2 caracteres.');
                }
            });

            it('deve retornar erro se o campo nome de tiver mais de 100 caracteres', () => {
                const payload = {
                    name: 'a'.repeat(101),
                };

                const result = departmentsUpdateSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O nome do departamento deve ter no máximo 100 caracteres.');
                }
            });

            it('deve conseguir ser validado informado apenas o nome do departamento', () => {
                const payload = {
                    name: 'teste de departamento',
                };

                const result = departmentsUpdateSchema.safeParse(payload);

                expect(result.success).toBe(true);
            });
        });

        describe('[property]: description', () => {
            it('deve retornar erro se o description tiver mais de 500 caracteres', () => {
                const payload = {
                    name: 'teste de departamento',
                    description: 'a'.repeat(501),
                };

                const result2 = departmentsUpdateSchema.safeParse(payload);

                expect(result2.success).toBe(false);
                if (!result2.success) {
                    expect(result2.error.issues[0].message).toBe('A descrição deve ter no máximo 500 caracteres.');
                }
            });
        });

        describe('[property]: permissions', () => {
            it('deve retornar erro se o permissions não for um array de string', () => {
                const payload = {
                    name: 'teste de departamento',
                    permissions: 'teste-asf',
                };

                const result = departmentsUpdateSchema.safeParse(payload);

                expect(result.success).toBe(false);
            });

            it('deve retornar erro se o permissions não for um array com uuid válido', () => {
                const payload = {
                    name: 'teste de departamento',
                    permissions: ['1223'],
                };

                const result = departmentsUpdateSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('Cada ID de permissão deve ser um UUID válido.');
                }
            });
        });
    });
});

```

# File: src\modules\departments\tests\departments.service.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from '@/common/exceptions/AppError';
import { IUserPermissionsProvider } from '@/modules/user-access/providers/user-access.provider';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DepartmentsService } from '../departments.service';
import { UpdateDepartmentDTO } from '../types/departments.types';
import { InMemoryDepartmentsRepository } from './repositories/in-memory-departments.repository';

describe('[UNIT TEST]: Módulo de Departamentos - Service', () => {
    let departmentsRepository: InMemoryDepartmentsRepository;
    let mockUserPermissionsProvider: IUserPermissionsProvider;

    let departmentsService: DepartmentsService;

    beforeEach(() => {
        mockUserPermissionsProvider = {
            getPermissions: vi.fn(),
            invalidatePermissionsByDepartment: vi.fn(),
            invalidatePermissionsByPermission: vi.fn(),
            invalidatePermissions: vi.fn(),
            invalidatePermissionsForUsers: vi.fn(),
            getAffectedUserIdsByDepartment: vi.fn().mockResolvedValue([]),
            getAffectedUserIdsByPermission: vi.fn().mockResolvedValue([]),
        };

        departmentsRepository = new InMemoryDepartmentsRepository();
        departmentsService = new DepartmentsService(departmentsRepository, mockUserPermissionsProvider);
    });

    describe('[method]: #list', () => {
        it('deve retornar uma lista vazia e total 0 quando não houver departamentos cadastrados', async () => {
            const page = 1;
            const limit = 10;

            const result = await departmentsService.list(page, limit);

            expect(result.departments).toEqual([]);
            expect(result).toHaveProperty('meta.total');
            expect(result.meta.total).toBe(0);
        });

        it('deve paginar os departamentos corretamente respeitando o limite e o total de registros', async () => {
            const page = 1;
            const limit = 2;

            await departmentsRepository.create({ name: 'RH', description: 'Recursos Humanos' });
            await departmentsRepository.create({ name: 'TI', description: 'Tecnologia da Informação' });
            await departmentsRepository.create({ name: 'Financeiro', description: 'Área Financeira' });

            const result = await departmentsService.list(page, limit);

            expect(result.departments).toHaveLength(2);
            expect(result).toHaveProperty('meta.total');
            expect(result.meta.total).toBe(3);
        });

        it('deve retornar a página correta quando houver múltiplos registros e paginação avançada', async () => {
            const page = 2;
            const limit = 2;

            await departmentsRepository.create({ name: 'RH', description: 'Recursos Humanos' });
            await departmentsRepository.create({ name: 'TI', description: 'Tecnologia da Informação' });
            await departmentsRepository.create({ name: 'Financeiro', description: 'Área Financeira' });

            const result = await departmentsService.list(page, limit);

            expect(result.departments).toHaveLength(1);
            expect(result.departments[0].name).toBe('RH');
            expect(result).toHaveProperty('meta.total');
            expect(result.meta.total).toBe(3);
        });

        it('deve retornar os departamentos sem as permissões por padrão ou quando withPermissions for falso', async () => {
            await departmentsRepository.create({
                name: 'TI',
                description: 'Tecnologia',
                permissions: ['perm-1'],
            });

            const resultWithoutFlag = await departmentsService.list(1, 10);
            const resultWithFalseFlag = await departmentsService.list(1, 10, false);

            expect(resultWithoutFlag.departments[0]).not.toHaveProperty('permissions');
            expect(resultWithFalseFlag.departments[0]).not.toHaveProperty('permissions');
        });

        it('deve retornar os departamentos acompanhados de suas permissões quando withPermissions for verdadeiro', async () => {
            await departmentsRepository.create({
                name: 'TI',
                description: 'Tecnologia',
                permissions: ['perm-1'],
            });

            const result = await departmentsService.list(1, 10, true);

            expect(result.departments[0]).toHaveProperty('permissions');
            expect((result.departments[0] as any).permissions).toHaveLength(1);
            expect((result.departments[0] as any).permissions[0].id).toBe('perm-1');
        });

        it('deve filtrar os departamentos pelo nome ignorando maiúsculas e minúsculas', async () => {
            await departmentsRepository.create({ name: 'Recursos Humanos' });
            await departmentsRepository.create({ name: 'Tecnologia' });
            await departmentsRepository.create({ name: 'Tecnologia da Informação' });

            // Buscando por "tecno" (minúsculo)
            const result = await departmentsService.list(1, 10, false, { name: 'tecno' });

            expect(result.departments).toHaveLength(2); // TI e Tecnologia da Informação
            expect(result.meta.total).toBe(2);
        });

        it('deve filtrar os departamentos por intervalo de data de criação', async () => {
            vi.useFakeTimers();

            vi.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));
            await departmentsRepository.create({ name: 'RH' });

            vi.setSystemTime(new Date('2026-06-01T10:00:00.000Z'));
            await departmentsRepository.create({ name: 'TI' });

            vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
            await departmentsRepository.create({ name: 'Financeiro' });

            vi.useRealTimers();

            // Filtrando apenas os que foram criados de Fevereiro a Novembro de 2026
            const filters = {
                startDate: new Date('2026-02-01T00:00:00.000Z'),
                endDate: new Date('2026-11-30T23:59:59.000Z'),
            };

            const result = await departmentsService.list(1, 10, false, filters);

            expect(result.departments).toHaveLength(1);
            expect(result.departments[0].name).toBe('TI');
            expect(result.meta.total).toBe(1);
        });

        it('deve recalcular o totalPages corretamente quando um filtro é aplicado', async () => {
            await departmentsRepository.create({ name: 'TI Suporte' });
            await departmentsRepository.create({ name: 'TI Infraestrutura' });
            await departmentsRepository.create({ name: 'TI Desenvolvimento' });
            await departmentsRepository.create({ name: 'RH' });
            await departmentsRepository.create({ name: 'Financeiro' });

            // Buscando por "TI" com limite de 2 por página.
            // Como existem 3 "TI"s, o totalPages deve ser 2 (duas páginas para caber os 3 resultados).
            const result = await departmentsService.list(1, 2, false, { name: 'TI' });

            expect(result.meta.total).toBe(3);
            expect(result.meta.totalPages).toBe(2);
            expect(result.departments).toHaveLength(2); // Traz apenas 2 por causa do limite
        });
    });

    describe('[method]: #create', () => {
        it('deve lançar AppError 409 quando tentar criar um departamento com um nome já existente', async () => {
            await departmentsRepository.create({
                name: 'Tecnologia',
                description: 'Setor de TI',
            });

            const createDTO = {
                name: 'Tecnologia',
                description: 'Novo setor de TI',
            };

            await expect(departmentsService.create(createDTO)).rejects.toBeInstanceOf(AppError);
            await expect(departmentsService.create(createDTO)).rejects.toMatchObject({
                statusCode: 409,
                message: 'Já existe um departamento vinculado a esse nome.',
            });
        });

        it('deve lançar AppError 400 se alguma das permissões informadas não existir', async () => {
            // Populamos apenas uma permissão válida, deixando a outra ausente
            departmentsRepository.validPermissionIds = new Set(['perm-1']);

            const createDTO = {
                name: 'Financeiro',
                description: 'Setor Financeiro',
                permissions: ['perm-1', 'perm-999'], // 'perm999' não existe
            };

            await expect(departmentsService.create(createDTO)).rejects.toMatchObject({
                statusCode: 400,
                message: 'Um ou mais IDs de permissão informados são inválidos ou não existem.',
            });
        });

        it('deve criar o departamento com sucesso quando os dados forem válidos', async () => {
            const createDTO = {
                name: 'Recursos Humanos',
                description: 'Setor de RH',
            };

            const result = await departmentsService.create(createDTO);

            expect(result).toHaveProperty('id');
            expect(result.name).toBe('Recursos Humanos');
            expect(result.description).toBe('Setor de RH');
        });
    });

    describe('[method]: #update', () => {
        it('deve retornar AppError 400 se for enviado um objeto vazio', async () => {
            const createdDepartment = await departmentsService.create({
                name: 'departamento-teste',
                description: 'descrição de teste',
                createdById: '123-456',
            });

            await expect(departmentsService.update(createdDepartment.id, {})).rejects.toBeInstanceOf(AppError);
            await expect(departmentsService.update(createdDepartment.id, {})).rejects.toMatchObject({
                statusCode: 400,
                message: 'Nenhum campo foi enviado para atualização.',
            });
        });

        it('deve retornar AppError 404 se o departamento informado for inexistente', async () => {
            await expect(departmentsService.update('123-456', { description: 'teste' })).rejects.toBeInstanceOf(AppError);
            await expect(departmentsService.update('123-456', { description: 'teste' })).rejects.toMatchObject({
                statusCode: 404,
                message: 'Departamento não encontrado em nossa base de dados.',
            });
        });

        it('deve retornar AppError 400 se houver alguma permissão que não exista', async () => {
            departmentsRepository.validPermissionIds = new Set(['perm-1']);
            const createdDepartment = await departmentsService.create({
                name: 'departamento-teste',
                description: 'descrição de teste',
                createdById: '123-456',
            });

            await expect(departmentsService.update(createdDepartment.id, { permissions: ['perm-1', 'perm-2'] })).rejects.toBeInstanceOf(AppError);
            await expect(departmentsService.update(createdDepartment.id, { permissions: ['perm-1', 'perm-2'] })).rejects.toMatchObject({
                statusCode: 400,
                message: 'Um ou mais IDs de permissão informados são inválidos ou não existem.',
            });
        });

        it('deve retornar o próprio departamento caso as alterações enviadas sejam iguais a já cadastradas no banco', async () => {
            const createdDepartment = await departmentsRepository.create({
                name: 'departamento-1',
                description: 'description test',
            });
            const updatePermissionDTO: UpdateDepartmentDTO = {
                name: 'departamento-1',
                description: 'description test',
            };

            const spyUpdate = vi.spyOn(departmentsRepository, 'update');
            const updatedDepartment = await departmentsService.update(createdDepartment.id, updatePermissionDTO);

            expect(updatedDepartment).toMatchObject({
                id: createdDepartment.id,
                name: createdDepartment.name,
                description: createdDepartment.description,
            });
            expect(spyUpdate).not.toHaveBeenCalled();
        });

        it('deve retornar AppError 409 se for alterado o nome do departamento para um nome que já esteja cadastrado em outro departamento', async () => {
            await departmentsRepository.create({
                name: 'departamento-1',
                description: 'description test',
            });
            const createdDepartment2 = await departmentsRepository.create({
                name: 'departamento-3',
                description: 'description test 2',
            });

            await expect(departmentsService.update(createdDepartment2.id, { name: 'departamento-1' })).rejects.toBeInstanceOf(AppError);
            await expect(departmentsService.update(createdDepartment2.id, { name: 'departamento-1' })).rejects.toMatchObject({
                statusCode: 409,
                message: 'Já existe outro departamento vinculado a esse nome.',
            });
        });

        it('deve verificar se o método invalidatePermissionsByDepartment foi chamado para invalidar as permissões globais após atualizar um departamento somente se houver alteração de permissões', async () => {
            const createdDepartment = await departmentsRepository.create({
                name: 'departamento-3',
                description: 'description test 2',
            });

            vi.spyOn(departmentsRepository, 'checkPermissionsExist').mockResolvedValue(true);
            await departmentsService.update(createdDepartment.id, { permissions: ['test-1'] });

            expect(mockUserPermissionsProvider.invalidatePermissionsByDepartment).toHaveBeenCalled();
        });

        it('deve verificar se o método invalidatePermissionsByDepartment não foi chamado para invalidar as permissões globais após atualizar um departamento somente se não houver alteração de permissões', async () => {
            const createdDepartment = await departmentsRepository.create({
                name: 'departamento-3',
                description: 'description test 2',
            });

            await departmentsService.update(createdDepartment.id, { name: 'departamento-1' });

            expect(mockUserPermissionsProvider.invalidatePermissionsByDepartment).not.toHaveBeenCalled();
        });

        it('deve retornar um objeto com o departamento atualizado', async () => {
            const createdDepartment = await departmentsRepository.create({
                name: 'departamento-3',
                description: 'description test 2',
            });

            const result = await departmentsService.update(createdDepartment.id, { name: 'departamento-1' });

            expect(result).toBeTypeOf('object');
            expect(result).not.toBeNull();
            expect(result.name).toBe('departamento-1');
        });
    });

    describe('[method]: #delete', () => {
        it('deve retornar AppError 404 se o departamento informado for inexistente', async () => {
            await expect(departmentsService.delete('123-456')).rejects.toBeInstanceOf(AppError);
            await expect(departmentsService.delete('123-456')).rejects.toMatchObject({
                statusCode: 404,
                message: 'Departamento não encontrado em nossa base de dados.',
            });
        });

        it('deve capturar os usuários afetados e invalidar o cache deles ao deletar um departamento', async () => {
            const createdDepartment = await departmentsRepository.create({
                name: 'departamento-3',
                description: 'description test 2',
            });

            await departmentsService.delete(createdDepartment.id);

            expect(mockUserPermissionsProvider.getAffectedUserIdsByDepartment).toHaveBeenCalledWith(createdDepartment.id);
            expect(mockUserPermissionsProvider.invalidatePermissionsForUsers).toHaveBeenCalled();
        });

        it('deve capturar os usuários afetados ANTES de apagar o registro (o cascade apaga o vínculo junto) e só invalidar o cache DEPOIS', async () => {
            const createdDepartment = await departmentsRepository.create({ name: 'dep', description: '...' });

            const callOrder: string[] = [];
            mockUserPermissionsProvider.getAffectedUserIdsByDepartment = vi.fn().mockImplementation(async () => {
                callOrder.push('getAffectedUserIds');
                return [];
            });
            mockUserPermissionsProvider.invalidatePermissionsForUsers = vi.fn().mockImplementation(async () => {
                callOrder.push('invalidate');
            });
            vi.spyOn(departmentsRepository, 'delete').mockImplementation(async () => {
                callOrder.push('delete');
            });

            await departmentsService.delete(createdDepartment.id);

            expect(callOrder).toEqual(['getAffectedUserIds', 'delete', 'invalidate']);
        });

        it('deve verificar se o departamento foi deletado', async () => {
            const createdDepartment = await departmentsRepository.create({
                name: 'departamento-3',
                description: 'description test 2',
            });

            await departmentsService.delete(createdDepartment.id);

            await expect(departmentsService.show(createdDepartment.id)).rejects.toBeInstanceOf(AppError);
            await expect(departmentsService.show(createdDepartment.id)).rejects.toMatchObject({
                statusCode: 404,
                message: 'Departamento não encontrado em nossa base de dados.',
            });
        });
    });
});

```

# File: src\modules\departments\tests\repositories\in-memory-departments.repository.ts

```typescript
import { Permission } from '@/modules/permissions/types/permissions.types';
import { IDepartmentsRepository } from '../../repositories/departments.repository';
import { CreateDepartmentDTO, Department, DepartmentsFilters, DepartmentsFindManyResponse, DepartmentWithPermissions, UpdateDepartmentDTO } from '../../types/departments.types';

export class InMemoryDepartmentsRepository implements IDepartmentsRepository {
    public items: Department[] = [];
    public departmentPermissionsMap: Map<string, Permission[]> = new Map();
    public validPermissionIds: Set<string> = new Set();

    async findByName(name: string): Promise<Department | null> {
        const department = this.items.find((item) => item.name.toLowerCase() === name.toLowerCase());
        return department ?? null;
    }

    async findById(id: string, withPermissions: true): Promise<DepartmentWithPermissions | null>;
    async findById(id: string, withPermissions?: false): Promise<Department | null>;
    async findById(id: string, withPermissions: boolean = false): Promise<Department | DepartmentWithPermissions | null> {
        const department = this.items.find((item) => item.id === id);
        if (!department) {
            return null;
        }

        if (!withPermissions) {
            return department;
        }

        const permissions = this.departmentPermissionsMap.get(id) || [];
        return {
            ...department,
            permissions,
        };
    }

    async findMany(page: number, limit: number, withPermissions: true, filters?: DepartmentsFilters): Promise<DepartmentsFindManyResponse<true>>;
    async findMany(page: number, limit: number, withPermissions?: false, filters?: DepartmentsFilters): Promise<DepartmentsFindManyResponse<false>>;
    async findMany<T extends boolean>(page: number, limit: number, withPermissions?: T, filters?: DepartmentsFilters): Promise<DepartmentsFindManyResponse<T>> {
        // APLICAR FILTROS ANTES DA PAGINAÇÃO
        let filteredItems = [...this.items];

        if (filters?.name) {
            const searchName = filters.name.toLowerCase();
            filteredItems = filteredItems.filter(
                (item) => item.name.toLowerCase().includes(searchName), // Simulando o ILIKE do Postgres
            );
        }

        if (filters?.startDate) {
            filteredItems = filteredItems.filter((item) => item.createdAt >= filters.startDate!);
        }

        if (filters?.endDate) {
            filteredItems = filteredItems.filter((item) => item.createdAt <= filters.endDate!);
        }

        // O total deve ser a quantidade de itens encontrados no filtro, não o total geral da tabela
        const total = filteredItems.length;

        // PAGINAÇÃO E ORDENAÇÃO
        const start = (page - 1) * limit;
        const end = start + limit;

        // Espelhando o comportamento do Drizzle (ordenado do mais recente para o mais antigo)
        const sortedItems = filteredItems.reverse();
        const paginatedItems = sortedItems.slice(start, end);

        const isWithPermissions = Boolean(withPermissions);

        if (!isWithPermissions || paginatedItems.length === 0) {
            return {
                departments: paginatedItems,
                total,
            } as unknown as DepartmentsFindManyResponse<T>;
        }

        // MAPEAMENTO DE PERMISSÕES
        const departmentsWithPermissions: DepartmentWithPermissions[] = paginatedItems.map((dep) => ({
            ...dep,
            permissions: this.departmentPermissionsMap.get(dep.id) || [],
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
        return ids.every((id) => this.validPermissionIds.has(id));
    }

    async create(data: CreateDepartmentDTO): Promise<DepartmentWithPermissions> {
        const { permissions: permissionIds, ...departmentData } = data;

        const department: Department = {
            id: crypto.randomUUID(),
            name: departmentData.name,
            description: departmentData.description ?? null,
            createdAt: new Date(),
            updatedAt: new Date(),
            createdById: crypto.randomUUID(),
            updatedById: '',
        };

        this.items.push(department);

        let associatedPermissions: Permission[] = [];
        if (permissionIds && permissionIds.length > 0) {
            associatedPermissions = permissionIds.map((id) => ({
                id,
                code: `permission:${id}`,
                description: `Permission description ${id}`,
                createdAt: new Date(),
                updatedAt: new Date(),
            }));
            this.departmentPermissionsMap.set(department.id, associatedPermissions);
        }

        return {
            ...department,
            permissions: associatedPermissions,
        };
    }

    async update(id: string, data: UpdateDepartmentDTO): Promise<DepartmentWithPermissions> {
        const index = this.items.findIndex((item) => item.id === id);
        const existingDepartment = this.items[index];

        const { permissions: permissionIds, ...departmentData } = data;

        const updatedDepartment: Department = {
            ...existingDepartment,
            ...departmentData,
            updatedAt: new Date(),
        };

        this.items[index] = updatedDepartment;

        if (permissionIds !== undefined) {
            if (permissionIds.length > 0) {
                const associatedPermissions: Permission[] = permissionIds.map((permId) => ({
                    id: permId,
                    code: `permission:${permId}`,
                    description: `Permission description ${permId}`,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                }));
                this.departmentPermissionsMap.set(id, associatedPermissions);
            } else {
                this.departmentPermissionsMap.set(id, []);
            }
        }

        const permissions = this.departmentPermissionsMap.get(id) || [];

        return {
            ...updatedDepartment,
            permissions,
        };
    }

    async delete(id: string): Promise<void> {
        const index = this.items.findIndex((item) => item.id === id);
        if (index >= 0) {
            this.items.splice(index, 1);
            this.departmentPermissionsMap.delete(id);
        }
    }
}

```

# File: src\modules\departments\tests\repositories\in-memory-user-departments.repository.ts

```typescript
import { IUserDepartmentsRepository } from '../../repositories/user-departments.repository';
import { Department } from '../../types/departments.types';

export class InMemoryUserDepartmentsRepository implements IUserDepartmentsRepository {
    public departments: Department[] = [];
    public userDepartmentsMap: Map<string, string[]> = new Map();

    async getDepartmentsByUserId(userId: string): Promise<Department[]> {
        const ids = this.userDepartmentsMap.get(userId) || [];
        return ids.map((id) => {
            const found = this.departments.find((d) => d.id === id);
            if (found) return found;
            return {
                id,
                name: id,
                description: null,
                createdById: null,
                updatedById: null,
                createdAt: new Date(),
                updatedAt: new Date(),
            };
        });
    }

    async getDepartmentsIdsByUserId(userId: string): Promise<string[]> {
        return [...(this.userDepartmentsMap.get(userId) || [])];
    }

    async getDepartmentUsers(departmentId: string): Promise<string[]> {
        return [...this.userDepartmentsMap.entries()].filter(([, deptIds]) => deptIds.includes(departmentId)).map(([userId]) => userId);
    }

    async setDepartment(userId: string, departmentId: string): Promise<void> {
        const current = this.userDepartmentsMap.get(userId) || [];
        if (!current.includes(departmentId)) {
            this.userDepartmentsMap.set(userId, [...current, departmentId]);
        }
    }

    async setDepartments(userId: string, departmentIds: string[]): Promise<void> {
        this.userDepartmentsMap.set(userId, [...new Set(departmentIds)]);
    }

    async removeDepartment(userId: string, departmentId: string): Promise<void> {
        const current = this.userDepartmentsMap.get(userId) || [];
        this.userDepartmentsMap.set(
            userId,
            current.filter((id) => id !== departmentId),
        );
    }

    async removeAllDepartments(userId: string): Promise<void> {
        this.userDepartmentsMap.delete(userId);
    }
}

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

        const permission = await this.permissionsService.create(data);

        return res.status(201).json({ permission });
    };

    update = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };
        const data = req.body;

        const permission = await this.permissionsService.update(id, data);

        return res.status(200).json({ permission });
    };

    delete = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };

        await this.permissionsService.delete(id);

        return res.status(200).json({});
    };
}

```

# File: src\modules\permissions\permissions.routes.ts

```typescript
import { authMiddleware, authorize } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { validateQueryMiddleware } from '@/common/http/middlewares/validate-query-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { Router } from 'express';
import { permissionsController } from './permissions.composition';
import { permissionsCreateSchema, permissionsListQuerySchema, permissionsUpdateSchema } from './schemas/permissions.schemas';

export const permissionsRoutes = Router();

permissionsRoutes.get('/', authMiddleware, authorize(['permissions:show']), validateQueryMiddleware(permissionsListQuerySchema), permissionsController.list);
permissionsRoutes.get('/:id', authMiddleware, authorize(['permissions:show']), validateParamsMiddleware(idParamSchema), permissionsController.show);
permissionsRoutes.post('/', authMiddleware, authorize(['permissions:create']), validateDataMiddleware(permissionsCreateSchema), permissionsController.create);
permissionsRoutes.patch(
    '/:id',
    authMiddleware,
    authorize(['permissions:update']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(permissionsUpdateSchema),
    permissionsController.update,
);
permissionsRoutes.delete('/:id', authMiddleware, authorize(['permissions:delete']), validateParamsMiddleware(idParamSchema), permissionsController.delete);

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

    async create(data: CreatePermissionDTO): Promise<Permission> {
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

    async update(id: string, data: UpdatePermissionDTO): Promise<Permission> {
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

    async delete(id: string): Promise<void> {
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

# File: src\modules\permissions\tests\permissions.controller.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PermissionsController } from '../permissions.controller';
import { PermissionsService } from '../permissions.service';

describe('[UNIT TEST]: Módulo de Permissões - Controller', () => {
    let permissionsController: PermissionsController;

    let mockPermissionsService: any;

    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;

    beforeEach(() => {
        mockPermissionsService = {
            list: vi.fn(),
            show: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
        };

        permissionsController = new PermissionsController(mockPermissionsService as PermissionsService);

        mockReq = {
            query: {},
            params: {},
            body: {},
        };

        mockRes = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn(),
        };
    });

    describe('[method]: #list', () => {
        it('deve repassar os parâmetros de paginação e filtros extraídos pelo Zod para o service', async () => {
            // Simulamos o objeto req.query JÁ tipado e convertido pelo middleware do Zod
            mockReq.query = { page: 2 as any, limit: 10 as any };
            mockPermissionsService.list.mockResolvedValue({ permissions: [], total: 0 });

            await permissionsController.list(mockReq as Request, mockRes as Response);

            // O service agora espera: page, limit, e o objeto de filtros
            expect(mockPermissionsService.list).toHaveBeenCalledWith(2, 10, {
                code: undefined,
                startDate: undefined,
                endDate: undefined,
            });
        });
    });

    describe('[method]: #show', () => {
        it('deve converter id para um número, retornar status 200 e o corpo contendo a permissão achada', async () => {
            mockReq.params = { id: '123' };

            const fakeFoundedPermission = { id: '123', code: 'users:create', description: 'Teste' };
            mockPermissionsService.show.mockResolvedValue(fakeFoundedPermission);

            await permissionsController.show(mockReq as Request, mockRes as Response);

            expect(mockPermissionsService.show).toHaveBeenCalledWith('123');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({ permission: fakeFoundedPermission });
        });
    });

    describe('[method]: #create', () => {
        it('deve retornar status 201 e o corpo contendo a permissão criada', async () => {
            mockReq.params = { id: '123' };
            mockReq.body = { code: 'users:create', description: 'Teste 2' };

            const fakeUpdatedPermission = { id: '123', code: 'users:create', description: 'Teste 2' };
            mockPermissionsService.create.mockResolvedValue(fakeUpdatedPermission);

            await permissionsController.create(mockReq as Request, mockRes as Response);

            expect(mockPermissionsService.create).toHaveBeenCalledWith(mockReq.body);
            expect(mockRes.status).toHaveBeenCalledWith(201);
            expect(mockRes.json).toHaveBeenCalledWith({ permission: fakeUpdatedPermission });
        });
    });

    describe('[method]: #update', () => {
        it('deve retornar status 200 e o corpo contendo a permissão com os dados atualizados', async () => {
            mockReq.params = { id: '123' };
            mockReq.body = { code: 'users:create', description: 'Teste 2' };

            const fakeUpdatedPermission = { id: '123', code: 'users:create', description: 'Teste 2' };
            mockPermissionsService.update.mockResolvedValue(fakeUpdatedPermission);

            await permissionsController.update(mockReq as Request, mockRes as Response);

            expect(mockPermissionsService.update).toHaveBeenCalledWith('123', mockReq.body);
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({ permission: fakeUpdatedPermission });
        });
    });

    describe('[method]: #delete', () => {
        it('deve retornar status 200 quando a permissão for deletada', async () => {
            mockReq.params = { id: '123' };

            await permissionsController.delete(mockReq as Request, mockRes as Response);

            expect(mockPermissionsService.delete).toHaveBeenCalledWith('123');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({});
        });
    });
});

```

# File: src\modules\permissions\tests\permissions.schemas.spec.ts

```typescript
import { describe, expect, it } from 'vitest';
import { permissionsCreateSchema, permissionsUpdateSchema } from '../schemas/permissions.schemas';

describe('[UNIT TEST]: Módulo de Permissões - Schemas', () => {
    describe('permissionsCreateSchema', () => {
        describe('[property]: code', () => {
            it('o campo code é obrigatório deve retornar um erro de validão quando não for passado', () => {
                const payload = {
                    description: 'olaafsa',
                };

                const result = permissionsCreateSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O código é obrigatório');
                }
            });

            it('deve transformar o code para minúsculas', () => {
                const payload = {
                    code: 'USERS:CREATE',
                    description: 'Criar usuários',
                };

                const result = permissionsCreateSchema.safeParse(payload);

                expect(result.success).toBe(true);

                if (result.success) {
                    expect(result.data.code).toBe('users:create');
                }
            });

            it('deve rejeitar o code se não seguir o padrão recurso:acao', () => {
                const payload = {
                    code: 'users',
                    description: 'Criar usuários',
                };

                const result = permissionsCreateSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('Formato inválido. O código deve seguir o padrão recurso:ação (ex: users:create)');
                }
            });
        });

        describe('[property]: description', () => {
            it('deve rejeitar um description com menos de 5 caracteres', () => {
                const payload = {
                    code: 'users:create',
                    description: 'ola',
                };

                const result = permissionsCreateSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O campo description deve ao menos ter 5 caracteres');
                }
            });

            it('o campo description é obrigatório deve retornar um erro de validão quando não for passado', () => {
                const payload = {
                    code: 'users:create',
                };

                const result = permissionsCreateSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O campo description é obrigatório.');
                }
            });
        });
    });

    describe('permissionsUpdateSchema', () => {
        it('todos as propriedades são opcionais, logo um objeto vazio é válido', () => {
            const result = permissionsUpdateSchema.safeParse({});
            expect(result.success).toBe(true);
        });

        describe('[property]: code', () => {
            it('deve rejeitar o code se não seguir o padrão recurso:acao', () => {
                const payload = {
                    code: 'users',
                    description: 'Criar usuários',
                };

                const result = permissionsUpdateSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('Formato inválido. O código deve seguir o padrão recurso:ação (ex: users:create)');
                }
            });
        });
    });
});

```

# File: src\modules\permissions\tests\permissions.service.spec.ts

```typescript
import { AppError } from '@/common/exceptions/AppError';
import { IUserPermissionsProvider } from '@/modules/user-access/providers/user-access.provider';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PermissionsService } from '../permissions.service';
import { IPermissionsRepository } from '../repositories/permissions.repository';
import { CreatePermissionDTO, UpdatePermissionDTO } from '../types/permissions.types';
import { InMemoryPermissionsRepository } from './repositories/in-memory-permissions.repository';

describe('[UNIT TEST]: Módulo de Permissões - Service', () => {
    let permissionsRepository: IPermissionsRepository;

    let mockUserPermissionsProvider: IUserPermissionsProvider;

    let permissionsService: PermissionsService;
    beforeEach(() => {
        permissionsRepository = new InMemoryPermissionsRepository();

        mockUserPermissionsProvider = {
            getPermissions: vi.fn(),
            invalidatePermissionsByDepartment: vi.fn(),
            invalidatePermissionsByPermission: vi.fn(),
            invalidatePermissions: vi.fn(),
            invalidatePermissionsForUsers: vi.fn(),
            getAffectedUserIdsByDepartment: vi.fn().mockResolvedValue([]),
            getAffectedUserIdsByPermission: vi.fn().mockResolvedValue([]),
        };

        permissionsService = new PermissionsService(permissionsRepository, mockUserPermissionsProvider);
    });

    describe('[method]: #list', () => {
        it('deve calcular o totalPages corretamente, retornando 1 quando o total de itens for 0', async () => {
            const page = 1;
            const limit = 1;

            const results = await permissionsService.list(page, limit);

            expect(results).toHaveProperty('meta.totalPages');
            expect(results.meta.totalPages).toBe(1);
        });

        it('deve paginar os departamentos corretamente respeitando o limite e o total de registros', async () => {
            const page = 1;
            const limit = 2;

            await permissionsRepository.create({ code: 'users:show', description: 'Ver usuário' });
            await permissionsRepository.create({ code: 'users:create', description: 'Criar usuário' });
            await permissionsRepository.create({ code: 'users:update', description: 'Atualizar usuário' });

            const result = await permissionsService.list(page, limit);

            expect(result.permissions).toHaveLength(2);
            expect(result).toHaveProperty('meta.total');
            expect(result.meta.total).toBe(3);
        });

        it('deve calcular os parâmetros do meta corretamente com alto volume de dados', async () => {
            const page = 2;
            const limit = 10;
            const totalRegisters = 50;

            for (let i = 0; i < totalRegisters; i++) {
                await permissionsService.create({
                    code: `code-${i}`,
                    description: 'tes de código',
                });
            }

            const results = await permissionsService.list(page, limit);
            const totalPages = Math.ceil(totalRegisters / limit) || 1;

            expect(results).toHaveProperty('meta.totalPages');
            expect(results.meta.totalPages).toBe(totalPages);
            expect(results.meta.total).toBe(totalRegisters);
        });

        it('deve filtrar os departamentos pelo nome ignorando maiúsculas e minúsculas', async () => {
            await permissionsRepository.create({ code: 'users:create', description: 'teste' });
            await permissionsRepository.create({ code: 'permissions:create', description: 'teste' });
            await permissionsRepository.create({ code: 'permissions:update', description: 'teste' });

            // Buscando por "permissions" (minúsculo)
            const result = await permissionsService.list(1, 10, { code: 'permissions' });

            expect(result.permissions).toHaveLength(2);
            expect(result.meta.total).toBe(2);
        });

        it('deve filtrar os departamentos por intervalo de data de criação', async () => {
            vi.useFakeTimers();

            vi.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));
            await permissionsRepository.create({ code: 'users:create', description: 'teste' });

            vi.setSystemTime(new Date('2026-06-01T10:00:00.000Z'));
            await permissionsRepository.create({ code: 'permissions:create', description: 'teste' });

            vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
            await permissionsRepository.create({ code: 'permissions:update', description: 'teste' });

            vi.useRealTimers();

            // Filtrando apenas os que foram criados de Fevereiro a Novembro de 2026
            const filters = {
                startDate: new Date('2026-02-01T00:00:00.000Z'),
                endDate: new Date('2026-11-30T23:59:59.000Z'),
            };

            const result = await permissionsService.list(1, 10, filters);

            expect(result.permissions).toHaveLength(1);
            expect(result.permissions[0].code).toBe('permissions:create');
            expect(result.meta.total).toBe(1);
        });

        it('deve recalcular o totalPages corretamente quando um filtro é aplicado', async () => {
            await permissionsRepository.create({ code: 'users:create', description: 'teste' });
            await permissionsRepository.create({ code: 'permissions:create', description: 'teste' });
            await permissionsRepository.create({ code: 'permissions:update', description: 'teste' });
            await permissionsRepository.create({ code: 'permissions:delete', description: 'teste' });
            await permissionsRepository.create({ code: 'departments:show', description: 'teste' });

            const result = await permissionsService.list(1, 2, { code: 'permissions' });

            expect(result.meta.total).toBe(3);
            expect(result.meta.totalPages).toBe(2);
            expect(result.permissions).toHaveLength(2); // Traz apenas 2 por causa do limite
        });
    });

    describe('[method]: #show', () => {
        it('deve lançar AppError 404 quando a permissão não for encontrada', async () => {
            const nonExistentId = 'id-inexistente';

            await expect(permissionsService.show(nonExistentId)).rejects.toBeInstanceOf(AppError);
            await expect(permissionsService.show(nonExistentId)).rejects.toMatchObject({
                statusCode: 404,
                message: 'Permissão não encontrada em nossa base de dados.',
            });
        });

        it('deve retornar a permissão quando ela existir no banco', async () => {
            const createdPermission = await permissionsRepository.create({
                id: 'id-teste-banco',
                code: 'permissions:create',
                description: 'Criar permissões',
            });

            const result = await permissionsService.show(createdPermission.id);

            expect(result).not.toBeNull();
            expect(result).toHaveProperty('id');
            expect(result.id).toBe(createdPermission.id);
            expect(result).toHaveProperty('code');
            expect(result.code).toBe(createdPermission.code);
        });
    });

    describe('[method]: #create', () => {
        it('deve lançar AppError 409 quando tentar criar uma nova permissão com code já existente.', async () => {
            await permissionsRepository.create({
                code: 'permissions:create',
                description: 'Criar permissões',
            });
            const createPermissionDTO: CreatePermissionDTO = {
                code: 'permissions:create',
                description: 'teste de descrição.',
            };

            await expect(permissionsService.create(createPermissionDTO)).rejects.toBeInstanceOf(AppError);
            await expect(permissionsService.create(createPermissionDTO)).rejects.toMatchObject({
                statusCode: 409,
                message: 'Já existe uma permissão vinculada a esse code.',
            });
        });

        it('deve retornar a permissão ao ser criada com sucesos.', async () => {
            const createPermissionDTO: CreatePermissionDTO = {
                code: 'permissions:create',
                description: 'teste de descrição.',
            };

            const createdPermission = await permissionsService.create(createPermissionDTO);

            expect(createdPermission).toBeTypeOf('object');
            expect(createdPermission).not.toBeNull();
            expect(createdPermission).toHaveProperty('code');
            expect(createdPermission.code).toBe(createPermissionDTO.code);
        });
    });

    describe('[method]: #update', () => {
        it('deve lançar AppError 400 quando for enviado um objeto vazio para atualização.', async () => {
            await expect(permissionsService.update('', {})).rejects.toBeInstanceOf(AppError);
            await expect(permissionsService.update('', {})).rejects.toMatchObject({
                statusCode: 400,
                message: 'Nenhum campo foi enviado para atualização.',
            });
        });

        it('deve lançar AppError 404 quando tentar atualizar uma permissão que não existe.', async () => {
            const updatePermissionDTO: UpdatePermissionDTO = {
                code: 'permissions:create',
                description: 'teste de descrição.',
            };

            const nonExistentId = 'id-inexistente';

            await expect(permissionsService.update(nonExistentId, updatePermissionDTO)).rejects.toBeInstanceOf(AppError);
            await expect(permissionsService.update(nonExistentId, updatePermissionDTO)).rejects.toMatchObject({
                statusCode: 404,
                message: 'Permissão não encontrada em nossa base de dados.',
            });
        });

        it('deve retornar a própria permissão sem chamar o método update do repositório quando os dados não forem diferentes.', async () => {
            const createdPermission = await permissionsRepository.create({
                code: 'permissions:create',
                description: 'Criar permissões',
            });
            const updatePermissionDTO: UpdatePermissionDTO = {
                code: 'permissions:create',
                description: 'Criar permissões',
            };

            const spyUpdate = vi.spyOn(permissionsRepository, 'update');
            const updatedPermission = await permissionsService.update(createdPermission.id, updatePermissionDTO);

            expect(updatedPermission).toMatchObject({
                id: createdPermission.id,
                code: createdPermission.code,
                description: createdPermission.description,
            });
            expect(spyUpdate).not.toHaveBeenCalled();
        });

        it('deve lançar AppError 409 quando o novo code já pertence a outra permissão.', async () => {
            await permissionsRepository.create({
                code: 'permissions:create',
                description: 'Criar permissões',
            });

            const toBeChangedPermission = await permissionsRepository.create({
                code: 'permissions:update',
                description: 'Ataulizar permissões',
            });

            await expect(permissionsService.update(toBeChangedPermission.id, { code: 'permissions:create' })).rejects.toBeInstanceOf(AppError);
            await expect(permissionsService.update(toBeChangedPermission.id, { code: 'permissions:create' })).rejects.toMatchObject({
                statusCode: 409,
                message: 'Já existe outra permissão vinculada a esse code.',
            });
        });

        it('atualiza as propriedades da permissão e mantém o code inalterado quando esse não é alterado.', async () => {
            const createdPermission = await permissionsRepository.create({
                code: 'permissions:create',
                description: 'Criar permissões',
            });

            const updatedPermission = await permissionsService.update(createdPermission.id, { description: 'Criador de permissões' });

            expect(updatedPermission).toBeTypeOf('object');
            expect(updatedPermission).not.toBeNull();
            expect(updatedPermission?.code).toBe(createdPermission.code);
            expect(updatedPermission?.description).toBe('Criador de permissões');
        });

        it('atualiza a permissão quando todos os dados mudarem.', async () => {
            const createdPermission = await permissionsRepository.create({
                code: 'permissions:create',
                description: 'Criar permissões',
            });

            const updatedPermission = await permissionsService.update(createdPermission.id, { code: 'permissions:update', description: 'Atualiza permissão' });

            expect(updatedPermission).toBeTypeOf('object');
            expect(updatedPermission).not.toBeNull();
            expect(updatedPermission).toHaveProperty('code');
            expect(updatedPermission.code).toBe('permissions:update');
            expect(updatedPermission).toHaveProperty('description');
            expect(updatedPermission.description).toBe('Atualiza permissão');
        });

        it('não deve invalidar todos os usuários que possuem a permissão atualizada no cache quando o code não muda', async () => {
            const createdPermission = await permissionsRepository.create({
                code: 'permissions:create',
                description: 'Criar permissões',
            });

            const spyInvalidate = vi.spyOn(mockUserPermissionsProvider, 'invalidatePermissionsByPermission');
            await permissionsService.update(createdPermission.id, { description: 'Atualiza permissão' });

            expect(spyInvalidate).not.toHaveBeenCalled();
        });

        it('deve invalidar todos os usuários que possuem a permissão atualizada no cache quando o code muda', async () => {
            const createdPermission = await permissionsRepository.create({
                code: 'permissions:create',
                description: 'Criar permissões',
            });

            const spyInvalidate = vi.spyOn(mockUserPermissionsProvider, 'invalidatePermissionsByPermission');
            await permissionsService.update(createdPermission.id, { code: 'permissions:update' });

            expect(spyInvalidate).toHaveBeenCalledWith(createdPermission.id);
        });
    });

    describe('[method]: #delete', () => {
        it('deve lançar AppError 404 quando tenta deletar um id que não existe', async () => {
            await expect(permissionsService.delete('id-inexistente')).rejects.toBeInstanceOf(AppError);
            await expect(permissionsService.delete('id-inexistente')).rejects.toMatchObject({
                statusCode: 404,
                message: 'Permissão não encontrada em nossa base de dados.',
            });
        });

        it('não deve conseguir retornar informações do registro quando for deletado', async () => {
            const createdPermission = await permissionsRepository.create({
                code: 'permissions:create',
                description: 'Criar permissões',
            });

            const spyDelete = vi.spyOn(permissionsRepository, 'delete');
            await permissionsService.delete(createdPermission.id);

            expect(spyDelete).toHaveBeenCalled();
            await expect(permissionsService.show(createdPermission.id)).rejects.toBeInstanceOf(AppError);
            await expect(permissionsService.show(createdPermission.id)).rejects.toMatchObject({
                statusCode: 404,
                message: 'Permissão não encontrada em nossa base de dados.',
            });
        });

        it('deve capturar e invalidar o cache de todos os usuários que possuem a permissão deletada', async () => {
            const createdPermission = await permissionsRepository.create({
                code: 'permissions:create',
                description: 'Criar permissões',
            });

            const spyDelete = vi.spyOn(permissionsRepository, 'delete');
            await permissionsService.delete(createdPermission.id);

            expect(mockUserPermissionsProvider.getAffectedUserIdsByPermission).toHaveBeenCalledWith(createdPermission.id);
            expect(mockUserPermissionsProvider.invalidatePermissionsForUsers).toHaveBeenCalled();
            expect(spyDelete).toHaveBeenCalled();
        });

        it('deve capturar os usuários afetados ANTES de apagar o registro (o cascade apaga o vínculo junto) e só invalidar o cache DEPOIS', async () => {
            const createdPermission = await permissionsRepository.create({
                code: 'permissions:delete-order-test',
                description: 'Permissão para teste de ordem',
            });

            const callOrder: string[] = [];
            mockUserPermissionsProvider.getAffectedUserIdsByPermission = vi.fn().mockImplementation(async () => {
                callOrder.push('getAffectedUserIds');
                return [];
            });
            mockUserPermissionsProvider.invalidatePermissionsForUsers = vi.fn().mockImplementation(async () => {
                callOrder.push('invalidate');
            });
            vi.spyOn(permissionsRepository, 'delete').mockImplementation(async () => {
                callOrder.push('delete');
            });

            await permissionsService.delete(createdPermission.id);

            expect(callOrder).toEqual(['getAffectedUserIds', 'delete', 'invalidate']);
        });
    });
});

```

# File: src\modules\permissions\tests\repositories\in-memory-permissions.repository.ts

```typescript
import { IPermissionsRepository } from '../../repositories/permissions.repository';
import { CreatePermissionDTO, Permission, PermissionsFilters, PermissionsFindMany, UpdatePermissionDTO } from '../../types/permissions.types';

export class InMemoryPermissionsRepository implements IPermissionsRepository {
    private items: Permission[] = [];

    async findMany(page: number, limit: number, filters?: PermissionsFilters): Promise<PermissionsFindMany> {
        // APLICAR FILTROS ANTES DA PAGINAÇÃO
        let filteredItems = [...this.items];

        if (filters?.code) {
            const searchCode = filters.code.toLowerCase();
            filteredItems = filteredItems.filter((item) => item.code.toLowerCase().includes(searchCode));
        }

        if (filters?.startDate) {
            filteredItems = filteredItems.filter((item) => item.createdAt >= filters.startDate!);
        }

        if (filters?.endDate) {
            filteredItems = filteredItems.filter((item) => item.createdAt <= filters.endDate!);
        }

        // O total deve ser a quantidade de itens encontrados no filtro, não o total geral da tabela
        const total = filteredItems.length;

        // PAGINAÇÃO E ORDENAÇÃO
        const offset = (page - 1) * limit;

        // Aplica a paginação (Offset e Limit) usando o .slice()
        const paginatedItems = filteredItems.slice(offset, offset + limit);

        return {
            permissions: paginatedItems,
            total,
        };
    }

    async findById(id: string): Promise<Permission | null> {
        return this.items.find((item) => item.id == id) || null;
    }

    async findByCode(code: string): Promise<Permission | null> {
        return this.items.find((item) => item.code === code) || null;
    }

    async create(data: CreatePermissionDTO): Promise<Permission> {
        const permission: Permission = {
            id: data.id || crypto.randomUUID(),
            createdAt: data.createdAt || new Date(),
            updatedAt: data.createdAt || new Date(),
            ...data,
        };

        this.items.push(permission);
        return permission;
    }

    async update(id: string, data: UpdatePermissionDTO): Promise<Permission | null> {
        const index = this.items.findIndex((item) => item.id === id);
        if (index === -1) return null;

        const updated: Permission = { ...this.items[index], ...data, updatedAt: new Date() };
        this.items[index] = updated;
        return updated;
    }

    async delete(id: string): Promise<void> {
        this.items = this.items.filter((item) => item.id !== id);
    }
}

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

# File: src\modules\user-access\tests\repositories\in-memory-user-denied-permissions.repository.ts

```typescript
import { TransactionClient } from '@/database';
import { Permission } from '@/modules/permissions/types/permissions.types';
import { IUserDeniedPermissionsRepository } from '../../repositories/user-denied-permissions.repository';

export class InMemoryUserDeniedPermissionsRepository implements IUserDeniedPermissionsRepository {
    // ---------------------------------------------------------
    // Estruturas auxiliares públicas para popular os dados nos testes
    // ---------------------------------------------------------
    public permissions: Permission[] = [];

    // userId -> array de permissionIds (Permissões bloqueadas)
    public userDeniedPermissionsMap: Map<string, string[]> = new Map();

    // ---------------------------------------------------------
    // Implementação da Interface
    // ---------------------------------------------------------

    async checkPermissionsExist(ids: string[]): Promise<boolean> {
        if (!ids || ids.length === 0) {
            return true;
        }

        const existingIds = this.permissions.map((p) => p.id);
        return ids.every((id) => existingIds.includes(id));
    }

    async getRawDeniedPermissions(userId: string, _tx?: TransactionClient): Promise<Permission[]> {
        const deniedPermIds = this.userDeniedPermissionsMap.get(userId) || [];

        // Mapeia os IDs bloqueados para os objetos de permissão completos
        return this.permissions.filter((p) => deniedPermIds.includes(p.id));
    }

    async setDeniedPermissions(userId: string, permissionsIds: string[], _deniedById?: string): Promise<void> {
        // O set() no Map substitui o array antigo pelo novo,
        // imitando perfeitamente o seu `tx.delete()` seguido de `tx.insert()`
        this.userDeniedPermissionsMap.set(userId, [...new Set(permissionsIds)]);
    }

    async addDeniedPermission(userId: string, permissionId: string, _deniedById?: string): Promise<void> {
        const currentDenied = this.userDeniedPermissionsMap.get(userId) || [];
        if (!currentDenied.includes(permissionId)) {
            this.userDeniedPermissionsMap.set(userId, [...currentDenied, permissionId]);
        }
    }

    async removeBlockedPermission(userId: string, permissionId: string): Promise<void> {
        const currentDenied = this.userDeniedPermissionsMap.get(userId) || [];

        this.userDeniedPermissionsMap.set(
            userId,
            currentDenied.filter((id) => id !== permissionId),
        );
    }

    async removeAllBlockedPermissions(userId: string): Promise<void> {
        this.userDeniedPermissionsMap.delete(userId);
    }
}

```

# File: src\modules\user-access\tests\repositories\in-memory-user-permissions.repository.ts

```typescript
import { TransactionClient } from '@/database';
import { Permission } from '@/modules/permissions/types/permissions.types';
import { User, UserWith } from '@/modules/users/types/users.types';
import { IUserPermissionsRepository } from '../../repositories/user-permissions.repository';

export class InMemoryUserPermissionsRepository implements IUserPermissionsRepository {
    // ---------------------------------------------------------
    // Estruturas auxiliares públicas para popular os dados nos testes
    // ---------------------------------------------------------
    public users: User[] = [];
    public permissions: Permission[] = [];

    // userId -> array de permissionIds (Permissões atribuídas manualmente)
    public userPermissionsMap: Map<string, string[]> = new Map();

    // Estruturas auxiliares para simular a herança de permissões via departamento
    // (usado pelo getPermissionsCode na montagem dos tokens e middlewares)
    public userDepartmentsMap: Map<string, string[]> = new Map();
    public departmentPermissionsMap: Map<string, string[]> = new Map();
    public userDeniedPermissionsMap: Map<string, string[]> = new Map();

    // ---------------------------------------------------------
    // Implementação da Interface
    // ---------------------------------------------------------

    async checkPermissionsExist(ids: string[]): Promise<boolean> {
        if (!ids || ids.length === 0) {
            return true;
        }

        const existingIds = this.permissions.map((p) => p.id);
        return ids.every((id) => existingIds.includes(id));
    }

    async getPermissionCodesByIds(ids: string[]): Promise<string[]> {
        if (!ids || ids.length === 0) {
            return [];
        }

        const idSet = new Set(ids);
        return this.permissions.filter((p) => idSet.has(p.id)).map((p) => p.code);
    }

    async getDirectPermissionsByUserId(userId: string): Promise<Permission[]> {
        const manualPermIds = this.userPermissionsMap.get(userId) || [];
        return this.permissions.filter((p) => manualPermIds.includes(p.id));
    }

    async getDepartmentPermissionsByUserId(userId: string): Promise<Permission[]> {
        const depIds = this.userDepartmentsMap.get(userId) || [];
        const depPermIds = [...new Set(depIds.flatMap((dId) => this.departmentPermissionsMap.get(dId) || []))];
        return this.permissions.filter((p) => depPermIds.includes(p.id));
    }

    async getPermissionsByUserId(userId: string, _tx?: TransactionClient): Promise<Permission[]> {
        const user = this.users.find((u) => u.id === userId);

        if (user?.isSuperUser) {
            return [...this.permissions];
        }

        const manualPermIds = this.userPermissionsMap.get(userId) || [];
        const depIds = this.userDepartmentsMap.get(userId) || [];
        const depPermIds = depIds.flatMap((dId) => this.departmentPermissionsMap.get(dId) || []);

        const allPermIds = [...new Set([...manualPermIds, ...depPermIds])];
        let allowedPermissions = this.permissions.filter((p) => allPermIds.includes(p.id));

        const deniedPermIds = this.userDeniedPermissionsMap.get(userId) || [];
        const deniedSet = new Set(deniedPermIds);

        allowedPermissions = allowedPermissions.filter((perm) => !deniedSet.has(perm.id));

        return allowedPermissions;
    }

    async getPermissionsCode(userId: string): Promise<string[]> {
        const user = this.users.find((u) => u.id === userId);

        if (user?.isSuperUser) {
            return ['*'];
        }

        const manualPermIds = this.userPermissionsMap.get(userId) || [];
        const depIds = this.userDepartmentsMap.get(userId) || [];
        const depPermIds = depIds.flatMap((dId) => this.departmentPermissionsMap.get(dId) || []);

        const allPermIds = [...new Set([...manualPermIds, ...depPermIds])];

        const deniedPermIds = this.userDeniedPermissionsMap.get(userId) || [];
        const deniedSet = new Set(deniedPermIds);

        const finalPermIds = allPermIds.filter((id) => !deniedSet.has(id));

        const codes = this.permissions.filter((p) => finalPermIds.includes(p.id)).map((p) => p.code);

        return [...new Set(codes)];
    }

    async getUserIdsByPermissionId(permissionId: string): Promise<string[]> {
        const userIds = new Set<string>();

        // 1. Procura usuários que possuem a permissão diretamente
        for (const [userId, permIds] of this.userPermissionsMap.entries()) {
            if (permIds.includes(permissionId)) {
                userIds.add(userId);
            }
        }

        // 2. Procura usuários que herdam a permissão através de departamentos
        for (const [departmentId, permIds] of this.departmentPermissionsMap.entries()) {
            if (permIds.includes(permissionId)) {
                // Descobre quais usuários pertencem a este departamento
                for (const [userId, depIds] of this.userDepartmentsMap.entries()) {
                    if (depIds.includes(departmentId)) {
                        userIds.add(userId);
                    }
                }
            }
        }

        return Array.from(userIds);
    }

    async setPermissions(userId: string, permissionsIds: string[], _grantedById?: string): Promise<UserWith<'permissions'>> {
        // 1. Atualiza/Substitui as permissões do usuário
        this.userPermissionsMap.set(userId, permissionsIds);

        // 2. Busca o usuário base
        const user = this.users.find((u) => u.id === userId);
        if (!user) {
            throw new Error('Usuário base não encontrado no repositório em memória.');
        }

        // 3. Busca os objetos completos das permissões selecionadas
        const associatedPermissions = this.permissions.filter((p) => permissionsIds.includes(p.id));

        return {
            ...user,
            permissions: associatedPermissions,
        };
    }

    async addPermission(userId: string, permissionId: string, _grantedById?: string): Promise<void> {
        const currentPerms = this.userPermissionsMap.get(userId) || [];
        if (!currentPerms.includes(permissionId)) {
            this.userPermissionsMap.set(userId, [...currentPerms, permissionId]);
        }
    }

    async removePermission(userId: string, permissionId: string): Promise<void> {
        const currentPerms = this.userPermissionsMap.get(userId) || [];
        this.userPermissionsMap.set(
            userId,
            currentPerms.filter((id) => id !== permissionId),
        );
    }

    async removeAllPermissions(userId: string): Promise<void> {
        this.userPermissionsMap.delete(userId);
    }
}

```

# File: src\modules\user-access\tests\user-access.controller.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserAccessController } from '../user-access.controller';
import { UserAccessService } from '../user-access.service';

describe('[UNIT TEST]: Módulo de User Access - Controller', () => {
    let userAccessController: UserAccessController;
    let mockUserAccessService: any;
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;

    beforeEach(() => {
        mockUserAccessService = {
            setUserPermissions: vi.fn(),
        };

        userAccessController = new UserAccessController(mockUserAccessService as UserAccessService);

        mockReq = {
            params: {},
            body: {},
            // Simulamos o usuário logado (Admin) concedendo as permissões
            user: { id: 'admin-123' } as any,
        };

        mockRes = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn(),
        };
    });

    describe('[method]: #create', () => {
        it('deve extrair id da URL, permissions do body e grantedById do req.user e retornar 201', async () => {
            mockReq.params = { id: 'user-777' };
            mockReq.body = { permissions: ['perm-1', 'perm-2'] };

            const fakeResponseUser = { id: 'user-777', permissions: [] };
            mockUserAccessService.setUserPermissions.mockResolvedValue(fakeResponseUser);

            // O terceiro parâmetro (next) não é usado aqui, então passamos um vi.fn()
            await userAccessController.create(mockReq as Request, mockRes as Response, vi.fn());

            // Garante que o ID do admin que executou a ação foi repassado corretamente
            expect(mockUserAccessService.setUserPermissions).toHaveBeenCalledWith('user-777', ['perm-1', 'perm-2'], 'admin-123');
            expect(mockRes.status).toHaveBeenCalledWith(201);
            expect(mockRes.json).toHaveBeenCalledWith({ user: fakeResponseUser });
        });
    });
});

```

# File: src\modules\user-access\tests\user-access.provider.spec.ts

```typescript
import { InMemoryUserDepartmentsRepository } from '@/modules/departments/tests/repositories/in-memory-user-departments.repository';
import { Permission } from '@/modules/permissions/types/permissions.types';
import { IRedisCache, UserPermissionsProvider } from '@/modules/user-access/providers/user-access.provider';
import { InMemoryUserPermissionsRepository } from '@/modules/user-access/tests/repositories/in-memory-user-permissions.repository';
import { User } from '@/modules/users/types/users.types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

class InMemoryRedisCache implements IRedisCache {
    private readonly store = new Map<string, string>();

    public shouldThrowOnGet = false;
    public shouldThrowOnSet = false;
    public shouldThrowOnDel = false;

    async get(key: string): Promise<string | null> {
        if (this.shouldThrowOnGet) throw new Error('Redis indisponível (simulado)');
        return this.store.get(key) ?? null;
    }

    async set(key: string, value: string): Promise<'OK' | null> {
        if (this.shouldThrowOnSet) throw new Error('Redis indisponível (simulado)');
        this.store.set(key, value);
        return 'OK';
    }

    async del(key: string): Promise<number> {
        if (this.shouldThrowOnDel) throw new Error('Redis indisponível (simulado)');
        const existed = this.store.has(key);
        this.store.delete(key);
        return existed ? 1 : 0;
    }

    public has(key: string): boolean {
        return this.store.has(key);
    }

    public seed(key: string, value: string): void {
        this.store.set(key, value);
    }
}

function buildUser(overrides: Partial<User> = {}): User {
    return {
        id: 'user-1',
        firstName: 'John',
        lastName: 'Doe',
        phone: null,
        email: 'john@example.com',
        passwordHash: 'hash',
        isEmailConfirmed: true,
        isSuperUser: false,
        totpSecret: null,
        isTwoFactorEnabled: false,
        tokensRevokedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastLoginAt: null,
        ...overrides,
    };
}

function buildPermission(overrides: Partial<Permission> = {}): Permission {
    return {
        id: 'perm-1',
        code: 'users:show',
        description: 'Ver usuário',
        createdAt: new Date(),
        updatedAt: new Date(),
        ...overrides,
    };
}

describe('[UNIT TEST]: UserPermissionsProvider', () => {
    let userPermissionsRepository: InMemoryUserPermissionsRepository;
    let userDepartmentsRepository: InMemoryUserDepartmentsRepository;
    let cache: InMemoryRedisCache;

    let service: UserPermissionsProvider;

    beforeEach(() => {
        userPermissionsRepository = new InMemoryUserPermissionsRepository();
        userDepartmentsRepository = new InMemoryUserDepartmentsRepository();
        cache = new InMemoryRedisCache();

        service = new UserPermissionsProvider(userPermissionsRepository, userDepartmentsRepository, cache);
    });

    describe('[method]: #getPermissions', () => {
        it('deve retornar do cache (cache hit) sem consultar o repositório', async () => {
            cache.seed('user-permissions:user-1', JSON.stringify(['users:show']));
            const spyRepo = vi.spyOn(userPermissionsRepository, 'getPermissionsCode');

            const result = await service.getPermissions('user-1');

            expect(result).toEqual(['users:show']);
            expect(spyRepo).not.toHaveBeenCalled();
        });

        it('deve consultar o repositório e gravar no cache quando houver cache miss', async () => {
            userPermissionsRepository.users.push(buildUser({ id: 'user-1' }));
            userPermissionsRepository.permissions.push(buildPermission({ id: 'perm-1', code: 'users:show' }));
            userPermissionsRepository.userPermissionsMap.set('user-1', ['perm-1']);

            const result = await service.getPermissions('user-1');

            expect(result).toEqual(['users:show']);
            expect(cache.has('user-permissions:user-1')).toBe(true);
        });

        it('deve cair para o repositório (fail-open) quando o Redis falha na leitura', async () => {
            userPermissionsRepository.users.push(buildUser({ id: 'user-1' }));
            userPermissionsRepository.permissions.push(buildPermission({ id: 'perm-1', code: 'users:show' }));
            userPermissionsRepository.userPermissionsMap.set('user-1', ['perm-1']);
            cache.shouldThrowOnGet = true;

            await expect(service.getPermissions('user-1')).resolves.toEqual(['users:show']);
        });

        it('não deve lançar erro (fail-open) quando o Redis falha ao gravar no cache', async () => {
            userPermissionsRepository.users.push(buildUser({ id: 'user-1' }));
            userPermissionsRepository.permissions.push(buildPermission({ id: 'perm-1', code: 'users:show' }));
            userPermissionsRepository.userPermissionsMap.set('user-1', ['perm-1']);
            cache.shouldThrowOnSet = true;

            await expect(service.getPermissions('user-1')).resolves.toEqual(['users:show']);
        });
    });

    describe('[method]: #invalidatePermissions', () => {
        it('deve apagar a chave do usuário, forçando um cache miss na próxima consulta', async () => {
            cache.seed('user-permissions:user-1', JSON.stringify(['users:show']));

            await service.invalidatePermissions('user-1');

            expect(cache.has('user-permissions:user-1')).toBe(false);
        });

        it('não deve lançar erro (fail-open) quando o Redis falha ao apagar a chave', async () => {
            cache.shouldThrowOnDel = true;

            await expect(service.invalidatePermissions('user-1')).resolves.toBeUndefined();
        });
    });

    describe('[method]: #invalidatePermissionsByDepartment', () => {
        it('deve invalidar o cache de todos os usuários vinculados ao departamento', async () => {
            userDepartmentsRepository.userDepartmentsMap.set('user-1', ['dep-1']);
            userDepartmentsRepository.userDepartmentsMap.set('user-2', ['dep-1']);
            cache.seed('user-permissions:user-1', JSON.stringify(['x']));
            cache.seed('user-permissions:user-2', JSON.stringify(['x']));

            await service.invalidatePermissionsByDepartment('dep-1');

            expect(cache.has('user-permissions:user-1')).toBe(false);
            expect(cache.has('user-permissions:user-2')).toBe(false);
        });

        it('não deve invalidar o cache de usuários de outros departamentos', async () => {
            userDepartmentsRepository.userDepartmentsMap.set('user-1', ['dep-1']);
            userDepartmentsRepository.userDepartmentsMap.set('user-2', ['dep-2']);
            cache.seed('user-permissions:user-1', JSON.stringify(['x']));
            cache.seed('user-permissions:user-2', JSON.stringify(['x']));

            await service.invalidatePermissionsByDepartment('dep-1');

            expect(cache.has('user-permissions:user-1')).toBe(false);
            expect(cache.has('user-permissions:user-2')).toBe(true); // preservado
        });

        it('não deve lançar erro quando o departamento não tem nenhum usuário vinculado', async () => {
            await expect(service.invalidatePermissionsByDepartment('dep-vazio')).resolves.toBeUndefined();
        });

        it('🔒 deve invalidar TODOS os usuários mesmo quando excedem um único lote de batching (> 500)', async () => {
            const TOTAL_USERS = 501; // cruza o BATCH_SIZE (500) por uma unidade
            for (let i = 0; i < TOTAL_USERS; i++) {
                const userId = `user-${i}`;
                userDepartmentsRepository.userDepartmentsMap.set(userId, ['dep-1']);
                cache.seed(`user-permissions:${userId}`, JSON.stringify(['x']));
            }

            await service.invalidatePermissionsByDepartment('dep-1');

            expect(cache.has('user-permissions:user-0')).toBe(false); // primeiro lote
            expect(cache.has('user-permissions:user-499')).toBe(false); // fim do primeiro lote
            expect(cache.has('user-permissions:user-500')).toBe(false); // início do segundo lote
        });
    });

    describe('[method]: #invalidatePermissionsByPermission', () => {
        it('deve invalidar o cache de um usuário que tem a permissão concedida diretamente', async () => {
            userPermissionsRepository.userPermissionsMap.set('user-1', ['perm-1']);
            cache.seed('user-permissions:user-1', JSON.stringify(['x']));

            await service.invalidatePermissionsByPermission('perm-1');

            expect(cache.has('user-permissions:user-1')).toBe(false);
        });

        it('deve invalidar o cache de todos os usuários que herdam a permissão via departamento', async () => {
            userPermissionsRepository.departmentPermissionsMap.set('dep-1', ['perm-1']);
            userPermissionsRepository.userDepartmentsMap.set('user-1', ['dep-1']);
            userPermissionsRepository.userDepartmentsMap.set('user-2', ['dep-1']);
            cache.seed('user-permissions:user-1', JSON.stringify(['x']));
            cache.seed('user-permissions:user-2', JSON.stringify(['x']));

            await service.invalidatePermissionsByPermission('perm-1');

            expect(cache.has('user-permissions:user-1')).toBe(false);
            expect(cache.has('user-permissions:user-2')).toBe(false);
        });

        it('deve invalidar apenas uma vez quando o usuário tem a mesma permissão direta E herdada (sem duplicar a chamada)', async () => {
            userPermissionsRepository.userPermissionsMap.set('user-1', ['perm-1']);
            userPermissionsRepository.departmentPermissionsMap.set('dep-1', ['perm-1']);
            userPermissionsRepository.userDepartmentsMap.set('user-1', ['dep-1']);
            const spyInvalidate = vi.spyOn(service, 'invalidatePermissions');

            await service.invalidatePermissionsByPermission('perm-1');

            expect(spyInvalidate).toHaveBeenCalledTimes(1);
            expect(spyInvalidate).toHaveBeenCalledWith('user-1');
        });

        it('não deve invalidar o cache de usuários que não têm relação nenhuma com a permissão', async () => {
            userPermissionsRepository.userPermissionsMap.set('user-1', ['perm-1']);
            userPermissionsRepository.userPermissionsMap.set('user-2', ['perm-outra']);
            cache.seed('user-permissions:user-1', JSON.stringify(['x']));
            cache.seed('user-permissions:user-2', JSON.stringify(['x']));

            await service.invalidatePermissionsByPermission('perm-1');

            expect(cache.has('user-permissions:user-1')).toBe(false);
            expect(cache.has('user-permissions:user-2')).toBe(true); // preservado
        });

        it('não deve lançar erro quando nenhum usuário possui a permissão (direta ou herdada)', async () => {
            const spyInvalidate = vi.spyOn(service, 'invalidatePermissions');

            await expect(service.invalidatePermissionsByPermission('perm-sem-uso')).resolves.toBeUndefined();
            expect(spyInvalidate).not.toHaveBeenCalled();
        });
    });
});

```

# File: src\modules\user-access\tests\user-access.schemas.spec.ts

```typescript
import { describe, expect, it } from 'vitest';
import { setUserPermissionsDTOSchema } from '../schemas/user-access.schemas';

describe('[UNIT TEST]: Módulo de User Access - Schemas', () => {
    describe('[schema]: setUserPermissionsDTOSchema', () => {
        it('deve passar na validação quando permissions é um array de UUIDs válidos', () => {
            const validUUID = crypto.randomUUID();
            const payload = {
                permissions: [validUUID],
            };

            const result = setUserPermissionsDTOSchema.safeParse(payload);
            expect(result.success).toBe(true);
        });

        it('deve falhar se permissions não for um array', () => {
            const payload = {
                permissions: 'nao-e-um-array',
            };

            const result = setUserPermissionsDTOSchema.safeParse(payload);
            expect(result.success).toBe(false);
        });

        it('deve falhar e retornar erro customizado se um item de permissions não for UUID', () => {
            const payload = {
                permissions: ['id-invalido-que-nao-e-uuid'],
            };

            const result = setUserPermissionsDTOSchema.safeParse(payload);

            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error.issues[0].message).toBe('Cada ID de permissão deve ser um UUID válido.');
            }
        });
    });
});

```

# File: src\modules\user-access\tests\user-access.service.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from '@/common/exceptions/AppError';
import { InMemoryUserDepartmentsRepository } from '@/modules/departments/tests/repositories/in-memory-user-departments.repository';
import { IUserPermissionsProvider } from '@/modules/user-access/providers/user-access.provider';
import { makeCreateUser } from '@/modules/users/tests/factories/users.factory';
import { InMemoryUsersRepository } from '@/modules/users/tests/repositories/in-memory-users.repository';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserAccessService } from '../user-access.service';
import { InMemoryUserDeniedPermissionsRepository } from './repositories/in-memory-user-denied-permissions.repository';
import { InMemoryUserPermissionsRepository } from './repositories/in-memory-user-permissions.repository';

describe('[UNIT TEST]: Módulo de User Access - Service', () => {
    let usersRepository: InMemoryUsersRepository;
    let userPermissionsRepository: InMemoryUserPermissionsRepository;
    let userDeniedPermissionsRepository: InMemoryUserDeniedPermissionsRepository;
    let userDepartmentsRepository: InMemoryUserDepartmentsRepository;
    let mockUserPermissionsProvider: IUserPermissionsProvider;

    let userAccessService: UserAccessService;

    beforeEach(() => {
        usersRepository = new InMemoryUsersRepository();
        userPermissionsRepository = new InMemoryUserPermissionsRepository();
        userDeniedPermissionsRepository = new InMemoryUserDeniedPermissionsRepository();
        userDepartmentsRepository = new InMemoryUserDepartmentsRepository();

        userPermissionsRepository.userDeniedPermissionsMap = userDeniedPermissionsRepository.userDeniedPermissionsMap;
        userPermissionsRepository.userDepartmentsMap = userDepartmentsRepository.userDepartmentsMap;

        mockUserPermissionsProvider = {
            invalidatePermissions: vi.fn(),
            invalidatePermissionsForUsers: vi.fn(),
            getAffectedUserIdsByDepartment: vi.fn(),
            getAffectedUserIdsByPermission: vi.fn(),
            getPermissions: vi.fn().mockResolvedValue(['*']),
            invalidatePermissionsByDepartment: vi.fn(),
            invalidatePermissionsByPermission: vi.fn(),
        };

        userAccessService = new UserAccessService(
            usersRepository,
            userPermissionsRepository,
            userDeniedPermissionsRepository,
            mockUserPermissionsProvider,
            userDepartmentsRepository,
        );
    });

    describe('[method]: #getUserAccess', () => {
        it('deve lançar AppError 404 se o usuário não existir', async () => {
            await expect(userAccessService.getUserAccess('id-inexistente')).rejects.toMatchObject({
                statusCode: 404,
            });
        });

        it('deve retornar a visão completa de acessos (diretas, de departamento, negadas e efetivas)', async () => {
            const user = await usersRepository.create(makeCreateUser());
            userPermissionsRepository.users.push(user as any);

            const perm1 = { id: 'perm-1', code: 'users:show', description: 'Ver', createdAt: new Date(), updatedAt: new Date() };
            const perm2 = { id: 'perm-2', code: 'users:create', description: 'Criar', createdAt: new Date(), updatedAt: new Date() };
            const perm3 = { id: 'perm-3', code: 'users:delete', description: 'Deletar', createdAt: new Date(), updatedAt: new Date() };
            userPermissionsRepository.permissions.push(perm1, perm2, perm3);
            userDeniedPermissionsRepository.permissions.push(perm1, perm2, perm3);

            userPermissionsRepository.userPermissionsMap.set(user.id, ['perm-1']);
            userDepartmentsRepository.userDepartmentsMap.set(user.id, ['dep-1']);
            userPermissionsRepository.departmentPermissionsMap.set('dep-1', ['perm-2', 'perm-3']);
            userDeniedPermissionsRepository.userDeniedPermissionsMap.set(user.id, ['perm-3']);

            const overview = await userAccessService.getUserAccess(user.id);

            expect(overview.user).not.toHaveProperty('passwordHash');
            expect(overview.departments).toHaveLength(1);
            expect(overview.directPermissions.map((p) => p.id)).toEqual(['perm-1']);
            expect(overview.departmentPermissions.map((p) => p.id)).toEqual(['perm-2', 'perm-3']);
            expect(overview.deniedPermissions.map((p) => p.id)).toEqual(['perm-3']);
            expect(overview.effectivePermissions.map((p) => p.id)).toEqual(['perm-1', 'perm-2']);
        });
    });

    describe('[method]: #setUserPermissions', () => {
        it('deve lançar AppError 404 se o usuário não for encontrado no banco de dados', async () => {
            await expect(userAccessService.setUserPermissions('id-inexistente', ['perm-1'])).rejects.toBeInstanceOf(AppError);
            await expect(userAccessService.setUserPermissions('id-inexistente', ['perm-1'])).rejects.toMatchObject({
                statusCode: 404,
                message: 'Usuário não encontrado na base de dados',
            });
        });

        it('deve lançar AppError 400 se algum ID de permissão enviado não existir no banco de dados', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            userPermissionsRepository.permissions.push({
                id: 'perm-valida-123',
                code: 'users:manage',
                description: 'Manage users',
                createdAt: new Date(),
                updatedAt: new Date(),
            });

            await expect(userAccessService.setUserPermissions(createdUser.id, ['perm-valida-123', 'perm-invalida-999'])).rejects.toMatchObject({
                statusCode: 400,
                message: 'Um ou mais IDs de permissão informados são inválidos ou não existem.',
            });
        });

        it('deve atribuir as permissões com sucesso, invalidar o cache e retornar os dados sanitizados', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());
            userPermissionsRepository.users.push(createdUser as any);

            userPermissionsRepository.permissions.push(
                { id: 'perm-1', code: 'users:read', description: 'Ver usuários', createdAt: new Date(), updatedAt: new Date() },
                { id: 'perm-2', code: 'users:write', description: 'Criar usuários', createdAt: new Date(), updatedAt: new Date() },
            );

            const grantedById = 'admin-123';
            const result = await userAccessService.setUserPermissions(createdUser.id, ['perm-1', 'perm-2'], grantedById);

            expect(result).toHaveProperty('id', createdUser.id);
            expect(result).not.toHaveProperty('passwordHash');
            expect(result.permissions).toHaveLength(2);
            expect(result.permissions[0].code).toBe('users:read');

            const savedPerms = await userPermissionsRepository.getPermissionsByUserId(createdUser.id);
            expect(savedPerms.map((p) => p.id)).toEqual(['perm-1', 'perm-2']);
            expect(mockUserPermissionsProvider.invalidatePermissions).toHaveBeenCalledWith(createdUser.id);
        });

        it('🔒 anti-escalação: deve bloquear não-super-admin de alterar suas próprias permissões', async () => {
            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            userPermissionsRepository.permissions.push({ id: 'perm-1', code: 'users:read', description: 'Ver', createdAt: new Date(), updatedAt: new Date() });

            await expect(userAccessService.setUserPermissions(actor.id, ['perm-1'], actor.id)).rejects.toMatchObject({
                statusCode: 403,
            });
        });

        it('🔒 anti-escalação: deve bloquear não-super-admin de conceder permissão que ele mesmo não possui', async () => {
            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            const target = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            userPermissionsRepository.permissions.push({ id: 'perm-secret', code: 'permissions:delete', description: 'Deletar', createdAt: new Date(), updatedAt: new Date() });
            vi.spyOn(mockUserPermissionsProvider, 'getPermissions').mockResolvedValue(['userAccess:manage']);

            await expect(userAccessService.setUserPermissions(target.id, ['perm-secret'], actor.id)).rejects.toMatchObject({
                statusCode: 403,
            });
        });

        it('🔒 anti-escalação: deve bloquear não-super-admin de alterar acessos de um Super Admin', async () => {
            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            const superAdmin = await usersRepository.create(makeCreateUser({ isSuperUser: true }));

            await expect(userAccessService.setUserPermissions(superAdmin.id, [], actor.id)).rejects.toMatchObject({
                statusCode: 403,
            });
        });
    });

    describe('[methods]: #addUserPermission & #removeUserPermission', () => {
        it('deve adicionar e remover uma única permissão com invalidação de cache', async () => {
            const target = await usersRepository.create(makeCreateUser());
            userPermissionsRepository.users.push(target as any);
            userPermissionsRepository.permissions.push({ id: 'perm-1', code: 'users:read', description: 'Ver', createdAt: new Date(), updatedAt: new Date() });

            const added = await userAccessService.addUserPermission(target.id, 'perm-1', 'super-admin');
            expect(added.permissions.map((p) => p.id)).toEqual(['perm-1']);

            const removed = await userAccessService.removeUserPermission(target.id, 'perm-1', 'super-admin');
            expect(removed.permissions).toHaveLength(0);
            expect(mockUserPermissionsProvider.invalidatePermissions).toHaveBeenCalledTimes(2);
        });
    });

    describe('[method]: #setUserDeniedPermissions', () => {
        it('deve lançar AppError 404 se o usuário não for encontrado no banco de dados', async () => {
            await expect(userAccessService.setUserDeniedPermissions('id-inexistente', ['perm-1'])).rejects.toBeInstanceOf(AppError);
            await expect(userAccessService.setUserDeniedPermissions('id-inexistente', ['perm-1'])).rejects.toMatchObject({
                statusCode: 404,
                message: 'Usuário não encontrado na base de dados',
            });
        });

        it('deve lançar AppError 400 se algum ID de permissão enviado não existir no banco de dados', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            userDeniedPermissionsRepository.permissions.push({
                id: 'perm-valida-123',
                code: 'departments:delete',
                description: 'Deletar departamento',
                createdAt: new Date(),
                updatedAt: new Date(),
            });

            await expect(userAccessService.setUserDeniedPermissions(createdUser.id, ['perm-valida-123', 'perm-invalida-999'])).rejects.toMatchObject({
                statusCode: 400,
                message: 'Um ou mais IDs de permissão informados são inválidos ou não existem.',
            });
        });

        it('deve atribuir as permissões negadas com sucesso, invalidar o cache e retornar as permissões filtradas (Permitidas - Negadas)', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());
            userPermissionsRepository.users.push(createdUser as any);

            const perm1 = { id: 'perm-1', code: 'users:read', description: 'Ver usuários', createdAt: new Date(), updatedAt: new Date() };
            const perm2 = { id: 'perm-2', code: 'users:write', description: 'Criar usuários', createdAt: new Date(), updatedAt: new Date() };

            userPermissionsRepository.permissions.push(perm1, perm2);
            userDeniedPermissionsRepository.permissions.push(perm1, perm2);
            userPermissionsRepository.userPermissionsMap.set(createdUser.id, ['perm-1', 'perm-2']);

            const deniedById = 'admin-123';
            const result = await userAccessService.setUserDeniedPermissions(createdUser.id, ['perm-2'], deniedById);

            expect(result).toHaveProperty('id', createdUser.id);
            expect(result).not.toHaveProperty('passwordHash');
            expect(result.permissions).toHaveLength(1);
            expect(result.permissions[0].code).toBe('users:read');

            const savedDeniedPerms = userDeniedPermissionsRepository.userDeniedPermissionsMap.get(createdUser.id);
            expect(savedDeniedPerms).toEqual(['perm-2']);
            expect(mockUserPermissionsProvider.invalidatePermissions).toHaveBeenCalledWith(createdUser.id);
        });
    });

    describe('[methods]: #setUserDepartments, #addUserDepartment & #removeUserDepartment', () => {
        it('deve substituir, adicionar e remover departamentos do usuário invalidando cache', async () => {
            const target = await usersRepository.create(makeCreateUser());
            userPermissionsRepository.users.push(target as any);
            usersRepository.validDepartmentIds = new Set(['dep-1', 'dep-2']);

            const setResult = await userAccessService.setUserDepartments(target.id, ['dep-1'], 'super-admin');
            expect(setResult.departments.map((d) => d.id)).toEqual(['dep-1']);

            const addResult = await userAccessService.addUserDepartment(target.id, 'dep-2', 'super-admin');
            expect(addResult.departments.map((d) => d.id)).toEqual(['dep-1', 'dep-2']);

            const removeResult = await userAccessService.removeUserDepartment(target.id, 'dep-1', 'super-admin');
            expect(removeResult.departments.map((d) => d.id)).toEqual(['dep-2']);
            expect(mockUserPermissionsProvider.invalidatePermissions).toHaveBeenCalledTimes(3);
        });

        it('🔒 anti-escalação: deve bloquear vínculo de departamento que concede permissão que o ator não possui', async () => {
            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            const target = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            usersRepository.validDepartmentIds = new Set(['dep-admin']);
            usersRepository.departmentPermissionCodesMap.set('dep-admin', ['permissions:delete']);
            vi.spyOn(mockUserPermissionsProvider, 'getPermissions').mockResolvedValue(['userAccess:manage']);

            await expect(userAccessService.setUserDepartments(target.id, ['dep-admin'], actor.id)).rejects.toMatchObject({
                statusCode: 403,
            });
        });
    });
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
import { authMiddleware, authorize } from '@/common/composition-root';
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

userAccessRoutes.get('/:id', authMiddleware, authorize(['userAccess:show']), validateParamsMiddleware(idParamSchema), userAccessController.show);

userAccessRoutes.post(
    '/:id',
    authMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(setUserPermissionsDTOSchema),
    userAccessController.create,
);
userAccessRoutes.post(
    '/:id/permissions/:permissionId',
    authMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userPermissionParamsSchema),
    userAccessController.addPermission,
);
userAccessRoutes.delete(
    '/:id/permissions/:permissionId',
    authMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userPermissionParamsSchema),
    userAccessController.removePermission,
);

userAccessRoutes.post(
    '/deny/:id',
    authMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(setUserDeniedPermissionsDTOSchema),
    userAccessController.deny,
);
userAccessRoutes.post(
    '/deny/:id/:permissionId',
    authMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userPermissionParamsSchema),
    userAccessController.addDeniedPermission,
);
userAccessRoutes.delete(
    '/deny/:id/:permissionId',
    authMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userPermissionParamsSchema),
    userAccessController.removeDeniedPermission,
);

userAccessRoutes.put(
    '/:id/departments',
    authMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(setUserDepartmentsDTOSchema),
    userAccessController.setDepartments,
);
userAccessRoutes.post(
    '/:id/departments/:departmentId',
    authMiddleware,
    authorize(['userAccess:manage']),
    validateParamsMiddleware(userDepartmentParamsSchema),
    userAccessController.addDepartment,
);
userAccessRoutes.delete(
    '/:id/departments/:departmentId',
    authMiddleware,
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

# File: src\modules\users\tests\factories\users.factory.ts

```typescript
import { env } from '@/env';
import { RegisterUserDTO } from '../../schemas/users.schemas';
import { CreateUserDTO } from '../../types/users.types';

export function makeCreateUser(override: Partial<CreateUserDTO> = {}): CreateUserDTO {
    // Geramos um sufixo único para evitar conflito de e-mails em testes paralelos
    const uniqueId = Math.random().toString(36).substring(2, 9);

    return {
        firstName: 'John',
        lastName: 'Doe',
        email: `john.doe.${uniqueId}@example.com`,
        passwordHash: env.DUMMY_HASH, // Padrão seguro definido no seu .env de teste
        isEmailConfirmed: false,
        ...override, // 👈 A mágica: substitui qualquer campo padrão pelo que você passar
    };
}

export function makeCreateUserDTO(override: Partial<RegisterUserDTO> = {}): RegisterUserDTO {
    // Geramos um sufixo único para evitar conflito de e-mails em testes paralelos
    const uniqueId = Math.random().toString(36).substring(2, 9);

    return {
        firstName: 'John',
        lastName: 'Doe',
        email: `john.doe.${uniqueId}@example.com`,
        password: env.DUMMY_HASH, // Padrão seguro definido no seu .env de teste
        passwordConfirmation: env.DUMMY_HASH, // Padrão seguro definido no seu .env de teste
        departments: [],
        ...override, // 👈 A mágica: substitui qualquer campo padrão pelo que você passar
    };
}

```

# File: src\modules\users\tests\repositories\in-memory-users.repository.ts

```typescript
import { IUsersRepository } from '../../repositories/users.repository';
import { CreateUserDTO, UpdateUserDTO, User, UsersFilters, UsersFindManyResponse } from '../../types/users.types';

export class InMemoryUsersRepository implements IUsersRepository {
    public items: User[] = [];
    public validDepartmentIds: Set<string> = new Set();

    // Auxiliares para simular vínculos e permissões de departamentos nos testes
    public userDepartmentsMap: Map<string, string[]> = new Map();
    public departmentPermissionCodesMap: Map<string, string[]> = new Map();

    async checkDepartmentsExist(ids: string[]): Promise<boolean> {
        if (!ids || ids.length === 0) return true;
        return ids.every((id) => this.validDepartmentIds.has(id));
    }

    async getDepartmentsPermissionCodes(departmentIds: string[]): Promise<string[]> {
        const codes = departmentIds.flatMap((id) => this.departmentPermissionCodesMap.get(id) ?? []);
        return [...new Set(codes)];
    }

    async findMany(page: number, limit: number, filters?: UsersFilters): Promise<UsersFindManyResponse> {
        let filtered = [...this.items];

        if (filters?.search) {
            const term = filters.search.toLowerCase();
            filtered = filtered.filter((u) => u.firstName.toLowerCase().includes(term) || u.lastName.toLowerCase().includes(term) || u.email.toLowerCase().includes(term));
        }
        if (typeof filters?.isEmailConfirmed === 'boolean') {
            filtered = filtered.filter((u) => u.isEmailConfirmed === filters.isEmailConfirmed);
        }
        if (filters?.startDate) {
            filtered = filtered.filter((u) => u.createdAt >= filters.startDate!);
        }
        if (filters?.endDate) {
            filtered = filtered.filter((u) => u.createdAt <= filters.endDate!);
        }

        filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

        const offset = (page - 1) * limit;
        return {
            users: filtered.slice(offset, offset + limit),
            total: filtered.length,
        };
    }

    async findByEmail(email: string): Promise<User | null> {
        return this.items.find((u) => u.email === email) || null;
    }

    async findById(id: string): Promise<User | null> {
        return this.items.find((u) => u.id === id) || null;
    }

    // 👇 O Create agora retorna apenas a entidade User limpa, igual ao Drizzle
    async create(data: CreateUserDTO, _grantedById?: string): Promise<User> {
        const { departments: departmentsList, ...userData } = data;

        const newUser: User = {
            id: `user-${Math.random().toString(36).substring(2, 9)}`,
            isSuperUser: false,
            isEmailConfirmed: false,
            tokensRevokedAt: null,
            lastLoginAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
            ...userData,
            phone: userData.phone ?? null,
            totpSecret: userData.totpSecret ?? null,
            isTwoFactorEnabled: userData.isTwoFactorEnabled ?? false,
        };

        this.items.push(newUser);

        if (departmentsList && departmentsList.length > 0) {
            this.userDepartmentsMap.set(newUser.id, [...new Set(departmentsList)]);
        }

        return newUser;
    }

    async update(userId: string, data: UpdateUserDTO): Promise<User | null> {
        const index = this.items.findIndex((u) => u.id === userId);
        if (index === -1) return null;

        this.items[index] = {
            ...this.items[index],
            ...data,
            updatedAt: new Date(),
        };
        return this.items[index];
    }

    async delete(userId: string): Promise<void> {
        this.items = this.items.filter((u) => u.id !== userId);
        this.userDepartmentsMap.delete(userId);
    }

    async isUserSuperAdmin(userId: string): Promise<boolean> {
        return this.items.find((u) => u.id === userId)?.isSuperUser || false;
    }

    async getTokensRevokedAt(userId: string): Promise<Date | null> {
        return this.items.find((u) => u.id === userId)?.tokensRevokedAt || null;
    }

    async setTokensRevokedAt(userId: string, date: Date): Promise<void> {
        const user = this.items.find((u) => u.id === userId);
        if (user) user.tokensRevokedAt = date;
    }

    async updatePassword(userId: string, newPassword: string, isEmailConfirmed?: boolean): Promise<User> {
        const userIndex = this.items.findIndex((u) => u.id === userId);
        if (userIndex !== -1) {
            this.items[userIndex].passwordHash = newPassword;
            if (!isEmailConfirmed) this.items[userIndex].isEmailConfirmed = true;
        }
        return this.items[userIndex];
    }

    async updateLastLogin(userId: string, date: Date): Promise<void> {
        const user = this.items.find((u) => u.id === userId);
        if (user) user.lastLoginAt = date;
    }

    async confirmEmail(userId: string): Promise<void> {
        const user = this.items.find((u) => u.id === userId);
        if (user) {
            user.isEmailConfirmed = true;
            user.updatedAt = new Date();
        }
    }

    async updateTwoFactor(userId: string, totpSecret: string | null, isTwoFactorEnabled: boolean): Promise<User> {
        const index = this.items.findIndex((u) => u.id === userId);
        const updated: User = {
            ...this.items[index],
            totpSecret,
            isTwoFactorEnabled,
            updatedAt: new Date(),
        };
        this.items[index] = updated;
        return updated;
    }

    async transaction<T>(fn: (db: Parameters<Parameters<import('@/database').DatabaseType['transaction']>[0]>[0]) => Promise<T>): Promise<T> {
        return fn(undefined as unknown as Parameters<Parameters<import('@/database').DatabaseType['transaction']>[0]>[0]);
    }
}

```

# File: src\modules\users\tests\users.controller.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UsersController } from '../users.controller';
import { UserService } from '../users.service';
import { makeCreateUser, makeCreateUserDTO } from './factories/users.factory';

describe('[UNIT TEST]: Módulo de Usuários - Controller', () => {
    let usersController: UsersController;

    let mockUsersService: any;

    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;

    beforeEach(() => {
        mockUsersService = {
            getProfile: vi.fn(),
            getOwnPermissions: vi.fn(),
            registerUser: vi.fn(),
            confirmEmail: vi.fn(),
            resendConfirmEmail: vi.fn(),
        };

        usersController = new UsersController(mockUsersService as UserService);

        mockReq = {
            query: {},
            params: {},
            body: {},
            user: { id: 'user-123' } as any,
        };

        mockRes = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn(),
            send: vi.fn(),
            setHeader: vi.fn(),
        };
    });

    describe('[method]: #registerUser', () => {
        it('deve retornar o usuário criado', async () => {
            mockReq.body = { firstName: 'John', lastName: 'Doe', email: 'example@gmail.com', password: 'confirm@Password123', paswwordConfirmation: 'confirm@Password123' };

            const fakeUser = makeCreateUserDTO();
            mockUsersService.registerUser.mockResolvedValue(fakeUser);

            await usersController.registerUser(mockReq as Request, mockRes as Response);

            expect(mockUsersService.registerUser).toHaveBeenCalledWith(mockReq.body, 'user-123');
            expect(mockRes.status).toHaveBeenCalledWith(201);
            expect(mockRes.json).toHaveBeenCalledWith(fakeUser);
        });
    });

    describe('[method]: #getProfile', () => {
        it('deve retornar status 200 e o perfil do usuário logado', async () => {
            const fakeProfile = makeCreateUser({ id: 'user-123' });
            mockUsersService.getProfile.mockResolvedValue(fakeProfile);

            await usersController.showProfile(mockReq as Request, mockRes as Response);

            expect(mockUsersService.getProfile).toHaveBeenCalledWith(fakeProfile.id);
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(fakeProfile);
        });
    });

    describe('[method]: #showPermissions', () => {
        it('deve retornar status 200, Cache-Control: no-store e as permissões efetivas do usuário autenticado', async () => {
            const payload = { isSuperUser: false, permissions: ['departments:show', 'users:show'] };
            mockUsersService.getOwnPermissions.mockResolvedValue(payload);

            await usersController.showPermissions(mockReq as Request, mockRes as Response);

            expect(mockUsersService.getOwnPermissions).toHaveBeenCalledWith('user-123');
            expect(mockRes.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(payload);
        });
    });

    describe('[method]: #show', () => {
        it('deve extrair o id da rota, retornar status 200 e o corpo contendo o usuário achado', async () => {
            const fakeUser = makeCreateUser();

            mockReq.params = { id: fakeUser.id as string };
            mockUsersService.getProfile.mockResolvedValue(fakeUser);

            await usersController.show(mockReq as Request, mockRes as Response);

            expect(mockUsersService.getProfile).toHaveBeenCalledWith(fakeUser.id);
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith(fakeUser);
        });
    });

    describe('[method]: #confirmEmail', () => {
        it('deve retornar status 200 e uma mensagem de sucesso após validar o token', async () => {
            mockReq.body = { token: '798456-asfsafaf' };

            mockUsersService.confirmEmail.mockResolvedValue();
            await usersController.confirmEmail(mockReq as Request, mockRes as Response);

            expect(mockUsersService.confirmEmail).toHaveBeenCalledWith(mockReq.body?.token);
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({ message: 'E-mail confirmado com sucesso.' });
        });
    });

    describe('[method]: #resendConfirmationEmail', () => {
        it('deve retornar status 200 informando que o e-mail foi reenviado (sucesso silencioso)', async () => {
            mockReq.body = { email: '798456' };

            mockUsersService.resendConfirmEmail.mockResolvedValue();
            await usersController.resendConfirmationEmail(mockReq as Request, mockRes as Response);

            expect(mockUsersService.resendConfirmEmail).toHaveBeenCalledWith(mockReq.body?.email);
            expect(mockRes.status).toHaveBeenCalledWith(200);
            expect(mockRes.json).toHaveBeenCalledWith({ message: 'Um novo e-mail de confirmação foi enviado para o endereço informado.' });
        });
    });
});

```

# File: src\modules\users\tests\users.schemas.spec.ts

```typescript
import { describe, expect, it } from 'vitest';
import { confirmEmailSchema, registerUserSchema, resendConfirmationEmailSchema, updateOwnProfileSchema } from '../schemas/users.schemas';
import { makeCreateUserDTO } from './factories/users.factory';

describe('[UNIT TEST]: Módulo de Usuários - Schemas', () => {
    describe('[schema]: registerUserSchema', () => {
        describe('[property]: firstName', () => {
            it('deve retornar erro quando o campo firstName tiver menos de 2 caracteres', () => {
                const payload = makeCreateUserDTO({ firstName: 'A' });

                const result = registerUserSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O nome deve ter no mínimo 2 caracteres');
                }
            });
        });

        describe('[property]: lastName', () => {
            it('deve retornar erro quando o campo lastName tiver menos de 2 caracteres', () => {
                const payload = makeCreateUserDTO({ lastName: 'A' });

                const result = registerUserSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O sobrenome deve ter no mínimo 2 caracteres');
                }
            });
        });

        describe('[property]: email', () => {
            it('deve retornar erro quando o campo email não for um email válido', () => {
                const payload = makeCreateUserDTO({ email: 'ghost.com' });

                const result = registerUserSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('Formato de e-mail inválido');
                }
            });
        });

        describe('[property]: password', () => {
            it('deve retornar erro quando o campo password tiver menos de 8 caracteres', () => {
                const payload = makeCreateUserDTO({ password: 'A' });

                const result = registerUserSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('A senha deve ter no mínimo 8 caracteres');
                }
            });

            it('deve retornar erro quando o campo password não tiver nenhuma letra maiúscula', () => {
                const payload = makeCreateUserDTO({ password: 'abcdefgh@' });

                const result = registerUserSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('A senha deve conter pelo menos uma letra maiúscula');
                }
            });

            it('deve retornar erro quando o campo password não tiver nenhum caractere especial', () => {
                const payload = makeCreateUserDTO({ password: 'Abcdefgh' });

                const result = registerUserSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('A senha deve conter pelo menos um caractere especial');
                }
            });
        });

        describe('[property]: passwordConfirmation', () => {
            it('deve retornar erro quando o campo passwordConfirmation não estiver presente', () => {
                const originalPayload = makeCreateUserDTO();
                const { passwordConfirmation: _, ...payload } = originalPayload;

                const result = registerUserSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O campo de confirmação de senha é obrigatório, mas não foi encontrado');
                }
            });

            it('deve retornar erro quando o campo passwordConfirmation não for igual ao campo password', () => {
                const payload = makeCreateUserDTO({ passwordConfirmation: 'Abcdefgh' });

                const result = registerUserSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('As senhas não coincidem');
                }
            });
        });

        describe('[property]: departments', () => {
            it('deve retornar erro se o departments não for um array com uuid válido', () => {
                const payload = makeCreateUserDTO({ departments: ['Abcdefgh'] });

                const result = registerUserSchema.safeParse(payload);

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O ID dos departamentos não são UUIDs válidos.');
                }
            });
        });
    });

    describe('[schema]: confirmEmailSchema', () => {
        describe('[property]: token', () => {
            it('deve retornar erro quando o campo token não for enviado', () => {
                const result = confirmEmailSchema.safeParse({});

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('O campo token é obrigatório.');
                }
            });

            it('deve retornar erro quando o campo token não for de um formato válido', () => {
                const result = confirmEmailSchema.safeParse({ token: '78954' });

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('Token com formato inválido');
                }
            });
        });
    });

    describe('[schema]: resendConfirmationEmailSchema', () => {
        describe('[property]: email', () => {
            it('deve retornar erro quando o campo email não for de um formato válido', () => {
                const result = resendConfirmationEmailSchema.safeParse({ email: '78954.com' });

                expect(result.success).toBe(false);
                if (!result.success) {
                    expect(result.error.issues[0].message).toBe('Formato de e-mail inválido');
                }
            });
        });
    });

    describe('[schema]: updateOwnProfileSchema', () => {
        it('deve aceitar telefone formatado válido e capitalizar nome/sobrenome', () => {
            const result = updateOwnProfileSchema.safeParse({
                firstName: 'lucas',
                lastName: 'silva',
                phone: ' (11) 99888-7766 ',
            });

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data).toEqual({
                    firstName: 'Lucas',
                    lastName: 'Silva',
                    phone: '(11) 99888-7766',
                });
            }
        });

        it('deve converter string vazia em phone para null (permitindo limpar o telefone)', () => {
            const result = updateOwnProfileSchema.safeParse({ phone: '   ' });

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.phone).toBeNull();
            }
        });

        it('deve rejeitar telefone curto ou com caracteres inválidos', () => {
            expect(updateOwnProfileSchema.safeParse({ phone: '1234' }).success).toBe(false);
            expect(updateOwnProfileSchema.safeParse({ phone: '119999abcde' }).success).toBe(false);
        });
    });
});

```

# File: src\modules\users\tests\users.service.spec.ts

```typescript
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppError } from '@/common/exceptions/AppError';
import { IHashProvider } from '@/common/infra/providers/hash.provider';
import { ITokenProvider } from '@/common/infra/providers/token.provider';
import { InMemoryLoginAttemptsRepository } from '@/modules/authentication/tests/repositories/in-memory-login-attempts.repository';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserService } from '../users.service';
import { makeCreateUser, makeCreateUserDTO } from './factories/users.factory';
import { InMemoryUsersRepository } from './repositories/in-memory-users.repository';

describe('[UNIT TEST]: Módulo de Usuários - Service', () => {
    let usersService: UserService;
    let hashProvider: IHashProvider;
    let tokenProvider: ITokenProvider;

    let usersRepository: InMemoryUsersRepository;

    beforeEach(() => {
        usersRepository = new InMemoryUsersRepository();
        hashProvider = {
            hash: vi.fn(),
            compare: vi.fn(),
        };
        tokenProvider = {
            generate: vi.fn(),
            generatePasswordResetToken: vi.fn(),
            generateEmailConfirmationToken: vi.fn(),
            verify: vi.fn(),
            verifyPasswordResetToken: vi.fn(),
            verifyEmailConfirmationToken: vi.fn(),
            decode: vi.fn(),
        };

        usersService = new UserService(usersRepository, hashProvider, tokenProvider);
    });

    describe('[method]: #getProfile', () => {
        it('deve retornar AppError 404 se o id for de um usuário inexistente', async () => {
            await expect(usersService.getProfile('123')).rejects.toBeInstanceOf(AppError);
            await expect(usersService.getProfile('123')).rejects.toMatchObject({
                statusCode: 404,
                message: 'Usuário não encontrado.',
            });
        });
    });

    describe('[method]: #getOwnPermissions', () => {
        it('deve retornar AppError 404 se o usuário não existir', async () => {
            await expect(usersService.getOwnPermissions('id-inexistente')).rejects.toMatchObject({
                statusCode: 404,
                message: 'Usuário não encontrado.',
            });
        });

        it('deve retornar AppError 500 se o provedor de permissões não estiver configurado', async () => {
            const user = await usersRepository.create(makeCreateUser());

            await expect(usersService.getOwnPermissions(user.id)).rejects.toMatchObject({
                statusCode: 500,
                message: 'Provedor de permissões não configurado.',
            });
        });

        it('deve retornar permissões ordenadas e isSuperUser=false para usuário comum', async () => {
            const user = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            const mockPermissionsProvider = {
                getPermissions: vi.fn().mockResolvedValue(['users:show', 'departments:show']),
            } as any;
            const serviceWithPerms = new UserService(usersRepository, hashProvider, tokenProvider, mockPermissionsProvider);

            const result = await serviceWithPerms.getOwnPermissions(user.id);

            expect(mockPermissionsProvider.getPermissions).toHaveBeenCalledWith(user.id);
            expect(result).toEqual({
                isSuperUser: false,
                permissions: ['departments:show', 'users:show'],
            });
        });

        it('deve retornar isSuperUser=true e ["*"] quando o usuário for Super Admin', async () => {
            const superUser = await usersRepository.create(makeCreateUser({ isSuperUser: true }));
            const mockPermissionsProvider = {
                getPermissions: vi.fn().mockResolvedValue(['*']),
            } as any;
            const serviceWithPerms = new UserService(usersRepository, hashProvider, tokenProvider, mockPermissionsProvider);

            const result = await serviceWithPerms.getOwnPermissions(superUser.id);

            expect(result).toEqual({
                isSuperUser: true,
                permissions: ['*'],
            });
        });
    });

    describe('[method]: #registerUser', () => {
        it('deve retornar AppError 409 se o e-mail a ser cadastrado já estiver sendo utilizado por outro usuário', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());
            const makeUserDTO = makeCreateUserDTO({ email: createdUser.email });

            await expect(usersService.registerUser(makeUserDTO)).rejects.toBeInstanceOf(AppError);
            await expect(usersService.registerUser(makeUserDTO)).rejects.toMatchObject({
                statusCode: 409,
                message: 'Esse e-mail já está vinculado a uma conta cadastrada no sistema.',
            });
        });

        it('deve retornar AppError 400 quando no array de departamentos houver um id inexistente', async () => {
            usersRepository.validDepartmentIds = new Set(['department-1']);
            const payload = makeCreateUserDTO({ departments: ['dep-valido-123', 'dep-inexistente-999'] });

            await expect(usersService.registerUser(payload)).rejects.toBeInstanceOf(AppError);
            await expect(usersService.registerUser(payload)).rejects.toMatchObject({
                statusCode: 400,
                message: 'Um ou mais IDs de departamentos informados são inválidos ou não existem.',
            });
        });

        it('deve criar o usuário com sucesso quando todos os departamentos informados existirem e chamar a função de geração de token para confirmação de e-mail', async () => {
            usersRepository.validDepartmentIds = new Set(['dep-1', 'dep-2']);
            const payload = makeCreateUserDTO({ departments: ['dep-1', 'dep-2'] });

            const spyFunc = vi.spyOn(tokenProvider, 'generateEmailConfirmationToken');
            const result = await usersService.registerUser(payload);

            expect(spyFunc).toHaveBeenCalled();
            expect(result).toHaveProperty('id');
            expect(result.email).toBe(payload.email);

            const savedDepartments = usersRepository.userDepartmentsMap.get(result.id);
            expect(savedDepartments).toEqual(['dep-1', 'dep-2']);
        });
    });

    describe('[method]: #confirmEmail', () => {
        it('deve retornar AppError 400 se o token não puder ser decodificado', async () => {
            vi.spyOn(tokenProvider, 'decode').mockImplementation(() => {
                throw new Error('Invalid token format');
            });

            await expect(usersService.confirmEmail('token-malformado')).rejects.toMatchObject({
                statusCode: 400,
                message: 'Token de confirmação de e-mail inválido.',
            });
        });

        it('deve retornar AppError 400 se o token for decodificado, mas o purpose for diferente de email-confirmation', async () => {
            vi.spyOn(tokenProvider, 'decode').mockReturnValue({
                sub: '12345',
                purpose: 'reset-password', // Purpose errado!
            } as any);

            await expect(usersService.confirmEmail('token-com-purpose-errado')).rejects.toMatchObject({
                statusCode: 400,
                message: 'Token de confirmação de e-mail inválido.',
            });
        });

        it('deve retornar AppError 401 se o token tiver sub válido, mas o usuário não existir no banco (evita enumeração de userId)', async () => {
            vi.spyOn(tokenProvider, 'decode').mockReturnValue({
                sub: 'id-inexistente',
                purpose: 'email-confirmation',
            } as any);

            await expect(usersService.confirmEmail('token-sem-usuario')).rejects.toMatchObject({
                statusCode: 401,
                message: 'Token de confirmação inválido ou expirado.',
            });
        });

        it('deve retornar AppError 400 se o e-mail do usuário já estiver confirmado', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());
            await usersRepository.confirmEmail(createdUser.id);
            vi.spyOn(tokenProvider, 'decode').mockReturnValue({
                sub: createdUser.id,
                purpose: 'email-confirmation',
            } as any);

            await expect(usersService.confirmEmail('token-ja-confirmado')).rejects.toBeInstanceOf(AppError);
            await expect(usersService.confirmEmail('token-ja-confirmado')).rejects.toMatchObject({
                statusCode: 400,
                message: 'Este e-mail já foi confirmado anteriormente.',
            });
        });

        it('deve retornar AppError 401 se a assinatura do token for inválida ou o token estiver expirado', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            vi.spyOn(tokenProvider, 'decode').mockReturnValue({
                sub: createdUser.id,
                purpose: 'email-confirmation',
            } as any);
            vi.spyOn(tokenProvider, 'verifyEmailConfirmationToken').mockImplementation(() => {
                throw new Error('Token expired');
            });

            await expect(usersService.confirmEmail('token-expirado')).rejects.toMatchObject({
                statusCode: 401,
                message: 'Token de confirmação inválido ou expirado.',
            });
        });

        it('deve confirmar o e-mail do usuário com sucesso quando o token e a assinatura forem totalmente válidos', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            vi.spyOn(tokenProvider, 'decode').mockReturnValue({
                sub: createdUser.id,
                purpose: 'email-confirmation',
            } as any);
            vi.spyOn(tokenProvider, 'verifyEmailConfirmationToken').mockReturnValue({} as any);
            await usersService.confirmEmail('token-100-porcento-valido');

            const updatedUser = await usersRepository.findById(createdUser.id);
            expect(updatedUser?.isEmailConfirmed).toBe(true);
        });
    });

    describe('[method]: #resendConfirmEmail', () => {
        it('deve retornar sucesso silencioso caso o usuário não exista', async () => {
            const result = await usersService.resendConfirmEmail('ana-sucesso@example.com');

            expect(result).toBeUndefined();
        });

        it('deve retornar sucesso silencioso caso o usuário já tenha o e-mail confirmado', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            const result = await usersService.resendConfirmEmail(createdUser.email);

            expect(result).toBeUndefined();
        });

        it('deve chamar a função generateEmailConfirmationToken para gerar o novo token de confirmação do usuário', async () => {
            const createdUser = await usersRepository.create(makeCreateUser());

            const spyFunc = vi.spyOn(tokenProvider, 'generateEmailConfirmationToken');
            await usersService.resendConfirmEmail(createdUser.email);

            expect(spyFunc).toHaveBeenCalled();
        });
    });

    describe('[method]: #list', () => {
        it('deve retornar usuários paginados e sanitizados (sem passwordHash)', async () => {
            await usersRepository.create(makeCreateUser({ firstName: 'Alice', email: 'alice@example.com' }));
            await usersRepository.create(makeCreateUser({ firstName: 'Bob', email: 'bob@example.com' }));

            const result = await usersService.list(1, 10, { search: 'alice' });

            expect(result.users).toHaveLength(1);
            expect(result.users[0].email).toBe('alice@example.com');
            expect(result.users[0]).not.toHaveProperty('passwordHash');
            expect(result.meta).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
        });
    });

    describe('[method]: #updateOwnProfile', () => {
        it('deve atualizar firstName, lastName e phone do usuário autenticado', async () => {
            const user = await usersRepository.create(makeCreateUser({ firstName: 'Old', lastName: 'Name' }));

            const updated = await usersService.updateOwnProfile(user.id, {
                firstName: 'New',
                phone: '(11) 99999-8888',
            });

            expect(updated.firstName).toBe('New');
            expect(updated.lastName).toBe('Name');
            expect(updated.phone).toBe('(11) 99999-8888');
            expect(updated).not.toHaveProperty('passwordHash');
        });
    });

    describe('[method]: #updateUser', () => {
        it('deve desconfirmar e-mail e gerar novo token quando o e-mail é alterado', async () => {
            const user = await usersRepository.create(makeCreateUser({ email: 'old@example.com', isEmailConfirmed: true }));
            const spyToken = vi.spyOn(tokenProvider, 'generateEmailConfirmationToken');

            const updated = await usersService.updateUser(user.id, { email: 'new@example.com' });

            expect(updated.email).toBe('new@example.com');
            expect(updated.isEmailConfirmed).toBe(false);
            expect(spyToken).toHaveBeenCalledWith(user.id, false);
        });

        it('🔒 anti-escalação: deve bloquear não-super-admin de atualizar um Super Admin', async () => {
            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            const superAdmin = await usersRepository.create(makeCreateUser({ isSuperUser: true }));

            await expect(usersService.updateUser(superAdmin.id, { firstName: 'Hack' }, actor.id)).rejects.toMatchObject({
                statusCode: 403,
            });
        });
    });

    describe('[method]: #deleteUser', () => {
        it('deve impedir que o usuário exclua a própria conta pela rota administrativa', async () => {
            const user = await usersRepository.create(makeCreateUser());

            await expect(usersService.deleteUser(user.id, user.id)).rejects.toMatchObject({
                statusCode: 400,
            });
        });

        it('🔒 anti-escalação: deve impedir não-super-admin de excluir um Super Admin', async () => {
            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: false }));
            const superAdmin = await usersRepository.create(makeCreateUser({ isSuperUser: true }));

            await expect(usersService.deleteUser(superAdmin.id, actor.id)).rejects.toMatchObject({
                statusCode: 403,
            });
        });

        it('deve excluir usuário comum com sucesso e anonimizar seus registros em login_attempts (LGPD)', async () => {
            const loginAttemptsRepo = new InMemoryLoginAttemptsRepository();
            const serviceWithAudit = new UserService(usersRepository, hashProvider, tokenProvider, undefined, undefined, undefined, loginAttemptsRepo);

            const actor = await usersRepository.create(makeCreateUser({ isSuperUser: true }));
            const target = await usersRepository.create(makeCreateUser({ isSuperUser: false, email: 'delete-me@example.com' }));
            const other = await usersRepository.create(makeCreateUser({ isSuperUser: false, email: 'keep-me@example.com' }));

            await loginAttemptsRepo.generateAttempt('success', '203.0.113.10', 'SP', 'SP', 'BR', 'Windows', 'desktop', target.email, target.id);
            await loginAttemptsRepo.generateAttempt('fail', '203.0.113.11', 'RJ', 'RJ', 'BR', 'iOS', 'mobile', target.email, undefined);
            await loginAttemptsRepo.generateAttempt('success', '203.0.113.12', 'MG', 'MG', 'BR', 'Linux', 'desktop', other.email, other.id);

            await serviceWithAudit.deleteUser(target.id, actor.id);

            expect(await usersRepository.findById(target.id)).toBeNull();
            expect(loginAttemptsRepo.items[0]).toMatchObject({ userId: null, email: null, ipAddress: '0.0.0.0', city: null });
            expect(loginAttemptsRepo.items[1]).toMatchObject({ userId: null, email: null, ipAddress: '0.0.0.0', city: null });
            expect(loginAttemptsRepo.items[2]).toMatchObject({ userId: other.id, email: other.email, ipAddress: '203.0.113.12' });
        });
    });
});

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
import { hashProvider, tokenProvider, userPermissionsProvider, userSessionRevocationProvider } from '@/common/composition-root';
import { loginAttemptRepository, refreshTokenRepository, userRepository } from '@/database/repositories';
import { UsersController } from './users.controller';
import { UserService } from './users.service';

const userService = new UserService(
    userRepository,
    hashProvider,
    tokenProvider,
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

usersRoutes.get('/', authMiddleware, authorize(['users:show']), validateQueryMiddleware(usersListQuerySchema), usersController.list);
usersRoutes.get('/me', authMiddleware, emailConfirmationMiddleware, usersController.showProfile);
usersRoutes.get('/me/permission', authMiddleware, emailConfirmationMiddleware, usersController.showPermissions);
usersRoutes.patch('/me', authMiddleware, emailConfirmationMiddleware, validateDataMiddleware(updateOwnProfileSchema), usersController.updateOwnProfile);
usersRoutes.get('/:id', authMiddleware, authorize(['users:show']), validateParamsMiddleware(idParamSchema), usersController.show);
usersRoutes.patch('/:id', authMiddleware, authorize(['users:update']), validateParamsMiddleware(idParamSchema), validateDataMiddleware(updateUserSchema), usersController.update);
usersRoutes.delete('/:id', authMiddleware, authorize(['users:delete']), validateParamsMiddleware(idParamSchema), usersController.delete);
usersRoutes.post('/register', authMiddleware, authorize(['users:create']), usersLimiters.registerIp.middleware, validateDataMiddleware(registerUserSchema), usersController.registerUser);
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
        // TODO: Chamar futuro Provedor de E-mail (ex: emailProvider.send(...))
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
