import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
export class ExplanationsController {
    async getExplanation(req, res) {
        try {
            const zoneId = req.query.zoneId ? parseInt(req.query.zoneId) : undefined;
            const explanation = mockData.getExplanation(zoneId);
            const allFeatures = mockData.getExplanation().topFeatures;
            return success(res, { explanation, allFeatures });
        }
        catch (err) {
            console.error('Explanations error:', err);
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=explanations.controller.js.map