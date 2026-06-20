import { Response } from 'express';
import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { SHAPService } from '../services/ml/shap.service.js';

const shapService = new SHAPService();

export class ExplanationsController {
  async getExplanation(req: AuthRequest, res: Response) {
    try {
      const zoneId = req.query.zoneId ? parseInt(req.query.zoneId as string) : undefined;
      const explanation = mockData.getExplanation(zoneId);
      
      // Construct zone features to pass to explain endpoint
      const zone = zoneId ? mockData.getZoneById(zoneId) : undefined;
      const features = {
        pcii: zone ? zone.pcii : 50.0,
        violations: zone ? zone.violations : 100.0,
      };
      
      const dynamicFeatures = await shapService.explain(features);
      if (dynamicFeatures && dynamicFeatures.length > 0) {
        explanation.topFeatures = dynamicFeatures;
      }
      
      const allFeatures = explanation.topFeatures;
      return success(res, { explanation, allFeatures });
    } catch (err) {
      console.error('Explanations error:', err);
      return error(res, 'Server error');
    }
  }
}
