import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
export class AlertsController {
    async getAll(req, res) {
        try {
            return success(res, mockData.getAlerts());
        }
        catch (err) {
            console.error('Alerts error:', err);
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=alerts.controller.js.map