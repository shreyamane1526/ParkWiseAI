import { config } from '../../config/index.js';
import { MLPatrolOptimizationInput, MLPatrolOptimizationOutput } from '../../types/index.js';

export class PatrolOptimizationService {
  private fastapiUrl = config.ml.fastapiUrl;

  async optimize(input: MLPatrolOptimizationInput): Promise<MLPatrolOptimizationOutput> {
    if (config.ml.useMockML) {
      return this.mockOptimize(input);
    }
    try {
      const response = await fetch(`${this.fastapiUrl}/api/ml/patrol-optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(config.ml.requestTimeout),
      });
      return await response.json();
    } catch {
      return this.mockOptimize(input);
    }
  }

  private mockOptimize(input: MLPatrolOptimizationInput): MLPatrolOptimizationOutput {
    const sorted = [...input.zones].sort((a, b) => b.pcii - a.pcii);
    const unitsPerRoute = Math.ceil(sorted.length / Math.max(input.availableUnits, 1));
    const routes = [];
    for (let u = 0; u < input.availableUnits; u++) {
      const slice = sorted.slice(u * unitsPerRoute, (u + 1) * unitsPerRoute);
      routes.push({
        unitId: `PU-${String(u + 1).padStart(3, '0')}`,
        zoneIds: slice.map(z => z.id),
        sequence: slice.map((_, i) => i),
        coverage: Math.round(75 + Math.random() * 20),
      });
    }
    return { routes };
  }
}
