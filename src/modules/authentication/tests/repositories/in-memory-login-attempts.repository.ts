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
