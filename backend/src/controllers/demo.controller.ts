import { Request, Response, NextFunction } from 'express';
import { seed } from '../models/seed.js';

export async function resetDemoData(req: Request, res: Response, next: NextFunction) {
  try {
    await seed();
    res.json({ success: true, message: 'Demo data reset successfully' });
  } catch (err) {
    next(err);
  }
}
