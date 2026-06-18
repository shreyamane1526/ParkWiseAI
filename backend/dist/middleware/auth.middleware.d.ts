import { Request, Response, NextFunction } from 'express';
import { AuthPayload, UserRole } from '../types/index.js';
export interface AuthRequest extends Request {
    user?: AuthPayload;
}
export declare function generateToken(user: AuthPayload): string;
export declare function authenticate(req: AuthRequest, res: Response, next: NextFunction): Response<any, Record<string, any>> | undefined;
export declare function authorize(...roles: UserRole[]): (req: AuthRequest, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): void;
//# sourceMappingURL=auth.middleware.d.ts.map