import { Response } from 'express';
import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class SimulatorController {
  async simulate(req: AuthRequest, res: Response) {
    try {
      const params = req.body;
      const result = mockData.simulate(params);
      return success(res, result);
    } catch (err) {
      console.error('Simulator error:', err);
      return error(res, 'Server error');
    }
  }
}
