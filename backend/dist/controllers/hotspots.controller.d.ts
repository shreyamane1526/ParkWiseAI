import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
export declare class HotspotsController {
    getAll(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
    getById(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
}
//# sourceMappingURL=hotspots.controller.d.ts.map