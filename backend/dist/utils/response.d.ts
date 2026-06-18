import { Response } from 'express';
export declare function success(res: Response, data: any, status?: number): Response<any, Record<string, any>>;
export declare function error(res: Response, message: string, status?: number): Response<any, Record<string, any>>;
export declare function notFound(res: Response, message?: string): Response<any, Record<string, any>>;
export declare function unauthorized(res: Response, message?: string): Response<any, Record<string, any>>;
export declare function forbidden(res: Response, message?: string): Response<any, Record<string, any>>;
export declare function paginated(res: Response, rows: any[], total: number, page: number, limit: number): Response<any, Record<string, any>>;
//# sourceMappingURL=response.d.ts.map