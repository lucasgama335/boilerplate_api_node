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
