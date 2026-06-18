import { Response } from 'express';
import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class AlertsController {
  async getAll(req: AuthRequest, res: Response) {
    try {
      return success(res, mockData.getAlerts());
    } catch (err) {
      console.error('Alerts error:', err);
      return error(res, 'Server error');
    }
  }
}
