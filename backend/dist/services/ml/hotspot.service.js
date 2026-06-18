import { config } from '../../config/index.js';
export class HotspotDetectionService {
    fastapiUrl = config.ml.fastapiUrl;
    async detect(input) {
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
        }
        catch {
            return this.mockDetect(input);
        }
    }
    mockDetect(input) {
        return {
            hotspots: input.zones.map(z => ({
                zoneId: z.id,
                pcii: Math.min(100, Math.round(40 + Math.random() * 55)),
                severity: (Math.random() > 0.7 ? 'critical' : Math.random() > 0.4 ? 'high' : 'medium'),
                confidence: parseFloat((0.7 + Math.random() * 0.25).toFixed(2)),
            })),
        };
    }
}
//# sourceMappingURL=hotspot.service.js.map