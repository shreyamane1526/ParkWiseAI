import { HotspotDetectionService } from './hotspot.service.js';
import { PCIIService } from './pcii.service.js';
import { ForecastingService } from './forecasting.service.js';
import { SpilloverService } from './spillover.service.js';
import { SHAPService } from './shap.service.js';
import { PatrolOptimizationService } from './patrol.service.js';
export interface MLServiceContainer {
    hotspotDetection: HotspotDetectionService;
    pciiScoring: PCIIService;
    forecasting: ForecastingService;
    spillover: SpilloverService;
    shapExplanations: SHAPService;
    patrolOptimization: PatrolOptimizationService;
}
export declare function createMLServices(): MLServiceContainer;
export * from './hotspot.service.js';
export * from './pcii.service.js';
export * from './forecasting.service.js';
export * from './spillover.service.js';
export * from './shap.service.js';
export * from './patrol.service.js';
//# sourceMappingURL=index.d.ts.map