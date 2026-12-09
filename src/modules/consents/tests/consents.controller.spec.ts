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
