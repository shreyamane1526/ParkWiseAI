import { Response } from 'express';

export function success(res: Response, data: any, status = 200) {
  return res.status(status).json(data);
}

export function error(res: Response, message: string, status = 500) {
  return res.status(status).json({ error: message });
}

export function notFound(res: Response, message = 'Resource not found') {
  return res.status(404).json({ error: message });
}

export function unauthorized(res: Response, message = 'Unauthorized') {
  return res.status(401).json({ error: message });
}

export function forbidden(res: Response, message = 'Forbidden') {
  return res.status(403).json({ error: message });
}

export function paginated(res: Response, rows: any[], total: number, page: number, limit: number) {
  return res.json({
    data: rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}
