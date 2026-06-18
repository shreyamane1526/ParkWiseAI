import { success, error, notFound } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
export class HotspotsController {
    async getAll(req, res) {
        try {
            return success(res, mockData.getHotspots());
        }
        catch (err) {
            console.error('Hotspots error:', err);
            return error(res, 'Server error');
        }
    }
    async getById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const hotspot = mockData.getHotspotById(id);
            if (!hotspot)
                return notFound(res, 'Hotspot not found');
            return success(res, hotspot);
        }
        catch (err) {
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=hotspots.controller.js.map