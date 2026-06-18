import { config } from '../../config/index.js';
export class ForecastingService {
    fastapiUrl = config.ml.fastapiUrl;
    async forecast(input) {
        if (config.ml.useMockML) {
            return this.mockForecast(input);
        }
        try {
            const response = await fetch(`${this.fastapiUrl}/api/ml/forecast`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(input),
                signal: AbortSignal.timeout(config.ml.requestTimeout),
            });
            return await response.json();
        }
        catch {
            return this.mockForecast(input);
        }
    }
    mockForecast(input) {
        const baseRisk = 40 + input.historicalViolations.reduce((a, b) => a + b, 0) % 40;
        const weekendBoost = [0, 6].includes(input.dayOfWeek) ? 15 : 0;
        const peakBoost = input.hourOfDay >= 8 && input.hourOfDay <= 10 ? 10 : input.hourOfDay >= 17 && input.hourOfDay <= 20 ? 12 : 0;
        const riskProbability = Math.min(98, baseRisk + weekendBoost + peakBoost + Math.random() * 10);
        const congestion = riskProbability > 80 ? 'Severe' : riskProbability > 60 ? 'Heavy' : riskProbability > 40 ? 'Moderate' : 'Normal';
        return {
            riskProbability: Math.round(riskProbability),
            expectedCongestion: congestion,
            confidence: parseFloat((0.75 + Math.random() * 0.2).toFixed(2)),
        };
    }
}
//# sourceMappingURL=forecasting.service.js.map