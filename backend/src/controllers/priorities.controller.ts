import { Response } from 'express';
import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class PrioritiesController {
  async getAll(req: AuthRequest, res: Response) {
    try {
      return success(res, {
        priorities: mockData.getEnforcementPriorities(),
        patrolUnits: mockData.getPatrolUnits(),
      });
    } catch (err) {
      console.error('Priorities error:', err);
      return error(res, 'Server error');
    }
  }
}
