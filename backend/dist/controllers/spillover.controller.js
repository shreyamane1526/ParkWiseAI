import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
export class SpilloverController {
    async getNetwork(req, res) {
        try {
            return success(res, mockData.getSpilloverNetwork());
        }
        catch (err) {
            console.error('Spillover error:', err);
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=spillover.controller.js.map