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

export function createMLServices(): MLServiceContainer {
  return {
    hotspotDetection: new HotspotDetectionService(),
    pciiScoring: new PCIIService(),
    forecasting: new ForecastingService(),
    spillover: new SpilloverService(),
    shapExplanations: new SHAPService(),
    patrolOptimization: new PatrolOptimizationService(),
  };
}

export * from './hotspot.service.js';
export * from './pcii.service.js';
export * from './forecasting.service.js';
export * from './spillover.service.js';
export * from './shap.service.js';
export * from './patrol.service.js';
