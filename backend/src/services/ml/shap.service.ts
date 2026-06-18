import { config } from '../../config/index.js';
import { FeatImportance } from '../../types/index.js';

export class SHAPService {
  private fastapiUrl = config.ml.fastapiUrl;

  async explain(zoneData: Record<string, number>): Promise<FeatImportance[]> {
    if (config.ml.useMockML) {
      return this.mockExplain(zoneData);
    }
    try {
      const response = await fetch(`${this.fastapiUrl}/api/ml/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ features: zoneData }),
        signal: AbortSignal.timeout(config.ml.requestTimeout),
      });
      const data = await response.json();
      return data.explanations;
    } catch {
      return this.mockExplain(zoneData);
    }
  }

  private mockExplain(_zoneData: Record<string, number>): FeatImportance[] {
    return [
      { feature: 'Violation Density (500m radius)', value: 28.7 },
      { feature: 'Peak Hour Proximity', value: 23.4 },
      { feature: 'Historical PCII Score', value: 19.8 },
      { feature: 'Spillover Influence Score', value: 14.2 },
      { feature: 'Day of Week (Weekend Effect)', value: 8.9 },
      { feature: 'Nearby Metro Proximity', value: -7.1 },
      { feature: 'Parking Space Availability', value: -5.8 },
      { feature: 'Rain Probability', value: 3.4 },
    ];
  }
}
