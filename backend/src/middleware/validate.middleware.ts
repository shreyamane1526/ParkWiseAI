import { Request, Response, NextFunction } from 'express';

export function validateBody(requiredFields: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const missing = requiredFields.filter(f => req.body[f] === undefined || req.body[f] === null);
    if (missing.length > 0) {
      return res.status(400).json({
        error: `Missing required fields: ${missing.join(', ')}`,
      });
    }
    next();
  };
}

export function validateQuery(requiredParams: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const missing = requiredParams.filter(p => !req.query[p]);
    if (missing.length > 0) {
      return res.status(400).json({
        error: `Missing required query params: ${missing.join(', ')}`,
      });
    }
    next();
  };
}
