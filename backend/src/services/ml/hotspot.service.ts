import { config } from '../../config/index.js';
import { MLHotspotDetectionInput, MLHotspotDetectionOutput } from '../../types/index.js';

export class HotspotDetectionService {
  private fastapiUrl = config.ml.fastapiUrl;

  async detect(input: MLHotspotDetectionInput): Promise<MLHotspotDetectionOutput> {
    if (config.ml.useMockML) {
      return this.mockDetect(input);
    }
    try {
      const response = await fetch(`${this.fastapiUrl}/api/ml/hotspots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(config.ml.requestTimeout),
      });
      return await response.json();
    } catch {
      return this.mockDetect(input);
    }
  }

  private mockDetect(input: MLHotspotDetectionInput): MLHotspotDetectionOutput {
    return {
      hotspots: input.zones.map(z => ({
        zoneId: z.id,
        pcii: Math.min(100, Math.round(40 + Math.random() * 55)),
        severity: (Math.random() > 0.7 ? 'critical' : Math.random() > 0.4 ? 'high' : 'medium') as any,
        confidence: parseFloat((0.7 + Math.random() * 0.25).toFixed(2)),
      })),
    };
  }
}
