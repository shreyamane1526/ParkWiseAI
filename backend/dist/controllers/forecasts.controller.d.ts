import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
export declare class ForecastsController {
    getAll(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
}
//# sourceMappingURL=forecasts.controller.d.ts.map