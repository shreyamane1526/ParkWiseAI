import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
export declare class ZonesController {
    getAll(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
    getById(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
}
//# sourceMappingURL=zones.controller.d.ts.map