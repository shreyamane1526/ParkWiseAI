import { Response } from 'express';
import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class ReportsController {
  async getAll(req: AuthRequest, res: Response) {
    try {
      return success(res, mockData.getReports());
    } catch (err) {
      console.error('Reports error:', err);
      return error(res, 'Server error');
    }
  }

  async getStats(req: AuthRequest, res: Response) {
    try {
      return success(res, mockData.getReportStats());
    } catch (err) {
      return error(res, 'Server error');
    }
  }
}
