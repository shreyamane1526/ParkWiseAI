import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
export class TemporalController {
    async getData(req, res) {
        try {
            return success(res, {
                weekly: mockData.getWeeklyData(),
                monthly: mockData.getMonthlyData(),
                hourly: mockData.getHourlyData(),
                heatmap: mockData.getTemporalHeatmap(),
            });
        }
        catch (err) {
            console.error('Temporal error:', err);
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=temporal.controller.js.map