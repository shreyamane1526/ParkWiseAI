import { Response } from 'express';
import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class ExplanationsController {
  async getExplanation(req: AuthRequest, res: Response) {
    try {
      const zoneId = req.query.zoneId ? parseInt(req.query.zoneId as string) : undefined;
      const explanation = mockData.getExplanation(zoneId);
      const allFeatures = mockData.getExplanation().topFeatures;
      return success(res, { explanation, allFeatures });
    } catch (err) {
      console.error('Explanations error:', err);
      return error(res, 'Server error');
    }
  }
}
