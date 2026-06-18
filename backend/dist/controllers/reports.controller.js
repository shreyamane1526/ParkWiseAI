import { success, error } from '../utils/response.js';
import { mockData } from '../services/data/mock-data.service.js';
export class ReportsController {
    async getAll(req, res) {
        try {
            return success(res, mockData.getReports());
        }
        catch (err) {
            console.error('Reports error:', err);
            return error(res, 'Server error');
        }
    }
    async getStats(req, res) {
        try {
            return success(res, mockData.getReportStats());
        }
        catch (err) {
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=reports.controller.js.map