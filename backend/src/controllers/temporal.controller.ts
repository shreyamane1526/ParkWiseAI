import { Response } from 'express';
import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class TemporalController {
  async getData(req: AuthRequest, res: Response) {
    try {
      return success(res, {
        weekly: mockData.getWeeklyData(),
        monthly: mockData.getMonthlyData(),
        hourly: mockData.getHourlyData(),
        heatmap: mockData.getTemporalHeatmap(),
      });
    } catch (err) {
      console.error('Temporal error:', err);
      return error(res, 'Server error');
    }
  }
}
