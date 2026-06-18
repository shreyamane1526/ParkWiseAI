import { Response } from 'express';
import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class OverviewController {
  async getStats(req: AuthRequest, res: Response) {
    try {
      const stats = mockData.getOverviewStats();
      return success(res, stats);
    } catch (err) {
      console.error('Overview error:', err);
      return error(res, 'Server error');
    }
  }
}
