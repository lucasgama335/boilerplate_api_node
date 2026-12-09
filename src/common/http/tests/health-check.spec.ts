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
