import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
export declare class RoutesController {
    getAll(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
    getOptimized(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
}
//# sourceMappingURL=routes.controller.d.ts.map