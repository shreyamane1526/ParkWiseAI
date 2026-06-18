import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from './pool.js';
import { initDatabase } from './schema.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const csvDir = path.join(__dirname, '../services/data');

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

export async function seed() {
  // 1. Drop old tables CASCADE
  const dropClient = await pool.connect();
  try {
    console.log('Dropping old tables...');
    await dropClient.query('DROP TABLE IF EXISTS hotspot_log, zone_metrics, spillover_edges, spillover_nodes, patrol_routes, forecasts, alerts, violations, reports, users, zones, police_stations, metro_stations, junctions, roads CASCADE');
    console.log('Tables dropped successfully.');
  } catch (err) {
    console.error('Error dropping tables:', err);
  } finally {
    dropClient.release();
  }

  // 2. Re-initialize schema
  console.log('Re-initializing database schema...');
  await initDatabase();

  // 3. Connect client for seeding
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // Seed default users
    console.log('Seeding users...');
    const pw = await bcrypt.hash('password123', 10);
    await client.query(
      `INSERT INTO users (email, password, name, role) VALUES
       ('officer@parkwise.gov', $1, 'Inspector Sharma', 'officer'),
       ('manager@parkwise.gov', $1, 'Commissioner Patel', 'manager'),
       ('commissioner@parkwise.gov', $1, 'Director Venkatesh', 'commissioner')`,
      [pw]
    );

    const pw2 = await bcrypt.hash('demo123', 10);
    const demoUsers = [
      ['officer@demo', pw2, 'Traffic Officer (Demo)', 'officer'],
      ['manager@demo', pw2, 'Operations Manager (Demo)', 'manager'],
      ['commissioner@demo', pw2, 'Commissioner (Demo)', 'commissioner'],
    ];
    for (const [e, p, n, r] of demoUsers) {
      await client.query(
        `INSERT INTO users (email, password, name, role) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING`,
        [e, p, n, r]
      );
    }

    // 1. Parse risk_predictions.csv to map forecast risks
    console.log('Parsing risk predictions...');
    const riskMap = new Map<string, { risk: number; label: string }>();
    const riskCsvPath = path.join(csvDir, 'risk_predictions.csv');
    if (fs.existsSync(riskCsvPath)) {
      const content = fs.readFileSync(riskCsvPath, 'utf-8');
      const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
      for (let i = 1; i < lines.length; i++) {
        const parts = parseCsvLine(lines[i]);
        if (parts.length < 6) continue;
        const [name, , , , riskClassStr, label] = parts;
        const riskClass = parseInt(riskClassStr, 10);
        // Map risk class to probability percentage
        const riskVal = riskClass === 3 ? 95 : riskClass === 2 ? 80 : riskClass === 1 ? 55 : 25;
        riskMap.set(name, { risk: riskVal, label });
      }
    }

    // 2. Parse traffic_intelligence.csv to seed zones
    console.log('Parsing traffic intelligence and seeding zones...');
    const zonesList: any[] = [];
    const zoneNameToId = new Map<string, number>();
    const trafficCsvPath = path.join(csvDir, 'traffic_intelligence.csv');
    
    if (fs.existsSync(trafficCsvPath)) {
      const content = fs.readFileSync(trafficCsvPath, 'utf-8');
      const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
      
      for (let i = 1; i < lines.length; i++) {
        const parts = parseCsvLine(lines[i]);
        if (parts.length < 18) continue;
        
        const [
          name, violationCountStr, latStr, lngStr, volumeScoreStr, 
          , , , , , , growthSlopeStr, , pciiStr, , , , severityStr
        ] = parts;
        
        const lat = parseFloat(latStr);
        const lng = parseFloat(lngStr);
        const pcii = parseFloat(pciiStr);
        const violations = parseInt(violationCountStr, 10);
        const severity = severityStr.toLowerCase();
        const growthSlope = parseFloat(growthSlopeStr);
        const volumeScore = parseFloat(volumeScoreStr);

        let sector = 'Central';
        if (lat > 12.99) sector = 'North';
        else if (lat < 12.94) sector = 'South';
        else if (lng > 77.63) sector = 'East';
        else if (lng < 77.55) sector = 'West';
        else if (lng >= 77.58 && lng <= 77.62) sector = 'CBD';

        // Congestion Impact: PCII (0-100) combined with volume score
        const congestionImpact = Math.round(pcii * 0.8 + volumeScore * 0.2);

        // Determine trend
        const trend = growthSlope > 5 ? 'up' : growthSlope < -2 ? 'down' : 'stable';
        const growth = parseFloat((growthSlope * 10).toFixed(1));

        // Peak hour assignment based on sector
        const peak = sector === 'North' || sector === 'CBD' ? '08:00–10:00' : '17:30–19:30';

        // Retrieve risk prediction
        const pred = riskMap.get(name) || { risk: Math.min(99, Math.max(10, Math.round(pcii))), label: severity };

        zonesList.push({
          name, sector, lat, lng, pcii, severity, violations, congestionImpact, peak, risk: pred.risk, trend, growth
        });
      }
    }

    // Insert zones
    for (const z of zonesList) {
      const res = await client.query(
        `INSERT INTO zones (name, sector, lat, lng, pcii, severity, violation_count, congestion_impact, peak_hour, forecast_risk, trend_direction, growth_percent)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
        [z.name, z.sector, z.lat, z.lng, z.pcii, z.severity, z.violations, z.congestionImpact, z.peak, z.risk, z.trend, z.growth]
      );
      const insertedId = res.rows[0].id;
      zoneNameToId.set(z.name, insertedId);
      z.id = insertedId;
    }
    console.log(`Seeded ${zonesList.length} zones`);

    // 3. Parse daily_features.csv to seed violations and zone_metrics
    console.log('Parsing daily features and seeding zone metrics & historical violations...');
    const dailyCsvPath = path.join(csvDir, 'daily_features.csv');
    if (fs.existsSync(dailyCsvPath)) {
      const content = fs.readFileSync(dailyCsvPath, 'utf-8');
      const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
      
      const violationTypes = ['No Parking', 'Double Parking', 'No Stopping', 'Footpath Parking', 'Unauthorized Parking'];
      const vehicleTypes = ['Car', 'SUV', 'Two-Wheeler', 'Auto', 'Bus', 'Truck'];

      // We only insert recent metrics/violations to keep seeding speedy
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 14);

      for (let i = 1; i < lines.length; i++) {
        const parts = parseCsvLine(lines[i]);
        if (parts.length < 3) continue;
        
        const [name, dateStr, violationsStr] = parts;
        const zoneId = zoneNameToId.get(name);
        if (!zoneId) continue;

        const date = new Date(dateStr);
        const violationsCount = parseInt(violationsStr, 10);
        const zoneObj = zonesList.find(z => z.id === zoneId);
        const pcii = zoneObj ? zoneObj.pcii : 50;
        const baseImpact = zoneObj ? zoneObj.congestionImpact : 40;

        // Seed zone metrics
        await client.query(
          `INSERT INTO zone_metrics (zone_id, date, violation_count, pcii, congestion_impact, enforcement_actions)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [zoneId, dateStr, violationsCount, pcii, Math.min(100, Math.round(baseImpact + (violationsCount / 10))), Math.max(0, Math.round(violationsCount / 4))]
        );

        // For dates in the last 14 days, seed individual violations
        if (date >= cutoffDate && violationsCount > 0) {
          const insertCount = Math.min(5, violationsCount);
          for (let v = 0; v < insertCount; v++) {
            const timestamp = new Date(date);
            timestamp.setHours(8 + Math.floor(Math.random() * 12), Math.floor(Math.random() * 60));
            const vType = violationTypes[Math.floor(Math.random() * violationTypes.length)];
            const vehType = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];
            await client.query(
              `INSERT INTO violations (zone_id, timestamp, type, vehicle_type, location) VALUES ($1,$2,$3,$4,$5)`,
              [zoneId, timestamp.toISOString(), vType, vehType, name]
            );
          }
        }
      }
    }

    // 4. Seed alerts dynamically
    console.log('Seeding alerts...');
    const alertMessages = [
      { msg: 'PCII spike predicted soon — immediate patrol recommended', cat: 'congestion', sev: 'critical' },
      { msg: 'Illegal parking cluster detected near transit station', cat: 'enforcement', sev: 'high' },
      { msg: 'Spillover congestion buildup detected from adjacent junction', cat: 'spillover', sev: 'critical' },
      { msg: 'Weekend traffic surge expected during peak evening window', cat: 'forecast', sev: 'medium' },
      { msg: 'Traffic flow normal — alert cleared', cat: 'general', sev: 'low' },
    ];
    for (let i = 0; i < 25; i++) {
      const a = alertMessages[i % alertMessages.length];
      const randomZone = zonesList[Math.floor(Math.random() * zonesList.length)];
      await client.query(
        `INSERT INTO alerts (zone_id, message, severity, category, created_at)
         VALUES ($1,$2,$3,$4,NOW() - interval '${Math.floor(Math.random() * 72)} hours')`,
        [randomZone.id, a.msg, a.sev, a.cat]
      );
    }

    // 5. Seed forecasts from risk_predictions.csv
    console.log('Seeding forecasts...');
    for (const z of zonesList) {
      // 24h window
      await client.query(
        `INSERT INTO forecasts (zone_id, risk_probability, forecast_window, expected_congestion, severity)
         VALUES ($1,$2,$3,$4,$5)`,
        [z.id, z.risk, '24h', z.risk > 80 ? 'Severe' : z.risk > 60 ? 'Heavy' : z.risk > 40 ? 'Moderate' : 'Normal', z.severity]
      );
      // 7d window
      await client.query(
        `INSERT INTO forecasts (zone_id, risk_probability, forecast_window, expected_congestion, severity)
         VALUES ($1,$2,$3,$4,$5)`,
        [z.id, Math.max(10, z.risk - 10), '7d', z.risk > 70 ? 'Heavy' : 'Moderate', z.severity]
      );
    }

    // 6. Seed patrol routes from patrol_route_order.csv and patrol_routes.csv
    console.log('Seeding patrol routes...');
    const routeOrderCsvPath = path.join(csvDir, 'patrol_route_order.csv');
    const patrolRoutesCsvPath = path.join(csvDir, 'patrol_routes.csv');
    const scoreMap = new Map<string, number>();

    if (fs.existsSync(patrolRoutesCsvPath)) {
      const content = fs.readFileSync(patrolRoutesCsvPath, 'utf-8');
      const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
      for (let i = 1; i < lines.length; i++) {
        const parts = parseCsvLine(lines[i]);
        if (parts.length < 3) continue;
        const [unit, name, scoreStr] = parts;
        scoreMap.set(`${unit.trim().toUpperCase().replace(/\s+/g, '-')}_${name.trim()}`, parseFloat(scoreStr));
      }
    }

    if (fs.existsSync(routeOrderCsvPath)) {
      const content = fs.readFileSync(routeOrderCsvPath, 'utf-8');
      const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
      
      for (let i = 1; i < lines.length; i++) {
        const parts = parseCsvLine(lines[i]);
        if (parts.length < 5) continue;
        
        const [unit, stopOrderStr, name, latStr, lngStr] = parts;
        const stopOrder = parseInt(stopOrderStr, 10);
        const lat = parseFloat(latStr);
        const lng = parseFloat(lngStr);
        
        const zoneId = zoneNameToId.get(name);
        const zoneObj = zonesList.find(z => z.id === zoneId);
        
        const unitId = unit.toUpperCase().replace(/\s+/g, '-');
        const sector = zoneObj ? zoneObj.sector : 'General';
        
        const scoreKey = `${unitId}_${name}`;
        const rawScore = scoreMap.get(scoreKey) || 30;
        const impactReduction = Math.min(100, Math.round(rawScore));

        if (zoneId) {
          await client.query(
            `INSERT INTO patrol_routes (zone_id, unit_id, sequence, coverage_area, impact_reduction, lat, lng)
             VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [zoneId, unitId, stopOrder, sector, impactReduction, lat, lng]
          );
        }
      }
    }

    // 7. Seed spillover nodes and edges from spillover_network.csv & influential_hotspots.csv
    console.log('Seeding spillover network...');
    const spilloverCsvPath = path.join(csvDir, 'spillover_network.csv');
    const influentialCsvPath = path.join(csvDir, 'influential_hotspots.csv');
    const influenceScoreMap = new Map<string, number>();

    if (fs.existsSync(influentialCsvPath)) {
      const content = fs.readFileSync(influentialCsvPath, 'utf-8');
      const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
      for (let i = 1; i < lines.length; i++) {
        const parts = parseCsvLine(lines[i]);
        if (parts.length < 4) continue;
        const [name, , , scoreStr] = parts;
        influenceScoreMap.set(name, parseFloat(scoreStr));
      }
    }

    if (fs.existsSync(spilloverCsvPath)) {
      const content = fs.readFileSync(spilloverCsvPath, 'utf-8');
      const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
      
      const uniqueNodes = new Set<string>();
      const edgesList: { source: string; target: string; strength: number }[] = [];

      for (let i = 1; i < lines.length; i++) {
        const parts = parseCsvLine(lines[i]);
        if (parts.length < 5) continue;
        const [source, target, , , strengthStr] = parts;
        const strength = parseFloat(strengthStr);
        const strVal = parseFloat(Math.min(1.0, Math.max(0.1, strength / 10.0)).toFixed(2));
        edgesList.push({ source, target, strength: strVal });
        uniqueNodes.add(source);
        uniqueNodes.add(target);
      }

      const spilloverNodeNameToId = new Map<string, number>();
      for (const nodeName of uniqueNodes) {
        const zone = zonesList.find(z => z.name === nodeName);
        let type = 'junction';
        if (nodeName.includes('Metro') || nodeName.includes('Station')) type = 'metro';
        else if (nodeName.includes('Terminal') || nodeName.includes('Bus')) type = 'bus_terminal';
        else if (nodeName.includes('Builders') || nodeName.includes('Market') || nodeName.includes('Plaza') || nodeName.includes('Hospital')) type = 'commercial';
        
        const lat = zone ? zone.lat : (12.97 + (Math.random() - 0.5) * 0.08);
        const lng = zone ? zone.lng : (77.59 + (Math.random() - 0.5) * 0.08);
        
        const pcii = zone ? zone.pcii : 50;
        const influence = Math.round(influenceScoreMap.get(nodeName) || pcii);
        const severity = zone ? zone.severity : (influence > 75 ? 'critical' : 'medium');

        const nodeRes = await client.query(
          `INSERT INTO spillover_nodes (name, type, lat, lng, severity, pcii) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
          [nodeName, type, lat, lng, severity, influence]
        );
        spilloverNodeNameToId.set(nodeName, nodeRes.rows[0].id);
      }

      for (const e of edgesList) {
        const sId = spilloverNodeNameToId.get(e.source);
        const tId = spilloverNodeNameToId.get(e.target);
        if (sId && tId) {
          await client.query(
            `INSERT INTO spillover_edges (source_id, target_id, influence_strength) VALUES ($1,$2,$3)`,
            [sId, tId, e.strength]
          );
        }
      }
      console.log(`Seeded ${uniqueNodes.size} spillover nodes and ${edgesList.length} edges`);
    }

    // 8. Seed reports using zonesList congestion_impact percentage
    console.log('Seeding reports...');
    const reportTypes = ['daily', 'weekly', 'forecast', 'enforcement'];
    const avgCongestionImpact = Math.round(zonesList.reduce((s, z) => s + z.congestionImpact, 0) / zonesList.length);
    const totalViolations = zonesList.reduce((s, z) => s + z.violations, 0);

    for (const t of reportTypes) {
      await client.query(
        `INSERT INTO reports (type, title, period, total_violations, avg_congestion_impact, avg_pcii, critical_zones)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [t, `PARKWISE AI ${t.charAt(0).toUpperCase() + t.slice(1)} Report`, 'Last 7 Days', totalViolations, avgCongestionImpact, Math.round(zonesList.reduce((s, z) => s + z.pcii, 0) / zonesList.length), zonesList.filter(z => z.severity === 'critical').length]
      );
    }

    // 9. Seed GIS layers (police_stations, metro_stations, roads, junctions)
    console.log('Seeding static GIS reference layers...');
    const policeStations = [
      { name:'MG Road Police Station', sector:'CBD', lat:12.9720, lng:77.5960, jurisdiction:'MG Road - Brigade Road', officers:45, contact:'080-22943201' },
      { name:'Indiranagar Police Station', sector:'East', lat:12.9680, lng:77.6410, jurisdiction:'Indiranagar - HAL Airport', officers:52, contact:'080-22943310' },
      { name:'Koramangala Police Station', sector:'South', lat:12.9300, lng:77.6150, jurisdiction:'Koramangala - BTM', officers:48, contact:'080-22943420' },
      { name:'Whitefield Police Station', sector:'East', lat:12.9700, lng:77.7500, jurisdiction:'Whitefield - IT Corridor', officers:38, contact:'080-22943530' },
    ];
    for (const ps of policeStations) {
      await client.query(`INSERT INTO police_stations (name, sector, lat, lng, jurisdiction, officers, contact) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [ps.name, ps.sector, ps.lat, ps.lng, ps.jurisdiction, ps.officers, ps.contact]);
    }

    const metroStations = [
      { name:'MG Road', line:'Purple', lat:12.9756, lng:77.5946, zone:'CBD', ridership:124000 },
      { name:'Indiranagar', line:'Purple', lat:12.9718, lng:77.6410, zone:'East', ridership:89000 },
      { name:'Majestic', line:'Purple/Green', lat:12.9763, lng:77.5710, zone:'Central', ridership:215000 },
    ];
    for (const ms of metroStations) {
      await client.query(`INSERT INTO metro_stations (name, line, lat, lng, zone, daily_ridership) VALUES ($1,$2,$3,$4,$5,$6)`,
        [ms.name, ms.line, ms.lat, ms.lng, ms.zone, ms.ridership]);
    }

    // Seed junctions dynamically from traffic intelligence!
    console.log('Seeding junctions from traffic intelligence...');
    for (const z of zonesList) {
      await client.query(`INSERT INTO junctions (name, type, lat, lng, congestion_level, sector) VALUES ($1,$2,$3,$4,$5,$6)`,
        [z.name, 'junction', z.lat, z.lng, z.severity, z.sector]);
    }

    const roads = [
      { name:'Outer Ring Road', type:'ring_road', path:[[12.9600,77.7200],[12.9570,77.6900],[12.9510,77.6600],[12.9480,77.6400],[12.9390,77.6220],[12.9300,77.6100],[12.9250,77.6000],[12.9200,77.5900],[12.9170,77.5800],[12.9250,77.5700]], length_km:62 },
      { name:'MG Road', type:'arterial', path:[[12.9756,77.5946],[12.9730,77.6000],[12.9720,77.6070]], length_km:2.5 },
      { name:'Old Airport Road', type:'corridor', path:[[12.9720,77.6200],[12.9680,77.6320],[12.9650,77.6400],[12.9620,77.6480]], length_km:4.8 },
    ];
    for (const rd of roads) {
      await client.query(`INSERT INTO roads (name, type, path_json, length_km, congestion) VALUES ($1,$2,$3,$4,$5)`,
        [rd.name, rd.type, JSON.stringify(rd.path), rd.length_km, 'high']);
    }

    await client.query('COMMIT');
    console.log('Database seeded successfully from CSV files!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed error:', err);
    throw err;
  } finally {
    client.release();
  }
}

if (process.argv[1] && (process.argv[1].replace(/\\/g,'/').endsWith('seed.ts') || process.argv[1].replace(/\\/g,'/').endsWith('seed.js'))) {
  seed().then(() => process.exit(0)).catch(() => process.exit(1));
}
