import { Response } from 'express';
import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class ForecastsController {
  async getAll(req: AuthRequest, res: Response) {
    try {
      return success(res, {
        daily: mockData.getForecasts(),
        zoneForecasts: mockData.getForecastZones(),
        hourlyData: mockData.getHourlyData(),
      });
    } catch (err) {
      console.error('Forecasts error:', err);
      return error(res, 'Server error');
    }
  }
}
