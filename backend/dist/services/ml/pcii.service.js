import { config } from '../../config/index.js';
export class PCIIService {
    fastapiUrl = config.ml.fastapiUrl;
    async score(input) {
        if (config.ml.useMockML) {
            return this.mockScore(input);
        }
        try {
            const response = await fetch(`${this.fastapiUrl}/api/ml/pcii`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(input),
                signal: AbortSignal.timeout(config.ml.requestTimeout),
            });
            return await response.json();
        }
        catch {
            return this.mockScore(input);
        }
    }
    mockScore(input) {
        const rawPCII = input.violationDensity * 0.3 +
            input.peakHourProximity * 0.2 +
            input.historicalPCII * 0.2 +
            input.spilloverInfluence * 0.15 +
            input.weekendEffect * 0.05 +
            input.metroProximity * 0.05 +
            input.parkingAvailability * 0.03 +
            input.rainProbability * 0.02;
        const pcii = Math.min(100, Math.round(rawPCII));
        const severity = pcii >= 80 ? 'critical' : pcii >= 60 ? 'high' : pcii >= 40 ? 'medium' : 'low';
        return {
            pcii,
            severity: severity,
            shapValues: [
                { feature: 'Violation Density', value: 0.28 },
                { feature: 'Peak Hour Proximity', value: 0.23 },
                { feature: 'Historical PCII', value: 0.20 },
                { feature: 'Spillover Influence', value: 0.14 },
                { feature: 'Weekend Effect', value: 0.09 },
                { feature: 'Metro Proximity', value: -0.07 },
                { feature: 'Parking Availability', value: -0.06 },
                { feature: 'Rain Probability', value: 0.03 },
            ],
        };
    }
}
//# sourceMappingURL=pcii.service.js.map