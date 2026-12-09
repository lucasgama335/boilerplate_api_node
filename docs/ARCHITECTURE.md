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
- **`*.composition.ts`**: Faz a ligação (_wiring_) entre repositórios, providers, service e controller.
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

## 5. Mapa Completo de Rotas (`/api` e `/health`)

### 5.0. Infraestrutura (`/health` — `app.ts` / `health-check.ts`)

| Método & Rota | Proteção / Rate Limit | Funcionalidade                                                                                                                                                                                            |
| :------------ | :-------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /health` | Pública               | Verifica conectividade com PostgreSQL e Redis; retorna `200` (`ok`), `200` (`degraded` se apenas o Redis estiver indisponível, compatível com fail-open) ou `503` (`error` se o PostgreSQL estiver fora). |

### 5.1. Autenticação (`/api/auth` — `authentication.routes.ts`)

| Método & Rota                       | Proteção / Rate Limit                                                            | Funcionalidade                                                                                                                                                                                                                                                                            |
| :---------------------------------- | :------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/auth/login`              | Rate Limit (`loginIp`, `loginEmail`)                                             | Autentica via e-mail/senha (com proteção anti-timing attack via `DUMMY_HASH`), exige e-mail confirmado, registra tentativa em `login_attempts` (com GeoIP e User-Agent), reseta o limite da conta, retorna `accessToken` + `user` sanitizado e grava `refreshToken` em cookie `httpOnly`. |
| `POST /api/auth/refresh`            | Rate Limit (`refreshIp`)                                                         | Lê o cookie `refreshToken`, realiza rotação atômica em transação emitindo novo `accessToken` e novo cookie `refreshToken`. Dentro de `GRACE_PERIOD_SECONDS` suprime a rotação; fora do grace period detecta reuso e revoga todas as sessões do usuário.                                   |
| `POST /api/auth/forgot-password`    | Rate Limit (`forgotPasswordIp`, `forgotPasswordEmail`)                           | Executa `simulateHashDelay` (anti-enumeração) e gera JWT de reset com segredo dinâmico (`passwordHash` + `lastLoginAt`). _(Em `development`, imprime no console; falta provedor de e-mail.)_                                                                                              |
| `POST /api/auth/reset-password`     | Rate Limit (`resetPasswordIp`)                                                   | Valida o JWT dinâmico de reset, atualiza a senha com Argon2 e revoga todos os access tokens (`tokensRevokedAt`) e refresh tokens do usuário.                                                                                                                                              |
| `POST /api/auth/change-password`    | `authMiddleware`, `emailConfirmationMiddleware`, Rate Limit (`changePasswordId`) | Valida a senha atual, atualiza para a nova senha, revoga sessões antigas (preservando o refresh token atual se enviado no cookie) e retorna um novo `accessToken`.                                                                                                                        |
| `POST /api/auth/logout`             | `authMiddleware`                                                                 | Valida a titularidade do `refreshToken` do cookie (`tokenRecord.userId === req.user.id`), revoga-o no banco e limpa o cookie.                                                                                                                                                             |
| `POST /api/auth/logout-all-devices` | `authMiddleware`                                                                 | Revoga todos os access tokens (`tokensRevokedAt`) e todos os refresh tokens do usuário; se `keepCurrentSession: true`, preserva o refresh token atual e retorna um novo `accessToken`.                                                                                                    |
| `GET /api/auth/sessions`            | `authMiddleware`, `emailConfirmationMiddleware`                                  | Lista sessões ativas (refresh tokens válidos e não revogados) do usuário autenticado, sem expor `hashedToken` e marcando `isCurrent`.                                                                                                                                                     |
| `DELETE /api/auth/sessions/:id`     | `authMiddleware`, `emailConfirmationMiddleware`                                  | Revoga uma sessão específica por UUID (validando que pertence ao usuário autenticado).                                                                                                                                                                                                    |
| `GET /api/auth/login-attempts`      | `authMiddleware`, `emailConfirmationMiddleware`                                  | Lista o histórico paginado de tentativas de login (`login_attempts`) do usuário autenticado.                                                                                                                                                                                              |

### 5.2. Usuários (`/api/users` — `users.routes.ts`)

| Método & Rota                               | Proteção / Rate Limit                                                      | Funcionalidade                                                                                                                                                                                                             |
| :------------------------------------------ | :------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/users`                            | `authMiddleware`, `authorize(['users:show'])`                              | Lista usuários paginados e sanitizados com filtros (`search`, `isEmailConfirmed`, `startDate`, `endDate`).                                                                                                                 |
| `GET /api/users/me`                         | `authMiddleware`, `emailConfirmationMiddleware`                            | Retorna o perfil sanitizado (`SafeUser`) do usuário autenticado.                                                                                                                                                           |
| `GET /api/users/me/permission`              | `authMiddleware`, `emailConfirmationMiddleware`                            | Retorna as permissões efetivas do usuário autenticado (`{ isSuperUser, permissions }`) com `Cache-Control: no-store` para controle de UI no frontend.                                                                      |
| `PATCH /api/users/me`                       | `authMiddleware`, `emailConfirmationMiddleware`                            | Atualiza dados básicos (`firstName`, `lastName`) do próprio perfil autenticado.                                                                                                                                            |
| `GET /api/users/:id`                        | `authMiddleware`, `authorize(['users:show'])`                              | Retorna o perfil sanitizado de um usuário específico por UUID.                                                                                                                                                             |
| `PATCH /api/users/:id`                      | `authMiddleware`, `authorize(['users:update'])`                            | Atualiza dados de um usuário (com proteção anti-escalação para contas `isSuperUser`); caso o e-mail mude, marca `isEmailConfirmed = false`, revoga sessões ativas e gera novo token de confirmação.                        |
| `DELETE /api/users/:id`                     | `authMiddleware`, `authorize(['users:delete'])`                            | Remove um usuário (impede autoexclusão e exclusão de `isSuperUser` por não-super-admin), revoga sessões e invalida cache de permissões.                                                                                    |
| `POST /api/users/register`                  | `authMiddleware`, `authorize(['users:create'])`, Rate Limit (`registerIp`) | Cria um novo usuário (com vínculo opcional a `departments` existentes e validação anti-escalação de privilégio) e gera token de confirmação de e-mail. _(Em `development`, imprime no console; falta provedor de e-mail.)_ |
| `POST /api/users/confirm-email`             | Rate Limit (`confirmEmailIp`)                                              | Valida o JWT de confirmação (`purpose: 'email-confirmation'` e segredo dinâmico com `isEmailConfirmed`) e ativa `isEmailConfirmed = true`.                                                                                 |
| `POST /api/users/resend-confirmation-email` | Rate Limit (`resendConfirmationEmailIp`, `resendConfirmationEmailAccount`) | Executa `simulateHashDelay` e gera novo token de confirmação de e-mail caso a conta exista e ainda não esteja confirmada (retorno silencioso para evitar enumeração).                                                      |
| `GET /api/users/test-crash`                 | Apenas quando `NODE_ENV !== 'production'`                                  | Rota auxiliar de debug que força um erro não tratado para testar o `errorHandler` e o Sentry.                                                                                                                              |

### 5.3. Departamentos (`/api/departments` — `departments.routes.ts`)

| Método & Rota                 | Proteção / Rate Limit                                 | Funcionalidade                                                                                                                               |
| :---------------------------- | :---------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/departments`        | `authMiddleware`, `authorize(['departments:show'])`   | Lista departamentos paginados com filtros (`name`, `startDate`, `endDate`, `withPermissions`).                                               |
| `GET /api/departments/:id`    | `authMiddleware`, `authorize(['departments:show'])`   | Retorna os detalhes de um departamento e suas permissões associadas.                                                                         |
| `POST /api/departments`       | `authMiddleware`, `authorize(['departments:create'])` | Cria um departamento e associa as permissões informadas (validando existência prévia dos IDs).                                               |
| `PATCH /api/departments/:id`  | `authMiddleware`, `authorize(['departments:update'])` | Atualiza nome/descrição e/ou substitui permissões do departamento; se as permissões mudarem, invalida o cache Redis dos usuários vinculados. |
| `DELETE /api/departments/:id` | `authMiddleware`, `authorize(['departments:delete'])` | Remove o departamento e invalida o cache Redis de permissões dos usuários afetados.                                                          |

### 5.4. Permissões (`/api/permissions` — `permissions.routes.ts`)

| Método & Rota                 | Proteção / Rate Limit                                 | Funcionalidade                                                                                                                              |
| :---------------------------- | :---------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/permissions`        | `authMiddleware`, `authorize(['permissions:show'])`   | Lista permissões paginadas com filtros (`code`, `startDate`, `endDate`).                                                                    |
| `GET /api/permissions/:id`    | `authMiddleware`, `authorize(['permissions:show'])`   | Retorna os detalhes de uma permissão por UUID.                                                                                              |
| `POST /api/permissions`       | `authMiddleware`, `authorize(['permissions:create'])` | Cria uma nova permissão (`code` no padrão `recurso:acao` e `description`).                                                                  |
| `PATCH /api/permissions/:id`  | `authMiddleware`, `authorize(['permissions:update'])` | Atualiza `code`/`description`; se o `code` mudar, invalida o cache Redis dos usuários que possuem a permissão (direta ou via departamento). |
| `DELETE /api/permissions/:id` | `authMiddleware`, `authorize(['permissions:delete'])` | Remove a permissão e invalida o cache Redis dos usuários afetados.                                                                          |

### 5.5. Acesso de Usuários (`/api/userAccess` — `user-access.routes.ts`)

| Método & Rota                                          | Proteção / Rate Limit                                | Funcionalidade                                                                                                                                             |
| :----------------------------------------------------- | :--------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/userAccess/:id`                              | `authMiddleware`, `authorize(['userAccess:show'])`   | Retorna a visão completa de acessos do usuário (`departments`, `directPermissions`, `departmentPermissions`, `deniedPermissions`, `effectivePermissions`). |
| `POST /api/userAccess/:id`                             | `authMiddleware`, `authorize(['userAccess:manage'])` | Substitui a lista de permissões concedidas diretamente ao usuário (`user_permissions`) com travas anti-escalação e invalida o cache Redis.                 |
| `POST /api/userAccess/:id/permissions/:permissionId`   | `authMiddleware`, `authorize(['userAccess:manage'])` | Concede uma única permissão direta ao usuário (idempotente) com travas anti-escalação e invalida o cache.                                                  |
| `DELETE /api/userAccess/:id/permissions/:permissionId` | `authMiddleware`, `authorize(['userAccess:manage'])` | Remove uma única permissão direta do usuário e invalida o cache.                                                                                           |
| `POST /api/userAccess/deny/:id`                        | `authMiddleware`, `authorize(['userAccess:manage'])` | Substitui a lista de permissões explicitamente negadas (`user_denied_permissions`), invalida o cache Redis e retorna as permissões efetivas resultantes.   |
| `POST /api/userAccess/deny/:id/:permissionId`          | `authMiddleware`, `authorize(['userAccess:manage'])` | Adiciona uma única negação explícita ao usuário e invalida o cache.                                                                                        |
| `DELETE /api/userAccess/deny/:id/:permissionId`        | `authMiddleware`, `authorize(['userAccess:manage'])` | Remove uma única negação explícita do usuário e invalida o cache.                                                                                          |
| `PUT /api/userAccess/:id/departments`                  | `authMiddleware`, `authorize(['userAccess:manage'])` | Substitui os departamentos vinculados ao usuário (`user_departments`) com travas anti-escalação e invalida o cache.                                        |
| `POST /api/userAccess/:id/departments/:departmentId`   | `authMiddleware`, `authorize(['userAccess:manage'])` | Vincula um departamento ao usuário e invalida o cache.                                                                                                     |
| `DELETE /api/userAccess/:id/departments/:departmentId` | `authMiddleware`, `authorize(['userAccess:manage'])` | Remove o vínculo de um departamento do usuário e invalida o cache.                                                                                         |

### 5.6. Consentimentos e Termos (`/api/consents` — `consents.routes.ts`)

| Método & Rota                   | Proteção / Rate Limit                                                     | Funcionalidade                                                                                                                                                                                                                                         |
| :------------------------------ | :------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/consents/me`          | `authMiddleware`, `emailConfirmationMiddleware`                           | Retorna os consentimentos ativos (`active`) e o histórico completo de aceites e revogações (`history`) do usuário autenticado.                                                                                                                         |
| `POST /api/consents/me`         | `authMiddleware`, `emailConfirmationMiddleware`, Rate Limit (`writeUser`) | Registra o aceite de um termo/consentimento (`terms_of_service`, `privacy_policy`, `marketing`, `data_processing`) com versão, IP e `User-Agent`, revogando automaticamente versões anteriores do mesmo tipo e preservando o histórico (LGPD Art. 8º). |
| `DELETE /api/consents/me/:type` | `authMiddleware`, `emailConfirmationMiddleware`, Rate Limit (`writeUser`) | Revoga o consentimento ativo do tipo informado (`revokedAt = now()`), mantendo o registro histórico para auditoria (LGPD Art. 18, IX).                                                                                                                 |
| `GET /api/consents/users/:id`   | `authMiddleware`, `authorize(['users:show'])`                             | Permite consulta administrativa / auditoria dos consentimentos ativos e do histórico de um usuário específico por UUID.                                                                                                                                |

---

## 6. Banco de Dados (`src/database/schema.ts`)

- **`users`**: Dados básicos, `passwordHash`, `isEmailConfirmed`, `isSuperUser`, `totpSecret`/`isTwoFactorEnabled` (campos preparados para 2FA futuro), `tokensRevokedAt`, `lastLoginAt`.
- **`refresh_tokens`**: `hashedToken` (único), `userId`, `expiresAt`, `revokedAt`, metadados de IP/localização/dispositivo.
- **`login_attempts`**: Histórico de logins (`success` / `fail`) com IP, localização e dispositivo.
- **`departments`**, **`permissions`**, **`user_departments`**, **`user_permissions`**, **`department_permissions`**, **`user_denied_permissions`**: Estrutura relacional do RBAC com índices únicos compostos para evitar duplicidade de vínculos.
- **`user_consents`**: Registro de aceite e revogação de termos/consentimentos (`type` via enum `consent_type`, `version`, `ipAddress`, `userAgent`, `acceptedAt`, `revokedAt`) vinculado a `users` (`onDelete: 'cascade'`).

---

## 7. TODO — Sistemas Pendentes (Implementação Futura)

- [ ] **Autenticação em Dois Fatores (2FA / TOTP):**
    - As colunas `totpSecret` e `isTwoFactorEnabled` já existem em `users` (e `totpSecret` já é ocultado por `toSafeUser` e `sanitizeBody`), faltando implementar o fluxo completo: geração de segredo TOTP + QR Code, confirmação/ativação do 2FA, desafio de segundo fator no `login`, desativação e códigos de recuperação (_backup codes_).
- [ ] **Provedor de E-mail (`EmailProvider`):**
    - Há `TODO`s em `AuthenticationService.createResetPassword` e `UserService.registerUser` / `updateUser` / `resendConfirmEmail`. Atualmente os tokens de reset de senha e confirmação de e-mail são apenas logados no console em `NODE_ENV === 'development'`.

---

## 8. Checklist Técnico de Adequação à LGPD (Lei nº 13.709/2018)

- [x] **Restringir envio de PII ao Sentry e logs:** `error-handler-middleware.ts` omite `req.body` do `Sentry.captureException` em `production` e `sanitizeBody` mascara credenciais e PII (`email`, `firstName`, `lastName`, `cpf`, `cnpj`, `rg`, `phone`, `birthDate`, `address`, `cep`, etc.).
- [x] **Política de retenção de arquivos de log:** `pino-roll` em `src/common/utils/logger.ts` configurado com `limit: { count: 30, removeOtherLogFiles: true }` e `redact` ampliado para PII.
- [x] **Anonimização de `login_attempts` na exclusão de usuário:** `UserService.deleteUser` chama `loginAttemptsRepository.anonymizeByUser(id, email)` removendo `userId`, `email`, `ipAddress` (`0.0.0.0`), geolocalização e dispositivo.
- [ ] **Trilha de Auditoria (Audit Log — Art. 37):** criar tabela e serviço/middleware de auditoria para ações administrativas e leituras/alterações de dados pessoais (quem, quando, qual recurso, IP).
- [x] **Registro de Consentimentos / Termos (Art. 8º):** tabela `user_consents` e módulo `src/modules/consents` (`/api/consents`) registrando aceite e revogação de Termos de Uso, Política de Privacidade, Marketing e Tratamento de Dados (versão, data/hora, IP, `User-Agent` e histórico preservado).
- [ ] **Exportação de Dados do Titular e Autoexclusão/Anonimização (Art. 18, V e VI):** criar `GET /api/users/me/export` (portabilidade em JSON) e fluxo de solicitação de exclusão/anonimização pelo próprio titular (considerando retenção legal obrigatória de prontuários no contexto de clínica — Lei nº 13.787/2018).
- [ ] **Criptografia de `totpSecret` em repouso e TLS em produção:** ao implementar o 2FA, criptografar `totpSecret` com AES-256-GCM (chave dedicada no `.env`) e exigir TLS nas conexões PostgreSQL (`sslmode=require`) e Redis (`tls`) em produção.
