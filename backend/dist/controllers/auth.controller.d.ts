import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware.js';
export declare class AuthController {
    login(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
    signup(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
    profile(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
    refreshToken(req: AuthRequest, res: Response): Promise<Response<any, Record<string, any>>>;
}
//# sourceMappingURL=auth.controller.d.ts.map