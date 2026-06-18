import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
export declare class OverviewController {
    getStats(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
}
//# sourceMappingURL=overview.controller.d.ts.map