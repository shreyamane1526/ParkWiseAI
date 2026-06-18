import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
export class OverviewController {
    async getStats(req, res) {
        try {
            const stats = mockData.getOverviewStats();
            return success(res, stats);
        }
        catch (err) {
            console.error('Overview error:', err);
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=overview.controller.js.map