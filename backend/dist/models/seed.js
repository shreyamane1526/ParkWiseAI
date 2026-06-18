import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from './pool.js';
import { randomInt, randomPick } from '../utils/helpers.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const csvPath = path.join(__dirname, '../services/data/junction_hotspots.csv');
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
// Read and parse junction_hotspots.csv
let bengaluruZones = [];
try {
    if (fs.existsSync(csvPath)) {
        const fileContent = fs.readFileSync(csvPath, 'utf-8');
        const lines = fileContent.split(/\r?\n/).filter(line => line.trim().length > 0);
        // Skip the header
        for (let i = 1; i < lines.length; i++) {
            const parts = parseCsvLine(lines[i]);
            if (parts.length < 6)
                continue;
            const [name, latStr, lngStr, violationsStr, pciiStr, severityStr] = parts;
            const lat = parseFloat(latStr);
            const lng = parseFloat(lngStr);
            const pcii = parseFloat(pciiStr);
            const violations = parseInt(violationsStr, 10);
            const severity = severityStr.toLowerCase(); // critical, high, medium, low
            // Determine sector based on coordinates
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
            // Calculate dynamic daily economic loss
            const loss = Math.round(violations * 12 + pcii * 1500);
            // Pick peak hour
            const peak = randomPick(['08:00–10:00', '09:00–11:00', '17:30–19:30', '18:00–20:00']);
            const risk = Math.min(99, Math.max(10, Math.round(pcii + randomInt(-4, 4))));
            const trend = pcii > 50 ? 'up' : pcii < 20 ? 'down' : 'stable';
            const growth = parseFloat((randomInt(-2, 12) + Math.random()).toFixed(1));
            bengaluruZones.push({
                name,
                sector,
                lat,
                lng,
                pcii,
                severity,
                violations,
                loss,
                peak,
                risk,
                trend,
                growth
            });
        }
    }
}
catch (e) {
    console.error("Failed to read/parse junction_hotspots.csv:", e);
}
// Fallback to static zones if file not found or empty
if (bengaluruZones.length === 0) {
    bengaluruZones = [
        { name: 'MG Road', sector: 'CBD', lat: 12.9716, lng: 77.5946, pcii: 92, severity: 'critical', violations: 847, loss: 128000, peak: '09:00-11:00', risk: 95, trend: 'up', growth: 18.5 },
        { name: 'Brigade Road', sector: 'CBD', lat: 12.9720, lng: 77.6070, pcii: 88, severity: 'critical', violations: 723, loss: 96000, peak: '10:00-12:00', risk: 91, trend: 'up', growth: 15.2 },
        { name: 'Commercial Street', sector: 'CBD', lat: 12.9820, lng: 77.6070, pcii: 85, severity: 'high', violations: 654, loss: 85000, peak: '11:00-14:00', risk: 88, trend: 'up', growth: 12.8 },
        { name: 'Indiranagar 100ft Road', sector: 'East', lat: 12.9719, lng: 77.6412, pcii: 90, severity: 'critical', violations: 780, loss: 110000, peak: '09:00-11:00', risk: 93, trend: 'up', growth: 22.1 },
        { name: 'Koramangala Junction', sector: 'South', lat: 12.9346, lng: 77.6109, pcii: 87, severity: 'high', violations: 698, loss: 92000, peak: '10:00-12:00', risk: 89, trend: 'up', growth: 14.7 },
        { name: 'Marathahalli Bridge', sector: 'East', lat: 12.9569, lng: 77.7012, pcii: 93, severity: 'critical', violations: 912, loss: 145000, peak: '08:00-10:00', risk: 96, trend: 'up', growth: 25.3 },
        { name: 'Whitefield Main Road', sector: 'East', lat: 12.9698, lng: 77.7500, pcii: 86, severity: 'high', violations: 634, loss: 88000, peak: '09:00-11:00', risk: 87, trend: 'up', growth: 16.9 },
        { name: 'Jayanagar 4th Block', sector: 'South', lat: 12.9300, lng: 77.5800, pcii: 72, severity: 'medium', violations: 456, loss: 52000, peak: '10:00-12:00', risk: 65, trend: 'stable', growth: 3.2 },
        { name: 'Majestic Bus Stand', sector: 'Central', lat: 12.9767, lng: 77.5713, pcii: 95, severity: 'critical', violations: 1056, loss: 168000, peak: '07:00-10:00', risk: 97, trend: 'up', growth: 20.8 },
        { name: 'Silk Board Junction', sector: 'South', lat: 12.9170, lng: 77.6220, pcii: 96, severity: 'critical', violations: 1123, loss: 185000, peak: '08:00-10:00', risk: 98, trend: 'up', growth: 28.4 },
        { name: 'Hebbal Flyover', sector: 'North', lat: 13.0350, lng: 77.5970, pcii: 82, severity: 'high', violations: 567, loss: 78000, peak: '09:00-11:00', risk: 84, trend: 'up', growth: 11.5 },
        { name: 'Yeshwanthpur Circle', sector: 'North', lat: 13.0220, lng: 77.5460, pcii: 78, severity: 'medium', violations: 489, loss: 65000, peak: '10:00-12:00', risk: 75, trend: 'stable', growth: 5.8 },
        { name: 'BTM Layout', sector: 'South', lat: 12.9166, lng: 77.6100, pcii: 74, severity: 'medium', violations: 423, loss: 56000, peak: '10:00-12:00', risk: 72, trend: 'stable', growth: 4.1 },
        { name: 'Electronic City', sector: 'South', lat: 12.8399, lng: 77.6770, pcii: 80, severity: 'high', violations: 534, loss: 72000, peak: '08:00-10:00', risk: 82, trend: 'up', growth: 9.6 },
        { name: 'KR Market', sector: 'Central', lat: 12.9620, lng: 77.5730, pcii: 70, severity: 'medium', violations: 398, loss: 48000, peak: '06:00-09:00', risk: 68, trend: 'down', growth: -2.1 },
        { name: 'Cunningham Road', sector: 'CBD', lat: 12.9830, lng: 77.5850, pcii: 65, severity: 'low', violations: 312, loss: 38000, peak: '10:00-12:00', risk: 55, trend: 'stable', growth: 1.2 },
        { name: 'Lavelle Road', sector: 'CBD', lat: 12.9730, lng: 77.5960, pcii: 58, severity: 'low', violations: 245, loss: 29000, peak: '11:00-14:00', risk: 45, trend: 'down', growth: -5.3 },
        { name: 'Residency Road', sector: 'CBD', lat: 12.9690, lng: 77.6010, pcii: 62, severity: 'low', violations: 278, loss: 32000, peak: '10:00-12:00', risk: 52, trend: 'stable', growth: 0.8 },
        { name: 'Old Airport Road', sector: 'East', lat: 12.9600, lng: 77.6480, pcii: 76, severity: 'medium', violations: 467, loss: 59000, peak: '09:00-11:00', risk: 78, trend: 'up', growth: 7.3 },
        { name: 'Outer Ring Road', sector: 'East', lat: 12.9600, lng: 77.7200, pcii: 84, severity: 'high', violations: 612, loss: 83000, peak: '08:00-10:00', risk: 86, trend: 'up', growth: 13.5 },
    ];
}
const spilloverNodes = [
    { name: 'MG Road Metro', type: 'metro', lat: 12.9756, lng: 77.5946, severity: 'critical', pcii: 92 },
    { name: 'Indiranagar Metro', type: 'metro', lat: 12.9783, lng: 77.6408, severity: 'critical', pcii: 90 },
    { name: 'Silk Board Junction', type: 'junction', lat: 12.9170, lng: 77.6220, severity: 'critical', pcii: 96 },
    { name: 'Majestic Bus Terminal', type: 'bus_terminal', lat: 12.9767, lng: 77.5713, severity: 'critical', pcii: 95 },
    { name: 'Commercial Street', type: 'commercial', lat: 12.9820, lng: 77.6070, severity: 'high', pcii: 85 },
    { name: 'Koramangala Forum', type: 'commercial', lat: 12.9346, lng: 77.6109, severity: 'high', pcii: 87 },
    { name: 'Marathahalli Junction', type: 'junction', lat: 12.9569, lng: 77.7012, severity: 'critical', pcii: 93 },
    { name: 'Hebbal Bus Terminal', type: 'bus_terminal', lat: 13.0350, lng: 77.5970, severity: 'high', pcii: 82 },
    { name: 'Whitefield Terminal', type: 'bus_terminal', lat: 12.9698, lng: 77.7500, severity: 'high', pcii: 86 },
    { name: 'Jayanagar Shopping', type: 'commercial', lat: 12.9300, lng: 77.5800, severity: 'medium', pcii: 72 },
];
const violationTypes = ['No Parking', 'Double Parking', 'No Stopping', 'Footpath Parking', 'Unauthorized Parking'];
const vehicleTypes = ['Car', 'SUV', 'Two-Wheeler', 'Auto', 'Bus', 'Truck'];
const alertMessages = [
    { msg: 'Critical congestion buildup detected', cat: 'congestion' },
    { msg: 'Spillover traffic affecting adjacent zones', cat: 'spillover' },
    { msg: 'Peak hour violation surge detected', cat: 'enforcement' },
    { msg: 'Forecast risk level upgraded', cat: 'forecast' },
    { msg: 'Emergency vehicle access blocked', cat: 'emergency' },
    { msg: 'Citizen complaints spike detected', cat: 'complaints' },
];
async function seedFallbackSpillover(client) {
    const fallbackNodes = [
        { name: 'MG Road Metro', type: 'metro', lat: 12.9756, lng: 77.5946, severity: 'critical', pcii: 92 },
        { name: 'Indiranagar Metro', type: 'metro', lat: 12.9783, lng: 77.6408, severity: 'critical', pcii: 90 },
        { name: 'Silk Board Junction', type: 'junction', lat: 12.9170, lng: 77.6220, severity: 'critical', pcii: 96 },
        { name: 'Majestic Bus Terminal', type: 'bus_terminal', lat: 12.9767, lng: 77.5713, severity: 'critical', pcii: 95 },
        { name: 'Commercial Street', type: 'commercial', lat: 12.9820, lng: 77.6070, severity: 'high', pcii: 85 },
        { name: 'Koramangala Forum', type: 'commercial', lat: 12.9346, lng: 77.6109, severity: 'high', pcii: 87 },
        { name: 'Marathahalli Junction', type: 'junction', lat: 12.9569, lng: 77.7012, severity: 'critical', pcii: 93 },
        { name: 'Hebbal Bus Terminal', type: 'bus_terminal', lat: 13.0350, lng: 77.5970, severity: 'high', pcii: 82 },
        { name: 'Whitefield Terminal', type: 'bus_terminal', lat: 12.9698, lng: 77.7500, severity: 'high', pcii: 86 },
        { name: 'Jayanagar Shopping', type: 'commercial', lat: 12.9300, lng: 77.5800, severity: 'medium', pcii: 72 },
    ];
    const nodeNameToId = new Map();
    for (const n of fallbackNodes) {
        const res = await client.query(`INSERT INTO spillover_nodes (name, type, lat, lng, severity, pcii) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`, [n.name, n.type, n.lat, n.lng, n.severity, n.pcii]);
        nodeNameToId.set(n.name, res.rows[0].id);
    }
    const fallbackEdges = [
        { source: 'Silk Board Junction', target: 'Koramangala Forum', strength: 0.85 },
        { source: 'Silk Board Junction', target: 'Majestic Bus Terminal', strength: 0.92 },
        { source: 'Indiranagar Metro', target: 'Commercial Street', strength: 0.78 },
        { source: 'MG Road Metro', target: 'Koramangala Forum', strength: 0.95 },
        { source: 'Majestic Bus Terminal', target: 'MG Road Metro', strength: 0.88 },
        { source: 'Majestic Bus Terminal', target: 'Hebbal Bus Terminal', strength: 0.72 },
        { source: 'Commercial Street', target: 'Jayanagar Shopping', strength: 0.65 },
        { source: 'Koramangala Forum', target: 'MG Road Metro', strength: 0.81 },
        { source: 'Marathahalli Junction', target: 'MG Road Metro', strength: 0.90 },
        { source: 'Marathahalli Junction', target: 'Whitefield Terminal', strength: 0.76 },
        { source: 'Hebbal Bus Terminal', target: 'Majestic Bus Terminal', strength: 0.68 },
        { source: 'Whitefield Terminal', target: 'Marathahalli Junction', strength: 0.73 },
    ];
    for (const e of fallbackEdges) {
        const sId = nodeNameToId.get(e.source);
        const tId = nodeNameToId.get(e.target);
        if (sId && tId) {
            await client.query(`INSERT INTO spillover_edges (source_id, target_id, influence_strength) VALUES ($1,$2,$3)`, [sId, tId, e.strength]);
        }
    }
}
export async function seed() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query('TRUNCATE TABLE hotspot_log, spillover_edges, spillover_nodes, patrol_routes, forecasts, alerts, violations, reports, users, zones, police_stations, metro_stations, junctions, roads RESTART IDENTITY CASCADE');
        const pw = await bcrypt.hash('password123', 10);
        await client.query(`INSERT INTO users (email, password, name, role) VALUES
       ('officer@parkwise.gov', $1, 'Inspector Sharma', 'officer'),
       ('manager@parkwise.gov', $1, 'Commissioner Patel', 'manager'),
       ('commissioner@parkwise.gov', $1, 'Director Venkatesh', 'commissioner')`, [pw]);
        const pw2 = await bcrypt.hash('demo123', 10);
        const demoUsers = [
            ['officer@demo', pw2, 'Traffic Officer (Demo)', 'officer'],
            ['manager@demo', pw2, 'Operations Manager (Demo)', 'manager'],
            ['commissioner@demo', pw2, 'Commissioner (Demo)', 'commissioner'],
        ];
        for (const [e, p, n, r] of demoUsers) {
            await client.query(`INSERT INTO users (email, password, name, role) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING`, [e, p, n, r]);
        }
        for (const z of bengaluruZones) {
            await client.query(`INSERT INTO zones (name, sector, lat, lng, pcii, severity, violation_count, daily_loss, peak_hour, forecast_risk, trend_direction, growth_percent)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`, [z.name, z.sector, z.lat, z.lng, z.pcii, z.severity, z.violations, z.loss, z.peak, z.risk, z.trend, z.growth]);
        }
        for (const z of bengaluruZones) {
            const zoneIdx = bengaluruZones.indexOf(z) + 1;
            for (let i = 0; i < randomInt(30, 80); i++) {
                const d = new Date();
                d.setHours(randomInt(0, 23), randomInt(0, 59));
                d.setDate(d.getDate() - randomInt(0, 30));
                await client.query(`INSERT INTO violations (zone_id, timestamp, type, vehicle_type, location) VALUES ($1,$2,$3,$4,$5)`, [zoneIdx, d.toISOString(), randomPick(violationTypes), randomPick(vehicleTypes), z.name]);
            }
        }
        const zoneIds = bengaluruZones.map((_, i) => i + 1);
        for (let i = 0; i < 30; i++) {
            const a = randomPick(alertMessages);
            await client.query(`INSERT INTO alerts (zone_id, message, severity, category, created_at)
         VALUES ($1,$2,$3,$4,NOW() - interval '${randomInt(0, 168)} hours')`, [randomPick(zoneIds), a.msg, randomPick(['critical', 'high', 'medium', 'low']), a.cat]);
        }
        for (const zid of zoneIds) {
            for (const day of ['24h', '7d']) {
                await client.query(`INSERT INTO forecasts (zone_id, risk_probability, forecast_window, expected_congestion, severity)
           VALUES ($1,$2,$3,$4,$5)`, [zid, randomInt(20, 98), day, randomPick(['Severe', 'Heavy', 'Moderate', 'Normal', 'Light']), randomPick(['critical', 'high', 'medium', 'low'])]);
            }
        }
        const patrolUnits = ['PU-001', 'PU-002', 'PU-003', 'PU-004', 'PU-005'];
        for (const unit of patrolUnits) {
            const assignedZones = randomPick([zoneIds.slice(0, 4), zoneIds.slice(4, 8), zoneIds.slice(8, 12), zoneIds.slice(12, 16), zoneIds.slice(16)]);
            for (let seq = 0; seq < assignedZones.length; seq++) {
                await client.query(`INSERT INTO patrol_routes (zone_id, unit_id, sequence, coverage_area, impact_reduction, lat, lng)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`, [assignedZones[seq], unit, seq, bengaluruZones[assignedZones[seq] - 1]?.sector || 'General', randomInt(15, 45),
                    bengaluruZones[assignedZones[seq] - 1]?.lat || 12.97, bengaluruZones[assignedZones[seq] - 1]?.lng || 77.59]);
            }
        }
        // Seeding spillover nodes and edges from CSV dynamically
        const spilloverCsvPath = path.join(__dirname, '../services/data/spillover_network.csv');
        try {
            if (fs.existsSync(spilloverCsvPath)) {
                const fileContent = fs.readFileSync(spilloverCsvPath, 'utf-8');
                const lines = fileContent.split(/\r?\n/).filter(line => line.trim().length > 0);
                let uniqueNodeNames = new Set();
                let rawEdges = [];
                for (let i = 1; i < lines.length; i++) {
                    const parts = parseCsvLine(lines[i]);
                    if (parts.length < 5)
                        continue;
                    const [source, target, distanceStr, pValueStr, strengthStr] = parts;
                    const strength = parseFloat(strengthStr);
                    // Normalize strength (max is ~10.3) to 0.1 - 1.0
                    const strVal = parseFloat(Math.min(1.0, Math.max(0.1, strength / 10.0)).toFixed(2));
                    rawEdges.push({ source, target, strength: strVal });
                    uniqueNodeNames.add(source);
                    uniqueNodeNames.add(target);
                }
                // Insert unique nodes and map names to database IDs
                const nodeNameToIdMap = new Map();
                for (const nodeName of uniqueNodeNames) {
                    const zone = bengaluruZones.find(z => z.name === nodeName);
                    let type = 'junction';
                    if (nodeName.includes('Metro') || nodeName.includes('Station'))
                        type = 'metro';
                    else if (nodeName.includes('Terminal') || nodeName.includes('Bus'))
                        type = 'bus_terminal';
                    else if (nodeName.includes('Builders') || nodeName.includes('Market') || nodeName.includes('Plaza') || nodeName.includes('Hospital'))
                        type = 'commercial';
                    const lat = zone ? zone.lat : (12.97 + (Math.random() - 0.5) * 0.08);
                    const lng = zone ? zone.lng : (77.59 + (Math.random() - 0.5) * 0.08);
                    const pcii = zone ? zone.pcii : randomInt(40, 75);
                    const severity = zone ? zone.severity : (pcii > 75 ? 'critical' : pcii > 50 ? 'high' : pcii > 30 ? 'medium' : 'low');
                    const nodeRes = await client.query(`INSERT INTO spillover_nodes (name, type, lat, lng, severity, pcii) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`, [nodeName, type, lat, lng, severity, pcii]);
                    const nodeId = nodeRes.rows[0].id;
                    nodeNameToIdMap.set(nodeName, nodeId);
                }
                // Insert edges using correct database IDs
                for (const edge of rawEdges) {
                    const sourceId = nodeNameToIdMap.get(edge.source);
                    const targetId = nodeNameToIdMap.get(edge.target);
                    if (sourceId && targetId) {
                        await client.query(`INSERT INTO spillover_edges (source_id, target_id, influence_strength) VALUES ($1,$2,$3)`, [sourceId, targetId, edge.strength]);
                    }
                }
                console.log(`Seeded ${nodeNameToIdMap.size} spillover nodes and ${rawEdges.length} edges from CSV`);
            }
            else {
                await seedFallbackSpillover(client);
            }
        }
        catch (e) {
            console.error("Failed to seed spillover network from CSV, falling back:", e);
            await seedFallbackSpillover(client);
        }
        for (const zid of zoneIds) {
            for (let i = 0; i < 5; i++) {
                await client.query(`INSERT INTO hotspot_log (zone_id, severity, risk_level, detected_at)
           VALUES ($1,$2,$3,NOW() - interval '${i * 7} days')`, [zid, randomPick(['critical', 'high', 'medium', 'low']), `Level ${randomInt(1, 5)}`]);
            }
        }
        const reportTypes = ['daily', 'weekly', 'forecast', 'enforcement'];
        for (const t of reportTypes) {
            await client.query(`INSERT INTO reports (type, title, period, total_violations, total_loss, avg_pcii, critical_zones)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`, [t, `PARKWISE AI ${t.charAt(0).toUpperCase() + t.slice(1)} Report`, 'Last 7 Days', randomInt(500, 5000), randomInt(500000, 5000000), randomInt(55, 92), randomInt(3, 10)]);
        }
        // GIS seed data
        await client.query('DELETE FROM police_stations');
        await client.query('DELETE FROM metro_stations');
        await client.query('DELETE FROM junctions');
        await client.query('DELETE FROM roads');
        const policeStations = [
            { name: 'MG Road Police Station', sector: 'CBD', lat: 12.9720, lng: 77.5960, jurisdiction: 'MG Road - Brigade Road', officers: 45, contact: '080-22943201' },
            { name: 'Indiranagar Police Station', sector: 'East', lat: 12.9680, lng: 77.6410, jurisdiction: 'Indiranagar - HAL Airport', officers: 52, contact: '080-22943310' },
            { name: 'Koramangala Police Station', sector: 'South', lat: 12.9300, lng: 77.6150, jurisdiction: 'Koramangala - BTM', officers: 48, contact: '080-22943420' },
            { name: 'Whitefield Police Station', sector: 'East', lat: 12.9700, lng: 77.7500, jurisdiction: 'Whitefield - IT Corridor', officers: 38, contact: '080-22943530' },
            { name: 'Jayanagar Police Station', sector: 'South', lat: 12.9250, lng: 77.5850, jurisdiction: 'Jayanagar - JP Nagar', officers: 41, contact: '080-22943640' },
            { name: 'Majestic Traffic PS', sector: 'Central', lat: 12.9770, lng: 77.5720, jurisdiction: 'Majestic - City Market', officers: 55, contact: '080-22943750' },
            { name: 'Hebbal Police Station', sector: 'North', lat: 13.0350, lng: 77.5950, jurisdiction: 'Hebbal - Yeshwanthpur', officers: 35, contact: '080-22943860' },
            { name: 'Marathahalli PS', sector: 'East', lat: 12.9570, lng: 77.7000, jurisdiction: 'Marathahalli - ORR', officers: 42, contact: '080-22943970' },
        ];
        for (const ps of policeStations) {
            await client.query(`INSERT INTO police_stations (name, sector, lat, lng, jurisdiction, officers, contact) VALUES ($1,$2,$3,$4,$5,$6,$7)`, [ps.name, ps.sector, ps.lat, ps.lng, ps.jurisdiction, ps.officers, ps.contact]);
        }
        const metroStations = [
            { name: 'MG Road', line: 'Purple', lat: 12.9756, lng: 77.5946, zone: 'CBD', ridership: 124000 },
            { name: 'Indiranagar', line: 'Purple', lat: 12.9718, lng: 77.6410, zone: 'East', ridership: 89000 },
            { name: 'Majestic', line: 'Purple/Green', lat: 12.9763, lng: 77.5710, zone: 'Central', ridership: 215000 },
            { name: 'Jayanagar', line: 'Green', lat: 12.9304, lng: 77.5830, zone: 'South', ridership: 67000 },
            { name: 'Koramangala', line: 'Yellow', lat: 12.9350, lng: 77.6130, zone: 'South', ridership: 34000 },
            { name: 'Whitefield', line: 'Purple', lat: 12.9698, lng: 77.7500, zone: 'East', ridership: 52000 },
            { name: 'Yelachenahalli', line: 'Green', lat: 12.9090, lng: 77.5690, zone: 'South', ridership: 28000 },
            { name: 'Yeshwanthpur', line: 'Green', lat: 13.0220, lng: 77.5460, zone: 'North', ridership: 45000 },
        ];
        for (const ms of metroStations) {
            await client.query(`INSERT INTO metro_stations (name, line, lat, lng, zone, daily_ridership) VALUES ($1,$2,$3,$4,$5,$6)`, [ms.name, ms.line, ms.lat, ms.lng, ms.zone, ms.ridership]);
        }
        const junctions = [
            { name: 'Silk Board Junction', type: 'junction', lat: 12.9170, lng: 77.6220, congestion: 'critical', sector: 'South' },
            { name: 'KR Puram Signal', type: 'junction', lat: 12.9680, lng: 77.7050, congestion: 'high', sector: 'East' },
            { name: 'Hebbal Flyover', type: 'junction', lat: 13.0350, lng: 77.5970, congestion: 'high', sector: 'North' },
            { name: 'Marathahalli Bridge', type: 'junction', lat: 12.9569, lng: 77.7012, congestion: 'critical', sector: 'East' },
            { name: 'Majestic Bus Terminal', type: 'terminal', lat: 12.9767, lng: 77.5713, congestion: 'critical', sector: 'Central' },
            { name: 'Shivajinagar Terminal', type: 'terminal', lat: 12.9870, lng: 77.5970, congestion: 'high', sector: 'CBD' },
            { name: 'Commercial Street', type: 'corridor', lat: 12.9820, lng: 77.6070, congestion: 'high', sector: 'CBD' },
            { name: 'Brigade Road Corridor', type: 'corridor', lat: 12.9720, lng: 77.6070, congestion: 'high', sector: 'CBD' },
            { name: 'ORR Marathahalli', type: 'corridor', lat: 12.9600, lng: 77.7200, congestion: 'critical', sector: 'East' },
            { name: 'Yeshwanthpur Circle', type: 'junction', lat: 13.0220, lng: 77.5460, congestion: 'medium', sector: 'North' },
        ];
        for (const j of junctions) {
            await client.query(`INSERT INTO junctions (name, type, lat, lng, congestion_level, sector) VALUES ($1,$2,$3,$4,$5,$6)`, [j.name, j.type, j.lat, j.lng, j.congestion, j.sector]);
        }
        const roads = [
            { name: 'Outer Ring Road', type: 'ring_road', path: [[12.9600, 77.7200], [12.9570, 77.6900], [12.9510, 77.6600], [12.9480, 77.6400], [12.9390, 77.6220], [12.9300, 77.6100], [12.9250, 77.6000], [12.9200, 77.5900], [12.9170, 77.5800], [12.9250, 77.5700], [12.9400, 77.5620], [12.9550, 77.5580], [12.9680, 77.5560], [12.9850, 77.5600], [13.0000, 77.5700], [13.0150, 77.5850], [13.0280, 77.6000], [13.0350, 77.6200], [13.0300, 77.6400], [13.0200, 77.6600], [13.0050, 77.6800], [12.9900, 77.6950], [12.9750, 77.7050], [12.9600, 77.7200]], length_km: 62 },
            { name: 'MG Road', type: 'arterial', path: [[12.9756, 77.5946], [12.9730, 77.6000], [12.9720, 77.6070]], length_km: 2.5 },
            { name: 'Old Airport Road', type: 'corridor', path: [[12.9720, 77.6200], [12.9680, 77.6320], [12.9650, 77.6400], [12.9620, 77.6480]], length_km: 4.8 },
            { name: 'Metro Purple Line', type: 'connector', path: [[12.9756, 77.5946], [12.9730, 77.6100], [12.9718, 77.6410], [12.9698, 77.7500]], length_km: 18 },
            { name: 'Metro Green Line', type: 'connector', path: [[13.0220, 77.5460], [13.0000, 77.5550], [12.9850, 77.5620], [12.9763, 77.5710], [12.9650, 77.5750], [12.9510, 77.5780], [12.9304, 77.5830], [12.9090, 77.5690]], length_km: 20 },
            { name: 'Silk Board - KR Puram', type: 'major', path: [[12.9170, 77.6220], [12.9220, 77.6350], [12.9300, 77.6500], [12.9400, 77.6650], [12.9480, 77.6800], [12.9550, 77.6920], [12.9600, 77.7000], [12.9680, 77.7050]], length_km: 12 },
        ];
        for (const rd of roads) {
            await client.query(`INSERT INTO roads (name, type, path_json, length_km, congestion) VALUES ($1,$2,$3,$4,$5)`, [rd.name, rd.type, JSON.stringify(rd.path), rd.length_km, 'high']);
        }
        await client.query('COMMIT');
        console.log('Database seeded successfully');
    }
    catch (err) {
        await client.query('ROLLBACK');
        console.error('Seed error:', err);
        throw err;
    }
    finally {
        client.release();
    }
}
if (process.argv[1] && (process.argv[1].replace(/\\/g, '/').endsWith('seed.ts') || process.argv[1].replace(/\\/g, '/').endsWith('seed.js'))) {
    seed().then(() => process.exit(0)).catch(() => process.exit(1));
}
//# sourceMappingURL=seed.js.map