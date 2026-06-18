import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
export class PrioritiesController {
    async getAll(req, res) {
        try {
            return success(res, {
                priorities: mockData.getEnforcementPriorities(),
                patrolUnits: mockData.getPatrolUnits(),
            });
        }
        catch (err) {
            console.error('Priorities error:', err);
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=priorities.controller.js.map