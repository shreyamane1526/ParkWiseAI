import { success, error, notFound } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
export class ZonesController {
    async getAll(req, res) {
        try {
            return success(res, mockData.getZones());
        }
        catch (err) {
            console.error('Zones error:', err);
            return error(res, 'Server error');
        }
    }
    async getById(req, res) {
        try {
            const id = parseInt(req.params.id);
            const zone = mockData.getZoneById(id);
            if (!zone)
                return notFound(res, 'Zone not found');
            return success(res, zone);
        }
        catch (err) {
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=zones.controller.js.map