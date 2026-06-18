import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
export class EmergingController {
    async getAll(req, res) {
        try {
            return success(res, mockData.getEmergingHotspots());
        }
        catch (err) {
            console.error('Emerging hotspots error:', err);
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=emerging.controller.js.map