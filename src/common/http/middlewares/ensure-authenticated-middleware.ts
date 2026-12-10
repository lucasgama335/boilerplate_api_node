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
