# Documentação de Arquitetura e Funcionamento — `boilerplate-api`

Este documento explica como o projeto funciona de ponta a ponta: arquitetura, fluxo de requisições, sistemas internos (Autenticação, Sessões, RBAC, Rate Limiting, Observabilidade) e estrutura de pastas.

---

## 1. Visão Geral e Ciclo de Vida da Aplicação

A API é construída em **Node.js + TypeScript + Express 5**, utilizando **PostgreSQL (Drizzle ORM)** para persistência relacional e **Redis (ioredis)** para cache e rate limiting distribuído.

### Inicialização (`src/server.ts` → `src/common/app.ts`)
1. **`src/env/index.ts`**: É validado via **Zod** na importação. Se alguma variável obrigatória estiver ausente ou inválida, a aplicação encerra imediatamente (`process.exit(1)`).
2. **`src/server.ts`**: Executa `testDatabaseConnection()` (`SELECT 1` no pool do `pg`). Só sobe o servidor HTTP na porta `env.SERVER_PORT` se o PostgreSQL responder.
3. **`src/common/app.ts`**:
   - Inicializa o **Sentry** logo no topo do arquivo.
   - Configura `trust proxy` com `env.TRUST_PROXY_HOPS`.
   - Aplica **`helmet()`** (headers de segurança).
   - Aplica **`pinoHttp`** para logar todas as requisições HTTP (nível `info` para 2xx/3xx, `warn` para 4xx, `error` para 5xx).
   - Configura **`cors`** com `origin: env.FRONTEND_URL` e `credentials: true` (necessário para trafegar o cookie `refreshToken`).
   - Registra `cookieParser()` e `express.json()`.
   - Pluga o roteador central **`/api`** (`src/routes.ts`).
   - Registra o **`errorHandler`** global por último para interceptar qualquer erro lançado nas rotas/middlewares.

---

## 2. Estrutura de Pastas e Padrão dos Módulos

```text
src/
├── @types/                 # Extensões de tipagem do Express (ex: req.user)
├── common/
│   ├── app.ts              # Instância do Express e middlewares globais
│   ├── composition-root.ts # Instâncias compartilhadas (providers e middlewares)
│   ├── exceptions/         # AppError (erros operacionais com statusCode)
│   ├── http/middlewares/   # Auth, RBAC, validação Zod, Rate Limiter, Error Handler
│   ├── infra/              # Redis client e providers (Argon2, JWT, GeoIP, UA-Parser)
│   ├── schemas/            # Schemas Zod reutilizáveis (idParamSchema, paginação)
│   └── utils/              # Logger Pino, sanitizeBody, hashToken, setRefreshTokenCookie, simulateHashDelay
├── database/
│   ├── index.ts            # Pool do PostgreSQL + Drizzle ORM + tipo TransactionClient
│   ├── repositories.ts     # Instâncias únicas dos repositórios Drizzle
│   └── schema.ts           # Tabelas relacionais e enums do PostgreSQL
├── env/                    # Schema e validação das variáveis de ambiente
├── modules/                # Módulos de domínio
│   ├── authentication/
│   ├── departments/
│   ├── permissions/
│   ├── user-access/
│   └── users/
├── routes.ts               # Registro central dos módulos em /api
└── server.ts               # Entry point que testa o banco e inicia o servidor
```

### Anatomia de um Módulo (`src/modules/<modulo>/`)
Cada módulo segue uma separação clara em camadas:
- **`*.routes.ts`**: Define endpoints, rate limiters, middlewares de auth/permissão e validação Zod.
- **`*.controller.ts`**: Extrai dados de `req` (`body`, `params`, `query`, `cookies`, `user`), chama o Service e devolve a resposta HTTP.
- **`*.service.ts`**: Contém as regras de negócio; depende apenas de **interfaces** de repositórios e providers (inversão de dependência).
- **`repositories/*.repository.ts`**: Implementação concreta com Drizzle ORM (e interface `I*Repository`).
- **`schemas/*.schemas.ts`**: Schemas Zod para validação de entrada e geração de DTOs.
- **`types/*.types.ts`**: Tipos de domínio e helpers (como `toSafeUser`).
- **`*.composition.ts`**: Faz a ligação (*wiring*) entre repositórios, providers, service e controller.
- **`tests/`**: Testes unitários com Vitest usando `InMemory*Repository` (sem depender de Postgres ou Redis reais).

---

## 3. Fluxo de uma Requisição HTTP

```mermaid
flowchart LR
    A["Request"] --> B["Helmet / PinoHTTP / CORS / CookieParser / JSON"]
    B --> C["Rate Limiter (Redis + Fail-Open Memória)"]
    C --> D["authMiddleware (JWT + Revogação)"]
    D --> E["emailConfirmationMiddleware (Opcional)"]
    E --> F["authorize(['recurso:acao']) (RBAC)"]
    F --> G["validateData / Params / Query (Zod)"]
    G --> H["Controller -> Service -> Repository"]
    H --> I["Response / errorHandler"]
```

1. **Validação com Zod** (`validateDataMiddleware`, `validateParamsMiddleware`, `validateQueryMiddleware`):
   O `req.body` é substituído pelo retorno de `schema.parseAsync(req.body)`, removendo campos extras não declarados e garantindo tipos seguros antes de chegar ao Controller.
2. **Injeção de `req.user`**: O `authMiddleware` valida o Bearer token e define `req.user = { id: decoded.sub }`.

---

## 4. Sistemas Principais

### 4.1. Autenticação, Access Token e Refresh Token (`modules/authentication`)
O sistema usa **Access Token curto (JWT)** no header `Authorization: Bearer <token>` + **Refresh Token opaco** em cookie `httpOnly`.

- **Hash de Senha:** `Argon2Provider` (`argon2id`).
- **Anti-Timing Attack:**
  - No login (`loginUser`), mesmo se o e-mail não existir, a senha é comparada com `env.DUMMY_HASH` via Argon2 antes de retornar `401`.
  - Em `forgotPassword` e `resendConfirmEmail`, `simulateHashDelay` executa um hash dummy antes de responder de forma idêntica caso o usuário exista ou não.
- **Auditoria de Login (`login_attempts`):** Toda tentativa de login (sucesso ou falha, exceto e-mail não confirmado) registra IP, geolocalização (`geoip-lite`) e dispositivo/SO (`ua-parser-js`).
- **Refresh Token (Cookie + Banco):**
  - Gerado com 64 bytes aleatórios (`crypto.randomBytes(64)`).
  - Apenas o **hash SHA-256** (`hashToken`) é salvo na tabela `refresh_tokens`.
  - Enviado ao cliente via `setRefreshTokenCookie` (`httpOnly: true`, `sameSite: 'strict'`, `secure` em produção, `path: env.AUTH_ROUTE_PREFIX`).
- **Rotação Atômica, Grace Period e Reuse Detection (`refresh`):**
  - Ao renovar (`/api/auth/refresh`), o token atual é revogado **atomicamente** dentro de uma transação (`WHERE id = ... AND revoked_at IS NULL`) e um novo par (access + refresh) é emitido.
  - Se o token já estava revogado:
    - **Dentro do `GRACE_PERIOD_SECONDS` (padrão 20s):** tolera corridas legítimas de rede/abas concorrentes, **não rotaciona** o refresh token e devolve apenas um novo `accessToken`.
    - **Fora do `GRACE_PERIOD_SECONDS`:** considera reuso malicioso/roubo de sessão, revoga **todos** os refresh tokens do usuário e atualiza `tokensRevokedAt` (matando também os access tokens).

### 4.2. Revogação Global de Access Tokens (`UserSessionsRevocationProvider`)
Como JWTs são stateless, a revogação imediata de Access Tokens funciona via timestamp **`tokensRevokedAt`** na tabela `users`:
- O `ensureAuthenticatedMiddleware` verifica a assinatura do JWT e consulta `userSessionRevocationProvider.getRevokedAt(userId)` (cacheado no Redis por 5 minutos na chave `tokens-revoked-at:<userId>`, com fallback automático para o PostgreSQL se o Redis cair).
- Se `decoded.iat < Math.floor(revokedAt.getTime() / 1000)`, a requisição é bloqueada com `401`.
- Ao chamar `revokeAllTokens(userId)` (no reset de senha, troca de senha, `logout-all-devices` ou detecção de reuso), o banco é atualizado e a chave do Redis é invalidada.

### 4.3. Tokens de Uso Único com Segredo Dinâmico (`JsonWebTokenProvider`)
Para **Reset de Senha** e **Confirmação de E-mail**, os JWTs não são gravados no banco — eles se auto-invalidam quando o estado do usuário muda:
- **Reset de Senha:** assinado com `${JWT_SECRET}-${passwordHash}-${lastLoginAt}`. Se o usuário trocar a senha ou fizer login, o segredo muda e o token antigo deixa de ser válido.
- **Confirmação de E-mail:** assinado com `${JWT_SECRET}-${isEmailConfirmed}` e `purpose: 'email-confirmation'`. Assim que `isEmailConfirmed` vira `true`, o token expira logicamente na hora.

---

### 4.4. Controle de Acesso / RBAC (`modules/user-access`, `departments`, `permissions`)
O modelo de permissões combina **concessão direta**, **herança por departamento** e **negação explícita**:

1. **Super Admin (`users.isSuperUser = true`):** recebe `['*']` e passa direto por qualquer `authorize([...])`.
2. **Permissões Permitidas:** união (`UNION`) das permissões atribuídas diretamente ao usuário (`user_permissions`) com as permissões dos departamentos aos quais ele pertence (`user_departments` → `department_permissions`).
3. **Permissões Negadas (`user_denied_permissions`):** subtraídas da lista final. Ou seja, uma negação explícita sempre vence uma permissão herdada de departamento ou concedida manualmente.
4. **Lógica AND no middleware:** `authorize(['perm:a', 'perm:b'])` exige que o usuário possua **todas** as permissões listadas.
5. **Cache em Redis (`UserPermissionsProvider`):**
   - Armazena o array de códigos em `user-permissions:<userId>` por 300 segundos.
   - Se o Redis estiver fora do ar, aplica **fail-open** e consulta direto o PostgreSQL.
   - Alterações em permissões de usuário, departamentos ou códigos de permissão invalidam automaticamente o cache dos usuários afetados (em lotes de 500).

---

### 4.5. Rate Limiting com Fail-Open (`rate-limiter.middleware.ts` & `with-fail-open.ts`)
Rotas sensíveis possuem limitadores em duas camadas (por **IP** e por **e-mail/userId**), usando `RedisStore`:
- Se o Redis falhar por problema de infraestrutura, o wrapper `withFailOpen` captura o erro (envia alerta ao Sentry com throttle de 60s) e direciona a requisição para um **rate limiter equivalente em memória**, evitando derrubar a API.
- Após um login bem-sucedido, `authRateLimiter.resetLoginLimits` limpa apenas o contador da **conta (e-mail)**, mantendo o contador de **IP** intacto para evitar bypass de força bruta distribuída.

---

### 4.6. Tratamento de Erros e Observabilidade
- **`errorHandler` (`src/common/http/middlewares/error-handler-middleware.ts`):**
  1. `AppError` → retorna `statusCode` e mensagem operacional (não vai ao Sentry).
  2. `ZodError` → retorna `400` com lista `{ field, message }`.
  3. `SyntaxError` (JSON inválido) → retorna `400`.
  4. Erros do PostgreSQL conhecidos (`23505` unique, `23503` FK, `23502` not null, `22P02` formato inválido) → loga `warn` e retorna `400`/`409` amigável sem ir ao Sentry.
  5. Erros não tratados → sanitiza `req.body` com `sanitizeBody()`, envia para o **Sentry**, registra no **Pino** (`./logs/error-YYYY-MM-DD.log` com rotação diária/10MB) e retorna `500` genérico.
- **Proteção contra vazamento de dados:**
  - `logger.ts` usa `redact` para mascarar `authorization`, `cookie`, `set-cookie`, `body.password`, etc.
  - `toSafeUser()` remove `passwordHash` e `totpSecret` antes de retornar usuários na API.

---

## 5. Mapa de Rotas (`/api`)

| Prefixo | Arquivo | Principais Endpoints |
| :--- | :--- | :--- |
| `/api/auth` | `authentication.routes.ts` | `POST /login`, `POST /refresh`, `POST /forgot-password`, `POST /reset-password`, `POST /change-password`, `POST /logout`, `POST /logout-all-devices` |
| `/api/users` | `users.routes.ts` | `GET /me`, `GET /:id`, `POST /register`, `POST /confirm-email`, `POST /resend-confirmation-email` *(+ `GET /test-crash` fora de produção)* |
| `/api/departments` | `departments.routes.ts` | `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id` |
| `/api/permissions` | `permissions.routes.ts` | `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id` |
| `/api/userAccess` | `user-access.routes.ts` | `POST /:id` (definir permissões permitidas), `POST /deny/:id` (definir permissões negadas) |

---

## 6. Banco de Dados (`src/database/schema.ts`)

- **`users`**: Dados básicos, `passwordHash`, `isEmailConfirmed`, `isSuperUser`, `totpSecret`/`isTwoFactorEnabled` (campos preparados para 2FA futuro), `tokensRevokedAt`, `lastLoginAt`.
- **`refresh_tokens`**: `hashedToken` (único), `userId`, `expiresAt`, `revokedAt`, metadados de IP/localização/dispositivo.
- **`login_attempts`**: Histórico de logins (`success` / `fail`) com IP, localização e dispositivo.
- **`departments`**, **`permissions`**, **`user_departments`**, **`user_permissions`**, **`department_permissions`**, **`user_denied_permissions`**: Estrutura relacional do RBAC com índices únicos compostos para evitar duplicidade de vínculos.
