import { Response } from 'express';
import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class SpilloverController {
  async getNetwork(req: AuthRequest, res: Response) {
    try {
      return success(res, mockData.getSpilloverNetwork());
    } catch (err) {
      console.error('Spillover error:', err);
      return error(res, 'Server error');
    }
  }
}
