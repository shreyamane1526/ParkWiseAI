import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
export class ForecastsController {
    async getAll(req, res) {
        try {
            return success(res, {
                daily: mockData.getForecasts(),
                zoneForecasts: mockData.getForecastZones(),
                hourlyData: mockData.getHourlyData(),
            });
        }
        catch (err) {
            console.error('Forecasts error:', err);
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=forecasts.controller.js.map