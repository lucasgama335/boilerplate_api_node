// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
import fs from 'node:fs';
import path from 'node:path';

function toKebabCase(input: string): string {
    return input
        .trim()
        .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
        .replace(/[\s_]+/g, '-')
        .toLowerCase();
}

function toCamelCase(kebab: string): string {
    return kebab.replace(/-([a-z0-9])/g, (_, char: string) => char.toUpperCase());
}

function toPascalCase(camel: string): string {
    return camel.charAt(0).toUpperCase() + camel.slice(1);
}

function parseArgs() {
    const args = process.argv.slice(2).filter((arg) => arg !== '--');
    const rawName = args[0];

    if (!rawName || !/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(rawName)) {
        console.error('❌ Uso: npm run gen:module -- <nome-do-modulo>');
        console.error('   Exemplo: npm run gen:module -- appointments');
        console.error('   Exemplo: npm run gen:module -- medical-records');
        process.exit(1);
    }

    const kebab = toKebabCase(rawName);
    const camel = toCamelCase(kebab);
    const pascal = toPascalCase(camel);

    return { kebab, camel, pascal };
}

function buildFiles(kebab: string, camel: string, pascal: string): Record<string, string> {
    return {
        [`types/${kebab}.types.ts`]: `export interface ${pascal} {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface Create${pascal}DTO {
    // TODO: definir campos de criação
    [key: string]: unknown;
}

export interface Update${pascal}DTO {
    // TODO: definir campos de atualização
    [key: string]: unknown;
}

export interface ${pascal}Filters {
    startDate?: Date;
    endDate?: Date;
}

export interface ${pascal}FindManyResponse {
    items: ${pascal}[];
    total: number;
}
`,

        [`schemas/${kebab}.schemas.ts`]: `import { createPaginationSchema } from '@/common/schemas/common.schemas';
import z from 'zod';

export const ${camel}CreateSchema = z.object({
    // TODO: definir validações de criação
});

export const ${camel}UpdateSchema = z.object({
    // TODO: definir validações de atualização
});

export const ${camel}ListQuerySchema = createPaginationSchema().extend({
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
});

export type ${pascal}ListQuery = z.infer<typeof ${camel}ListQuerySchema>;
`,

        [`repositories/${kebab}.repository.ts`]: `import { DatabaseType } from '@/database';
import { Create${pascal}DTO, ${pascal}, ${pascal}Filters, ${pascal}FindManyResponse, Update${pascal}DTO } from '../types/${kebab}.types';

export interface I${pascal}Repository {
    findMany(page: number, limit: number, filters?: ${pascal}Filters): Promise<${pascal}FindManyResponse>;
    findById(id: string): Promise<${pascal} | null>;
    create(data: Create${pascal}DTO): Promise<${pascal}>;
    update(id: string, data: Update${pascal}DTO): Promise<${pascal} | null>;
    delete(id: string): Promise<void>;
}

export class Drizzle${pascal}Repository implements I${pascal}Repository {
    constructor(private readonly db: DatabaseType) {}

    async findMany(_page: number, _limit: number, _filters?: ${pascal}Filters): Promise<${pascal}FindManyResponse> {
        void this.db;
        // TODO: implementar consulta paginada no Drizzle
        return { items: [], total: 0 };
    }

    async findById(_id: string): Promise<${pascal} | null> {
        // TODO: implementar busca por ID no Drizzle
        return null;
    }

    async create(_data: Create${pascal}DTO): Promise<${pascal}> {
        // TODO: implementar inserção no Drizzle
        throw new Error('Método create não implementado.');
    }

    async update(_id: string, _data: Update${pascal}DTO): Promise<${pascal} | null> {
        // TODO: implementar atualização no Drizzle
        return null;
    }

    async delete(_id: string): Promise<void> {
        // TODO: implementar remoção no Drizzle
    }
}
`,

        [`${kebab}.service.ts`]: `import { AppError } from '@/common/exceptions/AppError';
import { I${pascal}Repository } from './repositories/${kebab}.repository';
import { Create${pascal}DTO, ${pascal}, ${pascal}Filters, Update${pascal}DTO } from './types/${kebab}.types';

export class ${pascal}Service {
    constructor(private readonly ${camel}Repository: I${pascal}Repository) {}

    async list(page: number, limit: number, filters?: ${pascal}Filters) {
        const { items, total } = await this.${camel}Repository.findMany(page, limit, filters);
        const totalPages = Math.ceil(total / limit) || 1;

        return {
            ${camel}: items,
            meta: {
                page,
                limit,
                total,
                totalPages,
            },
        };
    }

    async show(id: string): Promise<${pascal}> {
        const record = await this.${camel}Repository.findById(id);
        if (!record) {
            throw new AppError('Registro não encontrado em nossa base de dados.', 404);
        }

        return record;
    }

    async create(data: Create${pascal}DTO): Promise<${pascal}> {
        return this.${camel}Repository.create(data);
    }

    async update(id: string, data: Update${pascal}DTO): Promise<${pascal}> {
        if (Object.keys(data).length === 0) {
            throw new AppError('Nenhum campo foi enviado para atualização.', 400);
        }

        const existing = await this.${camel}Repository.findById(id);
        if (!existing) {
            throw new AppError('Registro não encontrado em nossa base de dados.', 404);
        }

        const updated = await this.${camel}Repository.update(id, data);
        if (!updated) {
            throw new AppError('Ocorreu algum problema durante a atualização do registro.', 500);
        }

        return updated;
    }

    async delete(id: string): Promise<void> {
        const existing = await this.${camel}Repository.findById(id);
        if (!existing) {
            throw new AppError('Registro não encontrado em nossa base de dados.', 404);
        }

        await this.${camel}Repository.delete(id);
    }
}
`,

        [`${kebab}.controller.ts`]: `import { Request, Response } from 'express';
import { ${pascal}Service } from './${kebab}.service';
import { ${pascal}ListQuery } from './schemas/${kebab}.schemas';

export class ${pascal}Controller {
    constructor(private readonly ${camel}Service: ${pascal}Service) {}

    list = async (req: Request, res: Response): Promise<Response> => {
        const { page, limit, startDate, endDate } = req.query as unknown as ${pascal}ListQuery;
        const result = await this.${camel}Service.list(page, limit, { startDate, endDate });

        return res.status(200).json(result);
    };

    show = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };
        const item = await this.${camel}Service.show(id);

        return res.status(200).json({ item });
    };

    create = async (req: Request, res: Response): Promise<Response> => {
        const item = await this.${camel}Service.create(req.body);

        return res.status(201).json({ item });
    };

    update = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };
        const item = await this.${camel}Service.update(id, req.body);

        return res.status(200).json({ item });
    };

    delete = async (req: Request, res: Response): Promise<Response> => {
        const { id } = req.params as { id: string };
        await this.${camel}Service.delete(id);

        return res.status(200).json({});
    };
}
`,

        [`${kebab}.limiters.ts`]: `import { createRateLimiter } from '@/common/composition-root';

const WINDOW_MS = 15 * 60 * 1000;

export const ${camel}Limiters = {
    writeIp: createRateLimiter({ scope: 'ip', windowMs: WINDOW_MS, max: 30, prefix: 'rl:${kebab}:ip:write:' }),
} as const;
`,

        [`${kebab}.composition.ts`]: `import { databaseInstance } from '@/database';
import { ${pascal}Controller } from './${kebab}.controller';
import { ${pascal}Service } from './${kebab}.service';
import { Drizzle${pascal}Repository } from './repositories/${kebab}.repository';

const ${camel}Repository = new Drizzle${pascal}Repository(databaseInstance);
const ${camel}Service = new ${pascal}Service(${camel}Repository);

export const ${camel}Controller = new ${pascal}Controller(${camel}Service);
`,

        [`${kebab}.routes.ts`]: `import { authMiddleware, authorize } from '@/common/composition-root';
import { validateDataMiddleware } from '@/common/http/middlewares/validate-data-middleware';
import { validateParamsMiddleware } from '@/common/http/middlewares/validate-params-middleware';
import { validateQueryMiddleware } from '@/common/http/middlewares/validate-query-middleware';
import { idParamSchema } from '@/common/schemas/common.schemas';
import { Router } from 'express';
import { ${camel}Controller } from './${kebab}.composition';
import { ${camel}Limiters } from './${kebab}.limiters';
import { ${camel}CreateSchema, ${camel}ListQuerySchema, ${camel}UpdateSchema } from './schemas/${kebab}.schemas';

export const ${camel}Routes = Router();

${camel}Routes.get('/', authMiddleware, authorize(['${camel}:show']), validateQueryMiddleware(${camel}ListQuerySchema), ${camel}Controller.list);
${camel}Routes.get('/:id', authMiddleware, authorize(['${camel}:show']), validateParamsMiddleware(idParamSchema), ${camel}Controller.show);
${camel}Routes.post(
    '/',
    authMiddleware,
    authorize(['${camel}:create']),
    ${camel}Limiters.writeIp.middleware,
    validateDataMiddleware(${camel}CreateSchema),
    ${camel}Controller.create,
);
${camel}Routes.patch(
    '/:id',
    authMiddleware,
    authorize(['${camel}:update']),
    ${camel}Limiters.writeIp.middleware,
    validateParamsMiddleware(idParamSchema),
    validateDataMiddleware(${camel}UpdateSchema),
    ${camel}Controller.update,
);
${camel}Routes.delete('/:id', authMiddleware, authorize(['${camel}:delete']), validateParamsMiddleware(idParamSchema), ${camel}Controller.delete);
`,

        [`tests/repositories/in-memory-${kebab}.repository.ts`]: `import { randomUUID } from 'node:crypto';
import { I${pascal}Repository } from '../../repositories/${kebab}.repository';
import { Create${pascal}DTO, ${pascal}, ${pascal}Filters, ${pascal}FindManyResponse, Update${pascal}DTO } from '../../types/${kebab}.types';

export class InMemory${pascal}Repository implements I${pascal}Repository {
    public items: ${pascal}[] = [];

    async findMany(page: number, limit: number, _filters?: ${pascal}Filters): Promise<${pascal}FindManyResponse> {
        const offset = (page - 1) * limit;
        const paginated = this.items.slice(offset, offset + limit);

        return {
            items: paginated,
            total: this.items.length,
        };
    }

    async findById(id: string): Promise<${pascal} | null> {
        return this.items.find((item) => item.id === id) || null;
    }

    async create(_data: Create${pascal}DTO): Promise<${pascal}> {
        const now = new Date();
        const item: ${pascal} = {
            id: randomUUID(),
            createdAt: now,
            updatedAt: now,
        };
        this.items.push(item);
        return item;
    }

    async update(id: string, _data: Update${pascal}DTO): Promise<${pascal} | null> {
        const index = this.items.findIndex((item) => item.id === id);
        if (index === -1) return null;

        const updated: ${pascal} = {
            ...this.items[index],
            updatedAt: new Date(),
        };
        this.items[index] = updated;
        return updated;
    }

    async delete(id: string): Promise<void> {
        this.items = this.items.filter((item) => item.id !== id);
    }
}
`,

        [`tests/${kebab}.service.spec.ts`]: `import { AppError } from '@/common/exceptions/AppError';
import { beforeEach, describe, expect, it } from 'vitest';
import { ${pascal}Service } from '../${kebab}.service';
import { InMemory${pascal}Repository } from './repositories/in-memory-${kebab}.repository';

describe('[UNIT TEST]: Módulo de ${pascal} - Service', () => {
    let ${camel}Repository: InMemory${pascal}Repository;
    let ${camel}Service: ${pascal}Service;

    beforeEach(() => {
        ${camel}Repository = new InMemory${pascal}Repository();
        ${camel}Service = new ${pascal}Service(${camel}Repository);
    });

    it('deve listar itens paginados com meta correta', async () => {
        await ${camel}Repository.create({});

        const result = await ${camel}Service.list(1, 20);

        expect(result.${camel}).toHaveLength(1);
        expect(result.meta).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 });
    });

    it('deve lançar AppError 404 ao buscar um ID inexistente', async () => {
        await expect(${camel}Service.show('inexistente')).rejects.toMatchObject({
            statusCode: 404,
        });
        await expect(${camel}Service.show('inexistente')).rejects.toBeInstanceOf(AppError);
    });
});
`,

        [`tests/${kebab}.schemas.spec.ts`]: `import { describe, expect, it } from 'vitest';
import { ${camel}ListQuerySchema } from '../schemas/${kebab}.schemas';

describe('[UNIT TEST]: Módulo de ${pascal} - Schemas', () => {
    it('deve aplicar valores padrão de paginação', () => {
        const parsed = ${camel}ListQuerySchema.parse({});

        expect(parsed.page).toBe(1);
        expect(parsed.limit).toBe(20);
    });
});
`,

        [`tests/${kebab}.controller.spec.ts`]: `/* eslint-disable @typescript-eslint/no-explicit-any */
import { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ${pascal}Controller } from '../${kebab}.controller';
import { ${pascal}Service } from '../${kebab}.service';

describe('[UNIT TEST]: Módulo de ${pascal} - Controller', () => {
    let ${camel}Controller: ${pascal}Controller;
    let mockService: any;
    let mockReq: Partial<Request>;
    let mockRes: Partial<Response>;

    beforeEach(() => {
        mockService = {
            list: vi.fn(),
            show: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
        };
        ${camel}Controller = new ${pascal}Controller(mockService as ${pascal}Service);
        mockReq = { body: {}, params: {}, query: {} };
        mockRes = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn(),
        };
    });

    it('deve chamar list e retornar status 200', async () => {
        mockReq.query = { page: 1, limit: 20 } as any;
        mockService.list.mockResolvedValue({ ${camel}: [], meta: { page: 1, limit: 20, total: 0, totalPages: 1 } });

        await ${camel}Controller.list(mockReq as Request, mockRes as Response);

        expect(mockRes.status).toHaveBeenCalledWith(200);
    });
});
`,
    };
}

function main() {
    const { kebab, camel, pascal } = parseArgs();
    const moduleDir = path.resolve(process.cwd(), 'src', 'modules', kebab);

    if (fs.existsSync(moduleDir)) {
        console.error(`❌ O módulo "${kebab}" já existe em: ${moduleDir}`);
        process.exit(1);
    }

    const files = buildFiles(kebab, camel, pascal);

    for (const [relativePath, content] of Object.entries(files)) {
        const fullPath = path.join(moduleDir, relativePath);
        fs.mkdirSync(path.dirname(fullPath), { recursive: true });
        fs.writeFileSync(fullPath, content, 'utf8');
    }

    console.log(`\n✅ Módulo "${kebab}" criado com sucesso em src/modules/${kebab}/\n`);
    console.log('Arquivos gerados:');
    for (const relativePath of Object.keys(files)) {
        console.log(`  - src/modules/${kebab}/${relativePath}`);
    }

    console.log('\n📌 Próximo passo — registre a rota em src/routes.ts:');
    console.log(`   import { ${camel}Routes } from './modules/${kebab}/${kebab}.routes';`);
    console.log(`   routes.use('/${camel}', ${camel}Routes);\n`);
}

main();
