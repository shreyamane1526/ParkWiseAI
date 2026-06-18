import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
export declare class ReportsController {
    getAll(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
    getStats(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
}
//# sourceMappingURL=reports.controller.d.ts.map