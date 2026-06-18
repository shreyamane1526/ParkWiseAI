import { randomInt, randomPick, randomFloat } from '../../utils/helpers.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const csvPath = path.join(__dirname, './junction_hotspots.csv');
function parseCsvLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuotes = !inQuotes;
        }
        else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
        }
        else {
            current += char;
        }
    }
    result.push(current.trim());
    return result;
}
let bengaluruZoneDefs = [];
try {
    if (fs.existsSync(csvPath)) {
        const fileContent = fs.readFileSync(csvPath, 'utf-8');
        const lines = fileContent.split(/\r?\n/).filter(line => line.trim().length > 0);
        for (let i = 1; i < lines.length; i++) {
            const parts = parseCsvLine(lines[i]);
            if (parts.length < 6)
                continue;
            const [name, latStr, lngStr, violationsStr, pciiStr, severityStr] = parts;
            const lat = parseFloat(latStr);
            const lng = parseFloat(lngStr);
            const pcii = parseFloat(pciiStr);
            const violations = parseInt(violationsStr, 10);
            const severity = severityStr.toLowerCase();
            let sector = 'Central';
            if (lat > 12.99)
                sector = 'North';
            else if (lat < 12.94)
                sector = 'South';
            else if (lng > 77.63)
                sector = 'East';
            else if (lng < 77.55)
                sector = 'West';
            else if (lng >= 77.58 && lng <= 77.62)
                sector = 'CBD';
            const dailyLoss = Math.round(violations * 12 + pcii * 1500);
            const peak = randomPick(['08:00–10:00', '09:00–11:00', '17:30–19:30', '18:00–20:00']);
            const risk = Math.min(99, Math.max(10, Math.round(pcii + randomInt(-4, 4))));
            const growth = parseFloat((randomInt(-2, 12) + Math.random()).toFixed(1));
            bengaluruZoneDefs.push({
                id: i,
                name,
                short: name.split(' - ')[0] || name,
                sector,
                lat,
                lng,
                pcii,
                severity,
                violations,
                dailyLoss,
                peak,
                risk,
                growth,
                zone: `${sector} Bengaluru`,
                action: severity === 'critical' ? 'Critical hotspot — deploy enforcement teams' : 'Routine patrol recommended'
            });
        }
    }
}
catch (e) {
    console.error("Failed to parse CSV in MockDataService:", e);
}
if (bengaluruZoneDefs.length === 0) {
    bengaluruZoneDefs = [
        { id: 1, name: "Silk Board Junction", short: "Silk Board", sector: "South", lat: 12.9170, lng: 77.6220, pcii: 94, severity: "critical", violations: 1242, dailyLoss: 284000, peak: "08:00–10:00", risk: 96, growth: 18, zone: "South Bengaluru", action: "Deploy 4 units immediately — critical congestion imminent" },
        { id: 2, name: "Hebbal Flyover", short: "Hebbal", sector: "North", lat: 13.0350, lng: 77.5970, pcii: 88, severity: "critical", violations: 712, dailyLoss: 241000, peak: "07:30–09:30", risk: 91, growth: 14, zone: "North Bengaluru", action: "Coordinate with NH44 traffic management cell" },
        { id: 3, name: "Marathahalli Bridge", short: "Marathahalli", sector: "East", lat: 12.9569, lng: 77.7012, pcii: 82, severity: "high", violations: 634, dailyLoss: 198000, peak: "09:00–11:00", risk: 85, growth: 11, zone: "East Bengaluru", action: "Deploy 3 units during AM peak — bridge saturation risk" },
        { id: 4, name: "MG Road Metro Station", short: "MG Road", sector: "CBD", lat: 12.9756, lng: 77.5946, pcii: 79, severity: "high", violations: 589, dailyLoss: 167000, peak: "17:00–20:00", risk: 82, growth: 9, zone: "Central Bengaluru", action: "Evening enforcement priority — PM peak spillover" },
        { id: 5, name: "Electronic City Gate", short: "E-City Gate", sector: "South", lat: 12.8399, lng: 77.6770, pcii: 76, severity: "high", violations: 521, dailyLoss: 152000, peak: "08:00–10:00", risk: 79, growth: 8, zone: "South Bengaluru", action: "Coordinate with NICE Road authority for spillover" },
        { id: 6, name: "Koramangala 5th Block", short: "Koramangala", sector: "South", lat: 12.9346, lng: 77.6109, pcii: 71, severity: "high", violations: 478, dailyLoss: 134000, peak: "19:00–22:00", risk: 74, growth: 7, zone: "SE Bengaluru", action: "Night patrol essential — weekend spike expected Fri–Sat" },
        { id: 7, name: "Indiranagar 100ft Rd", short: "Indiranagar", sector: "East", lat: 12.9719, lng: 77.6412, pcii: 65, severity: "medium", violations: 412, dailyLoss: 118000, peak: "20:00–23:00", risk: 68, growth: 5, zone: "East Bengaluru", action: "Weekend evening enforcement window recommended" },
        { id: 8, name: "Whitefield Main Road", short: "Whitefield", sector: "East", lat: 12.9698, lng: 77.7500, pcii: 62, severity: "medium", violations: 387, dailyLoss: 109000, peak: "08:30–10:30", risk: 65, growth: 4, zone: "East Bengaluru", action: "IT corridor — morning patrol window 08:00–10:00" },
        { id: 9, name: "KR Puram Signal", short: "KR Puram", sector: "East", lat: 12.9680, lng: 77.7050, pcii: 58, severity: "medium", violations: 341, dailyLoss: 96000, peak: "09:00–11:00", risk: 61, growth: 3, zone: "East Bengaluru", action: "Monitor during AM peak — possible escalation to HIGH" },
        { id: 10, name: "JP Nagar 6th Phase", short: "JP Nagar", sector: "South", lat: 12.9060, lng: 77.5850, pcii: 54, severity: "medium", violations: 298, dailyLoss: 84000, peak: "18:00–21:00", risk: 57, growth: 2, zone: "South Bengaluru", action: "Evening residential patrol — standard protocol" },
        { id: 11, name: "Yeshwanthpur Circle", short: "Yeshwanthpur", sector: "North", lat: 13.0220, lng: 77.5460, pcii: 48, severity: "medium", violations: 267, dailyLoss: 75000, peak: "07:00–09:00", risk: 52, growth: 6, zone: "NW Bengaluru", action: "Industrial area — early morning check critical" },
        { id: 12, name: "Rajajinagar Junction", short: "Rajajinagar", sector: "West", lat: 12.9950, lng: 77.5520, pcii: 42, severity: "low", violations: 231, dailyLoss: 65000, peak: "18:00–20:00", risk: 45, growth: 1, zone: "West Bengaluru", action: "Routine patrol schedule adequate — continue monitoring" },
        { id: 13, name: "BTM Layout", short: "BTM Layout", sector: "South", lat: 12.9166, lng: 77.6100, pcii: 38, severity: "low", violations: 198, dailyLoss: 56000, peak: "19:00–22:00", risk: 41, growth: -1, zone: "South Bengaluru", action: "Low priority — weekly check-in sufficient" },
        { id: 14, name: "HSR Layout Sector 2", short: "HSR Layout", sector: "East", lat: 12.9116, lng: 77.6400, pcii: 35, severity: "low", violations: 167, dailyLoss: 47000, peak: "20:00–23:00", risk: 38, growth: -2, zone: "SE Bengaluru", action: "Scheduled weekly patrol — no immediate action needed" },
        { id: 15, name: "Jayanagar 4th Block", short: "Jayanagar", sector: "South", lat: 12.9300, lng: 77.5800, pcii: 31, severity: "low", violations: 143, dailyLoss: 40000, peak: "18:00–21:00", risk: 34, growth: -3, zone: "South Bengaluru", action: "Minimum intervention required — situation stable" },
        { id: 16, name: "Majestic Bus Stand", short: "Majestic", sector: "Central", lat: 12.9767, lng: 77.5713, pcii: 95, severity: "critical", violations: 1056, dailyLoss: 348000, peak: "07:00–10:00", risk: 97, growth: 21, zone: "Central Bengaluru", action: "High-density transit hub — immediate enforcement surge needed" },
        { id: 17, name: "Brigade Road", short: "Brigade", sector: "CBD", lat: 12.9720, lng: 77.6070, pcii: 86, severity: "critical", violations: 723, dailyLoss: 196000, peak: "10:00–12:00", risk: 90, growth: 15, zone: "Central Bengaluru", action: "Retail corridor — weekend enforcement critical" },
        { id: 18, name: "Commercial Street", short: "Commercial", sector: "CBD", lat: 12.9820, lng: 77.6070, pcii: 83, severity: "high", violations: 654, dailyLoss: 185000, peak: "11:00–14:00", risk: 88, growth: 13, zone: "Central Bengaluru", action: "Market area — deploy foot patrol units" },
        { id: 19, name: "Outer Ring Road", short: "Outer Ring", sector: "East", lat: 12.9600, lng: 77.7200, pcii: 84, severity: "high", violations: 612, dailyLoss: 183000, peak: "08:00–10:00", risk: 86, growth: 14, zone: "East Bengaluru", action: "IT corridor arterial — morning enforcement priority" },
        { id: 20, name: "Old Airport Road", short: "Airport Rd", sector: "East", lat: 12.9600, lng: 77.6480, pcii: 76, severity: "medium", violations: 467, dailyLoss: 159000, peak: "09:00–11:00", risk: 78, growth: 7, zone: "East Bengaluru", action: "Coordinate with airport authority for peak management" },
    ];
}
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ALERT_MSGS = [
    { msg: "PCII spike — 94→97 predicted in 45 min", cat: "congestion", sev: "critical" },
    { msg: "Violation cluster — 23 vehicles in 500m", cat: "enforcement", sev: "high" },
    { msg: "Spillover impact from adjacent zone detected", cat: "spillover", sev: "critical" },
    { msg: "Evening peak approaching — pre-position units", cat: "forecast", sev: "medium" },
    { msg: "Violation count normalised — below threshold", cat: "general", sev: "low" },
    { msg: "Morning rush — 12 violations in 5 min", cat: "enforcement", sev: "high" },
    { msg: "Emergency vehicle access blocked - immediate response", cat: "emergency", sev: "critical" },
    { msg: "Citizen complaints spike — 8 reports in 1 hour", cat: "complaints", sev: "high" },
];
// ─── Data Generator Methods ────────────────────────────────────
export class MockDataService {
    getZones() {
        return bengaluruZoneDefs.map(z => ({
            id: z.id,
            name: z.name,
            short: z.short,
            sector: z.sector,
            lat: z.lat,
            lng: z.lng,
            pcii: z.pcii,
            severity: z.severity,
            violations: z.violations,
            dailyLoss: z.dailyLoss,
            peakHour: z.peak,
            forecastRisk: z.risk,
            growth: z.growth,
            trend: Array.from({ length: 7 }, (_, i) => Math.max(0, z.pcii - 50 + i * 8 + randomInt(-5, 5))),
            zone: z.zone,
            action: z.action,
        }));
    }
    getZoneById(id) {
        return this.getZones().find(z => z.id === id);
    }
    getHotspots() {
        return this.getZones()
            .filter(z => z.severity === 'critical' || z.severity === 'high')
            .map(z => ({
            id: z.id,
            zoneId: z.id,
            zoneName: z.name,
            lat: z.lat,
            lng: z.lng,
            pcii: z.pcii,
            severity: z.severity,
            violations: z.violations,
            dailyLoss: z.dailyLoss,
            peakHour: z.peakHour,
            riskLevel: z.pcii >= 90 ? 'Level 5' : z.pcii >= 80 ? 'Level 4' : z.pcii >= 70 ? 'Level 3' : 'Level 2',
            detectedAt: new Date(Date.now() - randomInt(0, 72) * 3600000).toISOString(),
            trendDirection: z.growth > 5 ? 'up' : z.growth < -2 ? 'down' : 'stable',
            growthPercent: z.growth,
        }));
    }
    getHotspotById(id) {
        return this.getHotspots().find(h => h.id === id);
    }
    getEmergingHotspots() {
        const emergingCsvPath = path.join(__dirname, './emerging_hotspots.csv');
        let results = [];
        try {
            if (fs.existsSync(emergingCsvPath)) {
                const fileContent = fs.readFileSync(emergingCsvPath, 'utf-8');
                const lines = fileContent.split(/\r?\n/).filter(line => line.trim().length > 0);
                for (let i = 1; i < lines.length; i++) {
                    const parts = parseCsvLine(lines[i]);
                    if (parts.length < 7)
                        continue;
                    const [name, slopeStr, pValueStr, avgViolationsStr, pciiStr, severityStr, emergingStr] = parts;
                    if (emergingStr.toLowerCase() !== 'true')
                        continue;
                    const slope = parseFloat(slopeStr);
                    const pValue = parseFloat(pValueStr);
                    const avgViolations = parseFloat(avgViolationsStr);
                    const pcii = parseFloat(pciiStr);
                    const severity = severityStr.toLowerCase();
                    const zone = bengaluruZoneDefs.find(z => z.name === name);
                    const id = zone ? zone.id : i;
                    const growthPercent = parseFloat((slope * 100).toFixed(1));
                    const riskFactor = Math.min(99, Math.round(pcii + slope * 25));
                    const estimatedWeeks = Math.max(1, Math.round(8 - slope * 5));
                    results.push({
                        id,
                        name,
                        pcii,
                        growthPercent,
                        trendDirection: slope > 0 ? 'up' : 'stable',
                        severity,
                        riskFactor,
                        estimatedTimeToCritical: `${estimatedWeeks} weeks`,
                        contributingFactors: [
                            `Statistically significant trend (p-value: ${pValue.toFixed(5)})`,
                            `Average violation density: ${avgViolations.toFixed(2)}/hour`,
                            `Growth rate (Mann-Kendall slope: ${slope.toFixed(4)})`
                        ],
                        short: zone ? zone.short : (name.split(' - ')[0] || name),
                        zone: zone ? zone.zone : 'Central Bengaluru',
                        trend: Array.from({ length: 7 }, (_, idx) => Math.max(0, Math.round(pcii - 20 + idx * 4 + randomInt(-5, 5)))),
                        forecastRisk: zone ? zone.risk : riskFactor,
                    });
                }
            }
        }
        catch (e) {
            console.error("Failed to parse emerging_hotspots.csv:", e);
        }
        if (results.length === 0) {
            return this.getZones()
                .filter(z => z.growth > 3 && z.severity !== 'critical')
                .map(z => ({
                id: z.id,
                name: z.name,
                pcii: z.pcii,
                growthPercent: z.growth,
                trendDirection: z.growth > 5 ? 'up' : 'stable',
                severity: z.severity,
                riskFactor: Math.min(100, z.pcii + z.growth * 2),
                estimatedTimeToCritical: `${randomInt(2, 8)} weeks`,
                contributingFactors: [
                    'Increasing violation density',
                    'Peak hour saturation',
                    'Adjacent zone spillover',
                ],
                short: z.short,
                zone: z.zone,
                trend: z.trend,
                forecastRisk: z.forecastRisk,
            }));
        }
        return results;
    }
    getWeeklyData() {
        return DAYS.map(d => ({
            day: d,
            violations: randomInt(1500, 3500),
            loss: randomInt(400000, 900000),
        }));
    }
    getMonthlyData() {
        return MONTHS.map(m => ({
            month: m,
            violations: randomInt(35000, 85000),
            projected: randomInt(40000, 90000),
        }));
    }
    getHourlyData() {
        return Array.from({ length: 24 }, (_, h) => {
            let v = 15 + Math.random() * 10;
            if (h >= 7 && h <= 10)
                v = 65 + Math.sin(h) * 15;
            if (h >= 17 && h <= 21)
                v = 70 + Math.sin(h) * 12;
            if (h >= 23 || h <= 4)
                v = 5 + Math.random() * 8;
            return { hour: `${String(h).padStart(2, "0")}:00`, violations: Math.floor(v) };
        });
    }
    getTemporalHeatmap() {
        return DAYS.map(day => ({
            day,
            hours: Array.from({ length: 24 }, (_, h) => {
                if (h >= 7 && h <= 10)
                    return Math.min(100, Math.floor(65 + Math.random() * 15));
                if (h >= 17 && h <= 21)
                    return Math.min(100, Math.floor(70 + Math.random() * 18));
                if (h >= 23 || h <= 4)
                    return Math.floor(5 + Math.random() * 8);
                return Math.floor(18 + Math.random() * 14);
            }),
        }));
    }
    getAlerts() {
        return ALERT_MSGS.map((a, i) => ({
            id: i + 1,
            severity: a.sev,
            zone: randomPick(bengaluruZoneDefs).name,
            message: a.msg,
            time: `${randomInt(2, 59)} min ago`,
            category: a.cat,
        }));
    }
    getSpilloverNetwork() {
        const spilloverCsvPath = path.join(__dirname, './spillover_network.csv');
        let nodesMap = new Map();
        let edgeDefs = [];
        try {
            if (fs.existsSync(spilloverCsvPath)) {
                const fileContent = fs.readFileSync(spilloverCsvPath, 'utf-8');
                const lines = fileContent.split(/\r?\n/).filter(line => line.trim().length > 0);
                for (let i = 1; i < lines.length; i++) {
                    const parts = parseCsvLine(lines[i]);
                    if (parts.length < 5)
                        continue;
                    const [source, target, distanceStr, pValueStr, strengthStr] = parts;
                    const strength = parseFloat(strengthStr);
                    // Normalize strength to a scale of 0.1 to 1.0 (looking at CSV, max is ~10.3)
                    const strVal = parseFloat(Math.min(1.0, Math.max(0.1, strength / 10.0)).toFixed(2));
                    edgeDefs.push({
                        s: source,
                        t: target,
                        str: strVal,
                        source: source,
                        target: target,
                        strength: strVal
                    });
                    if (!nodesMap.has(source)) {
                        nodesMap.set(source, { id: source, name: source });
                    }
                    if (!nodesMap.has(target)) {
                        nodesMap.set(target, { id: target, name: target });
                    }
                }
            }
        }
        catch (e) {
            console.error("Failed to parse spillover_network.csv:", e);
        }
        if (edgeDefs.length === 0) {
            // Fallback to static mock data if CSV is empty or not found
            const fallbackNodes = [
                { id: "silk_board", label: "Silk Board Jct", type: "Junction", x: 490, y: 400, lat: 12.9170, lng: 77.6220, influence: 94, sev: "critical" },
                { id: "hebbal", label: "Hebbal Flyover", type: "Flyover", x: 162, y: 105, lat: 13.0350, lng: 77.5970, influence: 88, sev: "critical" },
                { id: "marathahalli", label: "Marathahalli", type: "Junction", x: 810, y: 278, lat: 12.9569, lng: 77.7012, influence: 82, sev: "high" },
                { id: "mg_road", label: "MG Road Metro", type: "Metro Hub", x: 388, y: 200, lat: 12.9756, lng: 77.5946, influence: 79, sev: "high" },
                { id: "ecity", label: "Electronic City", type: "Commercial", x: 468, y: 558, lat: 12.8399, lng: 77.6770, influence: 76, sev: "high" },
                { id: "koramangala", label: "Koramangala", type: "Commercial", x: 568, y: 328, lat: 12.9346, lng: 77.6109, influence: 71, sev: "high" },
                { id: "indiranagar", label: "Indiranagar", type: "Commercial", x: 690, y: 142, lat: 12.9719, lng: 77.6412, influence: 65, sev: "medium" },
                { id: "whitefield", label: "Whitefield Hub", type: "IT Park", x: 890, y: 145, lat: 12.9698, lng: 77.7500, influence: 62, sev: "medium" },
                { id: "kr_puram", label: "KR Puram", type: "Junction", x: 822, y: 92, lat: 12.9680, lng: 77.7050, influence: 58, sev: "medium" },
                { id: "jpnagar", label: "JP Nagar", type: "Residential", x: 252, y: 468, lat: 12.9060, lng: 77.5850, influence: 54, sev: "medium" },
                { id: "yeshwanthpur", label: "Yeshwanthpur", type: "Junction", x: 112, y: 262, lat: 13.0220, lng: 77.5460, influence: 48, sev: "medium" },
            ];
            const fallbackEdges = [
                { s: "silk_board", t: "koramangala", str: 0.92 }, { s: "silk_board", t: "ecity", str: 0.87 },
                { s: "silk_board", t: "jpnagar", str: 0.71 }, { s: "hebbal", t: "mg_road", str: 0.83 },
                { s: "hebbal", t: "yeshwanthpur", str: 0.76 }, { s: "marathahalli", t: "whitefield", str: 0.88 },
                { s: "marathahalli", t: "kr_puram", str: 0.82 }, { s: "marathahalli", t: "indiranagar", str: 0.74 },
                { s: "mg_road", t: "indiranagar", str: 0.78 }, { s: "mg_road", t: "koramangala", str: 0.67 },
                { s: "koramangala", t: "jpnagar", str: 0.62 }, { s: "ecity", t: "jpnagar", str: 0.57 },
                { s: "kr_puram", t: "whitefield", str: 0.72 }, { s: "indiranagar", t: "koramangala", str: 0.63 },
                { s: "yeshwanthpur", t: "mg_road", str: 0.58 },
            ];
            return {
                nodes: fallbackNodes.map(n => ({
                    id: n.id,
                    label: n.label,
                    type: n.type,
                    lat: n.lat,
                    lng: n.lng,
                    x: n.x,
                    y: n.y,
                    influence: n.influence,
                    severity: n.sev,
                    sev: n.sev,
                })),
                edges: fallbackEdges.map(e => ({
                    s: e.s,
                    t: e.t,
                    str: e.str,
                    source: e.s,
                    target: e.t,
                    strength: e.str,
                })),
            };
        }
        // Process nodes from CSV
        let minLat = Infinity, maxLat = -Infinity;
        let minLng = Infinity, maxLng = -Infinity;
        const nodesList = Array.from(nodesMap.values()).map(node => {
            const zone = bengaluruZoneDefs.find(z => z.name === node.name);
            let label = node.name.split(' - ')[1] || node.name;
            // Clean up common prefixes like "BTPxxx" or similar for clean labels
            label = label.replace(/^BTP\d+\s*-\s*/i, '');
            let type = 'Junction';
            if (node.name.includes('Flyover'))
                type = 'Flyover';
            else if (node.name.includes('Station') || node.name.includes('Metro'))
                type = 'Metro Hub';
            else if (node.name.includes('Hospital') || node.name.includes('Builders') || node.name.includes('Plaza') || node.name.includes('Market'))
                type = 'Commercial';
            else if (node.name.includes('Theatre') || node.name.includes('Mutt') || node.name.includes('Temple'))
                type = 'Transit Hub';
            const lat = zone ? zone.lat : (12.97 + randomFloat(-0.04, 0.04));
            const lng = zone ? zone.lng : (77.59 + randomFloat(-0.04, 0.04));
            const influence = zone ? zone.pcii : randomInt(40, 75);
            const sev = zone ? zone.severity : (influence > 80 ? 'critical' : influence > 60 ? 'high' : influence > 40 ? 'medium' : 'low');
            if (lat < minLat)
                minLat = lat;
            if (lat > maxLat)
                maxLat = lat;
            if (lng < minLng)
                minLng = lng;
            if (lng > maxLng)
                maxLng = lng;
            return {
                id: node.id,
                label,
                type,
                lat,
                lng,
                influence,
                sev,
                x: 0,
                y: 0
            };
        });
        // project to SVG box 1000x660
        const latRange = maxLat - minLat;
        const lngRange = maxLng - minLng;
        nodesList.forEach(n => {
            // Add margins: x in [80, 920], y in [80, 580]
            n.x = Math.round(80 + (lngRange > 0 ? (n.lng - minLng) / lngRange : 0.5) * 840);
            n.y = Math.round(580 - (latRange > 0 ? (n.lat - minLat) / latRange : 0.5) * 500);
        });
        return {
            nodes: nodesList.map(n => ({
                id: n.id,
                label: n.label,
                type: n.type,
                lat: n.lat,
                lng: n.lng,
                x: n.x,
                y: n.y,
                influence: n.influence,
                severity: n.sev,
                sev: n.sev,
            })),
            edges: edgeDefs
        };
    }
    getForecasts() {
        const today = new Date();
        const days = ["Today", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"];
        return days.map((d, i) => {
            const date = new Date(today);
            date.setDate(date.getDate() + i);
            const zoneCount = randomInt(2, 4);
            const zones = [];
            const pool = [...bengaluruZoneDefs];
            for (let z = 0; z < zoneCount; z++) {
                const idx = randomInt(0, pool.length - 1);
                zones.push(pool[idx].name);
                pool.splice(idx, 1);
            }
            return {
                day: d,
                date: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
                risk: randomInt(50, 98),
                zones,
                weather: randomPick(["Clear", "Partly Cloudy", "Cloudy", "Rain", "Thunderstorms"]),
            };
        });
    }
    getForecastZones() {
        return this.getZones().map(z => ({
            zoneId: z.id,
            zoneName: z.name,
            short: z.short,
            lat: z.lat,
            lng: z.lng,
            riskProbability: z.forecastRisk,
            forecastRisk: z.forecastRisk,
            forecastWindow: '24h',
            expectedCongestion: z.forecastRisk > 80 ? 'Severe' : z.forecastRisk > 60 ? 'Heavy' : z.forecastRisk > 40 ? 'Moderate' : 'Normal',
            severity: z.severity,
            pcii: z.pcii,
            dailyLoss: z.dailyLoss,
            peakHour: z.peakHour,
        }));
    }
    getPatrolUnits() {
        return [
            { id: "UNIT-7A", officer: "Insp. Rajan Kumar", vehicle: "KA-01-AB-7823", zone: "BTP082 - KR Market Junction", status: "active", coverage: 94 },
            { id: "UNIT-4B", officer: "SI Priya Nair", vehicle: "KA-05-CD-3421", zone: "BTP058 - Subbanna Junction", status: "active", coverage: 88 },
            { id: "UNIT-2C", officer: "Insp. Mohan Das", vehicle: "KA-09-EF-5671", zone: "BTP044 - Sagar Theatre Junction", status: "en-route", coverage: 76 },
            { id: "UNIT-9D", officer: "SI Kavitha Rao", vehicle: "KA-01-GH-2210", zone: "BTP040 - Elite Junction", status: "standby", coverage: 62 },
            { id: "UNIT-5E", officer: "Insp. Arun Prakash", vehicle: "KA-03-IJ-4532", zone: "BTP213 - Royan Circle", status: "active", coverage: 81 },
            { id: "UNIT-3F", officer: "SI Meera Joshi", vehicle: "KA-07-KL-6712", zone: "BTP057 - Anand Rao Junction", status: "en-route", coverage: 73 },
        ];
    }
    getPatrolRoutes() {
        const units = this.getPatrolUnits();
        const routes = [];
        // Parse enforcement_simulator.csv to extract impact reduction scores
        const simulatorCsvPath = path.join(__dirname, './enforcement_simulator.csv');
        const simReductions = new Map();
        try {
            if (fs.existsSync(simulatorCsvPath)) {
                const fileContent = fs.readFileSync(simulatorCsvPath, 'utf-8');
                const lines = fileContent.split(/\r?\n/).filter(line => line.trim().length > 0);
                for (let i = 1; i < lines.length; i++) {
                    const parts = parseCsvLine(lines[i]);
                    if (parts.length < 8)
                        continue;
                    const [name, , , , , , reductionStr] = parts;
                    simReductions.set(name, parseFloat(reductionStr));
                }
            }
        }
        catch (e) {
            console.error("Failed to parse enforcement_simulator.csv for patrol routes:", e);
        }
        for (const unit of units) {
            const zone = bengaluruZoneDefs.find(z => z.name.includes(unit.zone.split(' ')[0]) || unit.zone.includes(z.short));
            if (zone) {
                // Fetch reduction score from CSV, or default to unit.coverage
                const reduction = simReductions.has(zone.name)
                    ? Math.round(simReductions.get(zone.name))
                    : unit.coverage;
                routes.push({
                    id: units.indexOf(unit) + 1,
                    zoneId: zone.id,
                    zoneName: zone.name,
                    unitId: unit.id,
                    sequence: routes.length,
                    coverageArea: zone.sector,
                    impactReduction: reduction,
                    lat: zone.lat,
                    lng: zone.lng,
                    pcii: zone.pcii,
                    severity: zone.severity,
                });
            }
        }
        return routes;
    }
    getEnforcementPriorities() {
        const simulatorCsvPath = path.join(__dirname, './enforcement_simulator.csv');
        let results = [];
        try {
            if (fs.existsSync(simulatorCsvPath)) {
                const fileContent = fs.readFileSync(simulatorCsvPath, 'utf-8');
                const lines = fileContent.split(/\r?\n/).filter(line => line.trim().length > 0);
                for (let i = 1; i < lines.length; i++) {
                    const parts = parseCsvLine(lines[i]);
                    if (parts.length < 8)
                        continue;
                    const [name, pciiStr, severityStr, influencedStr, affectedStr, patrolScoreStr, reductionStr, benefitStr] = parts;
                    const pcii = parseFloat(pciiStr);
                    const severity = severityStr.toLowerCase();
                    const influenced = parseFloat(influencedStr);
                    const patrolScore = parseFloat(patrolScoreStr);
                    const reduction = parseFloat(reductionStr);
                    const benefitScore = parseFloat(benefitStr);
                    const zone = bengaluruZoneDefs.find(z => z.name === name);
                    const zoneId = zone ? zone.id : i;
                    results.push({
                        zoneId,
                        zoneName: name,
                        short: zone ? zone.short : (name.split(' - ')[1] || name.split(' - ')[0] || name),
                        pcii,
                        severity,
                        forecastRisk: zone ? zone.risk : Math.min(99, Math.max(10, Math.round(pcii + randomInt(-4, 4)))),
                        dailyLoss: zone ? zone.dailyLoss : Math.round(pcii * 1500 + randomInt(-2000, 2000)),
                        peakHour: zone ? zone.peak : '08:00–10:00',
                        priorityScore: Math.round(benefitScore || patrolScore),
                        recommendedUnits: Math.max(1, Math.round(influenced) || 1),
                        peakWindow: zone ? zone.peak : '08:00–10:00',
                        action: zone ? zone.action : (severity === 'critical' ? 'Surge enforcement patrol recommended' : 'Routine patrol schedule'),
                    });
                }
            }
        }
        catch (e) {
            console.error("Failed to parse enforcement_simulator.csv for priorities:", e);
        }
        if (results.length === 0) {
            return this.getZones()
                .sort((a, b) => b.pcii - a.pcii)
                .slice(0, 10)
                .map(z => ({
                zoneId: z.id,
                zoneName: z.name,
                short: z.short,
                pcii: z.pcii,
                severity: z.severity,
                forecastRisk: z.forecastRisk,
                dailyLoss: z.dailyLoss,
                peakHour: z.peakHour,
                priorityScore: Math.round(z.pcii * 0.4 + z.growth * 2 + (z.severity === 'critical' ? 20 : 0)),
                recommendedUnits: z.severity === 'critical' ? randomInt(3, 5) : z.severity === 'high' ? randomInt(2, 3) : 1,
                peakWindow: z.peakHour,
                action: z.action,
            }));
        }
        return results.sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 10);
    }
    getEconomicData() {
        return Array.from({ length: 14 }, (_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - 13 + i);
            return {
                date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                loss: 3500000 + Math.floor(Math.sin(i * 0.5) * 700000 + 300000),
                projected: 3800000 + i * 55000,
            };
        });
    }
    getOverviewStats() {
        const zones = this.getZones();
        const weeklyData = this.getWeeklyData();
        return {
            totalViolations: zones.reduce((s, z) => s + z.violations, 0),
            totalLoss: zones.reduce((s, z) => s + z.dailyLoss, 0) * 30,
            avgPCII: Math.round(zones.reduce((s, z) => s + z.pcii, 0) / zones.length),
            activeHotspots: zones.filter(z => z.severity === 'critical' || z.severity === 'high').length,
            criticalZones: zones.filter(z => z.severity === 'critical').length,
            enforcementRate: 73,
            citizenReports: randomInt(150, 300),
            weeklyChange: -3.2,
            totalZones: zones.length,
            weeklyData,
            monthlyData: this.getMonthlyData(),
            hourlyData: this.getHourlyData(),
            economicData: this.getEconomicData(),
        };
    }
    getExplanation(zoneId) {
        const zone = zoneId ? this.getZoneById(zoneId) : randomPick(this.getZones());
        return {
            zoneId: zone?.id || 1,
            zoneName: zone?.name || 'Silk Board Junction',
            topFeatures: [
                { feature: 'Violation Density (500m radius)', value: 28.7 },
                { feature: 'Peak Hour Proximity', value: 23.4 },
                { feature: 'Historical PCII Score', value: 19.8 },
                { feature: 'Spillover Influence Score', value: 14.2 },
                { feature: 'Day of Week (Weekend Effect)', value: 8.9 },
                { feature: 'Nearby Metro Proximity', value: -7.1 },
                { feature: 'Parking Space Availability', value: -5.8 },
                { feature: 'Rain Probability', value: 3.4 },
            ],
            modelConfidence: parseFloat((0.85 + Math.random() * 0.12).toFixed(2)),
            prediction: zone?.severity === 'critical' ? 'Critical congestion expected within 2 hours' : 'High violation probability in next 4 hours',
            recommendation: zone?.action || 'Deploy enforcement units immediately',
        };
    }
    simulate(params) {
        let pciiReduction = 0, economicSavings = 0, congestionReduction = 0, spilloverReduction = 0;
        if (params.reduceViolations) {
            const pct = Math.min(params.reduceViolations, 100);
            pciiReduction += pct * 0.32;
            economicSavings += pct * 18500;
            congestionReduction += pct * 0.28;
        }
        if (params.increaseEnforcement) {
            const pct = Math.min(params.increaseEnforcement, 100);
            pciiReduction += pct * 0.25;
            economicSavings += pct * 14200;
            congestionReduction += pct * 0.22;
            spilloverReduction += pct * 0.18;
        }
        if (params.removeHotspot) {
            pciiReduction += 12.5;
            economicSavings += 185000;
            congestionReduction += 15.3;
            spilloverReduction += 22.7;
        }
        if (params.deployAdditionalUnits) {
            const units = Math.min(params.deployAdditionalUnits, 20);
            pciiReduction += units * 1.8;
            economicSavings += units * 12000;
            congestionReduction += units * 1.5;
            spilloverReduction += units * 1.2;
        }
        return {
            pciiReduction: Math.round(pciiReduction * 10) / 10,
            economicSavings: Math.round(economicSavings),
            congestionReduction: Math.round(congestionReduction * 10) / 10,
            spilloverReduction: Math.round(spilloverReduction * 10) / 10,
            newHotspotsPrevented: Math.round(pciiReduction / 8),
            citizenSatisfactionGain: Math.min(100, Math.round(pciiReduction * 1.5)),
        };
    }
    getReports() {
        return [
            { id: 1, type: "daily", title: "PARKWISE AI Daily Report", period: "Last 24 Hours", totalViolations: 4234, totalLoss: 1240000, avgPCII: 82, criticalZones: 7, generatedAt: new Date().toISOString() },
            { id: 2, type: "weekly", title: "PARKWISE AI Weekly Analysis", period: "Last 7 Days", totalViolations: 28734, totalLoss: 8450000, avgPCII: 76, criticalZones: 6, generatedAt: new Date(Date.now() - 86400000).toISOString() },
            { id: 3, type: "forecast", title: "PARKWISE AI Forecast Report", period: "Next 7 Days", totalViolations: 31200, totalLoss: 9200000, avgPCII: 79, criticalZones: 8, generatedAt: new Date(Date.now() - 172800000).toISOString() },
            { id: 4, type: "enforcement", title: "PARKWISE AI Enforcement Summary", period: "Last 30 Days", totalViolations: 124567, totalLoss: 36700000, avgPCII: 71, criticalZones: 5, generatedAt: new Date(Date.now() - 259200000).toISOString() },
        ];
    }
    getReportStats() {
        return {
            totalZones: bengaluruZoneDefs.length,
            totalViolations: bengaluruZoneDefs.reduce((s, z) => s + z.violations, 0),
            avgPCII: Math.round(bengaluruZoneDefs.reduce((s, z) => s + z.pcii, 0) / bengaluruZoneDefs.length),
            totalLoss: bengaluruZoneDefs.reduce((s, z) => s + z.dailyLoss, 0) * 30,
            criticalZones: bengaluruZoneDefs.filter(z => z.severity === 'critical').length,
            activeHotspots: bengaluruZoneDefs.filter(z => z.severity === 'critical' || z.severity === 'high').length,
        };
    }
}
export const mockData = new MockDataService();
//# sourceMappingURL=mock-data.service.js.map