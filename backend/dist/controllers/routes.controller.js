import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
export class RoutesController {
    async getAll(req, res) {
        try {
            return success(res, {
                routes: mockData.getPatrolRoutes(),
                units: mockData.getPatrolUnits(),
                zones: mockData.getZones().slice(0, 6),
            });
        }
        catch (err) {
            console.error('Routes error:', err);
            return error(res, 'Server error');
        }
    }
    async getOptimized(req, res) {
        try {
            return success(res, mockData.getEnforcementPriorities());
        }
        catch (err) {
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=routes.controller.js.map