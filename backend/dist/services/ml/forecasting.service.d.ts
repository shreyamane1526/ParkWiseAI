import { MLForecastInput, MLForecastOutput } from '../../types/index.js';
export declare class ForecastingService {
    private fastapiUrl;
    forecast(input: MLForecastInput): Promise<MLForecastOutput>;
    private mockForecast;
}
//# sourceMappingURL=forecasting.service.d.ts.map