import { config } from '../../config/index.js';
export class SpilloverService {
    fastapiUrl = config.ml.fastapiUrl;
    async analyze(input) {
        if (config.ml.useMockML) {
            return this.mockAnalyze(input);
        }
        try {
            const response = await fetch(`${this.fastapiUrl}/api/ml/spillover`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(input),
                signal: AbortSignal.timeout(config.ml.requestTimeout),
            });
            return await response.json();
        }
        catch {
            return this.mockAnalyze(input);
        }
    }
    mockAnalyze(input) {
        const totalPcii = input.adjacentZones.reduce((s, z) => s + z.pcii, 0);
        const avgAdjacentPcii = input.adjacentZones.length > 0 ? totalPcii / input.adjacentZones.length : 0;
        return {
            spilloverRisk: Math.min(100, Math.round(avgAdjacentPcii * 0.6 + input.trafficFlow * 0.4)),
            affectedZones: input.adjacentZones.map(z => ({
                zoneId: z.id,
                influenceStrength: parseFloat((z.pcii / 100 * 0.3 + Math.random() * 0.2).toFixed(2)),
            })),
            timeToImpact: Math.round(15 + Math.random() * 45),
        };
    }
}
//# sourceMappingURL=spillover.service.js.map