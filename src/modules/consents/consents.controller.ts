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
