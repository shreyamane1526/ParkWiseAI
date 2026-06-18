import {
  Zone, Hotspot, Alert, SpilloverNode, SpilloverEdge, SpilloverNetwork,
  ForecastDay, ForecastZone, WeeklyDataPoint, MonthlyDataPoint, HourlyDataPoint,
  TemporalHeatmapRow, PatrolUnit, PatrolRoute, EnforcementPriority,
  Explanation, EconomicDataPoint, OverviewStats, Report,
  SimulatorResult, EmergingHotspot, ReportStats, Severity,
} from '../../types/index.js';

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

// Global cached structures
let bengaluruZoneDefs: Zone[] = [];
const riskPredictionsMap = new Map<string, { risk: number; label: string }>();
const patrolSummaryMap = new Map<string, number>();
const influenceScoreMap = new Map<string, number>();
const dailyFeaturesMap = new Map<string, any[]>();

// Helper to load and parse everything on startup
function loadCsvDatasets() {
  try {
    const trafficCsv = path.join(__dirname, 'traffic_intelligence.csv');
    const riskCsv = path.join(__dirname, 'risk_predictions.csv');
    const patrolSumCsv = path.join(__dirname, 'patrol_summary.csv');
    const influentialCsv = path.join(__dirname, 'influential_hotspots.csv');
    const dailyCsv = path.join(__dirname, 'daily_features.csv');

    // Load risk predictions
    if (fs.existsSync(riskCsv)) {
      const content = fs.readFileSync(riskCsv, 'utf-8');
      const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
      for (let i = 1; i < lines.length; i++) {
        const parts = parseCsvLine(lines[i]);
        if (parts.length < 6) continue;
        const [name, , , , riskClassStr, label] = parts;
        const riskClass = parseInt(riskClassStr, 10);
        const riskVal = riskClass === 3 ? 95 : riskClass === 2 ? 80 : riskClass === 1 ? 55 : 25;
        riskPredictionsMap.set(name, { risk: riskVal, label });
      }
    }

    // Load patrol summaries
    if (fs.existsSync(patrolSumCsv)) {
      const content = fs.readFileSync(patrolSumCsv, 'utf-8');
      const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
      for (let i = 1; i < lines.length; i++) {
        const parts = parseCsvLine(lines[i]);
        if (parts.length < 2) continue;
        const [unit, scoreStr] = parts;
        patrolSummaryMap.set(unit.trim(), parseFloat(scoreStr));
      }
    }

    // Load influence scores
    if (fs.existsSync(influentialCsv)) {
      const content = fs.readFileSync(influentialCsv, 'utf-8');
      const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
      for (let i = 1; i < lines.length; i++) {
        const parts = parseCsvLine(lines[i]);
        if (parts.length < 4) continue;
        const [name, , , scoreStr] = parts;
        influenceScoreMap.set(name, parseFloat(scoreStr));
      }
    }

    // Load daily features for historical time-series
    if (fs.existsSync(dailyCsv)) {
      const content = fs.readFileSync(dailyCsv, 'utf-8');
      const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
      for (let i = 1; i < lines.length; i++) {
        const parts = parseCsvLine(lines[i]);
        if (parts.length < 3) continue;
        const [name, dateStr, violationsStr] = parts;
        const violations = parseInt(violationsStr, 10);
        
        if (!dailyFeaturesMap.has(name)) {
          dailyFeaturesMap.set(name, []);
        }
        dailyFeaturesMap.get(name)!.push({
          date: dateStr,
          violations: violations
        });
      }
    }

    // Load main zones from traffic_intelligence.csv
    if (fs.existsSync(trafficCsv)) {
      const content = fs.readFileSync(trafficCsv, 'utf-8');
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
        const severity = severityStr.toLowerCase() as Severity;
        const growthSlope = parseFloat(growthSlopeStr);
        const volumeScore = parseFloat(volumeScoreStr);

        let sector = 'Central';
        if (lat > 12.99) sector = 'North';
        else if (lat < 12.94) sector = 'South';
        else if (lng > 77.63) sector = 'East';
        else if (lng < 77.55) sector = 'West';
        else if (lng >= 77.58 && lng <= 77.62) sector = 'CBD';

        const congestionImpact = Math.round(pcii * 0.8 + volumeScore * 0.2);
        const peak = sector === 'North' || sector === 'CBD' ? '08:00–10:00' : '17:30–19:30';
        const pred = riskPredictionsMap.get(name) || { risk: Math.min(99, Math.max(10, Math.round(pcii))), label: severity };
        const growth = parseFloat((growthSlope * 10).toFixed(1));

        // Load 7-day trend from daily features or default to violations trend
        let trend = [40, 48, 55, 62, 68, 73, Math.round(pcii)];
        const hist = dailyFeaturesMap.get(name);
        if (hist && hist.length >= 7) {
          const sorted = hist.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
          trend = sorted.slice(-7).map(h => Math.min(100, Math.max(10, Math.round(h.violations * 1.5))));
        }

        bengaluruZoneDefs.push({
          id: i,
          name,
          short: name.split(' - ')[1] || name.split(' - ')[0] || name,
          sector,
          lat,
          lng,
          pcii,
          severity,
          violations,
          congestionImpact,
          peakHour: peak,
          forecastRisk: pred.risk,
          growth,
          trend,
          zone: `${sector} Bengaluru`,
          action: severity === 'critical' 
            ? 'Surge enforcement patrol recommended' 
            : severity === 'high' 
              ? 'Targeted check window recommended' 
              : 'Routine checks sufficient'
        });
      }
    }
  } catch (e) {
    console.error("Failed to parse CSV in MockDataService:", e);
  }
}

// Initialise on load
loadCsvDatasets();

const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export class MockDataService {
  getZones(): Zone[] {
    return bengaluruZoneDefs;
  }

  getZoneById(id: number): Zone | undefined {
    return bengaluruZoneDefs.find(z => z.id === id);
  }

  getHotspots(): Hotspot[] {
    return bengaluruZoneDefs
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
        congestionImpact: z.congestionImpact,
        peakHour: z.peakHour,
        riskLevel: z.pcii >= 80 ? 'Level 5' : z.pcii >= 65 ? 'Level 4' : z.pcii >= 50 ? 'Level 3' : 'Level 2',
        detectedAt: new Date(Date.now() - 3600000).toISOString(),
        trendDirection: z.growth > 3 ? 'up' : z.growth < -1 ? 'down' : 'stable',
        growthPercent: z.growth,
      }));
  }

  getHotspotById(id: number): Hotspot | undefined {
    return this.getHotspots().find(h => h.id === id);
  }

  getEmergingHotspots(): EmergingHotspot[] {
    const emergingCsvPath = path.join(__dirname, 'emerging_hotspots.csv');
    let results: EmergingHotspot[] = [];

    try {
      if (fs.existsSync(emergingCsvPath)) {
        const fileContent = fs.readFileSync(emergingCsvPath, 'utf-8');
        const lines = fileContent.split(/\r?\n/).filter(line => line.trim().length > 0);
        
        for (let i = 1; i < lines.length; i++) {
          const parts = parseCsvLine(lines[i]);
          if (parts.length < 7) continue;
          
          const [name, slopeStr, pValueStr, avgViolationsStr, pciiStr, severityStr, emergingStr] = parts;
          if (emergingStr.toLowerCase() !== 'true') continue;
          
          const slope = parseFloat(slopeStr);
          const pValue = parseFloat(pValueStr);
          const avgViolations = parseFloat(avgViolationsStr);
          const pcii = parseFloat(pciiStr);
          const severity = severityStr.toLowerCase() as Severity;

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
              `Statistically significant growth trend (p-value: ${pValue.toFixed(5)})`,
              `Recent violation volume: ${avgViolations.toFixed(2)}/day`,
              `Growth rate (Mann-Kendall slope: ${slope.toFixed(4)})`
            ],
            short: zone ? zone.short : (name.split(' - ')[1] || name),
            zone: zone ? zone.zone : 'Central Bengaluru',
            trend: zone ? zone.trend : [20, 25, 28, 33, 39, 44, 50],
            forecastRisk: zone ? zone.forecastRisk : riskFactor,
          });
        }
      }
    } catch (e) {
      console.error("Failed to parse emerging_hotspots.csv:", e);
    }
    return results;
  }

  getWeeklyData(): WeeklyDataPoint[] {
    // Generate averages based on cached zone violations
    const totalViolations = bengaluruZoneDefs.reduce((s, z) => s + z.violations, 0);
    const avgWeeklyViolations = Math.round(totalViolations / 7);
    return DAYS.map((d, index) => {
      // Add slight variance per day (higher on weekends/Fridays)
      const multiplier = d === "Fri" || d === "Sat" ? 1.25 : d === "Sun" ? 0.9 : 0.95;
      const violations = Math.round(avgWeeklyViolations * multiplier);
      // Average congestion impact
      const loss = Math.round(bengaluruZoneDefs.reduce((s, z) => s + z.congestionImpact, 0) / bengaluruZoneDefs.length);
      return {
        day: d,
        violations: violations,
        loss: Math.min(100, Math.round(loss * multiplier))
      };
    });
  }

  getMonthlyData(): MonthlyDataPoint[] {
    const totalViolations = bengaluruZoneDefs.reduce((s, z) => s + z.violations, 0);
    return MONTHS.map((m, index) => {
      const multiplier = 0.9 + Math.sin(index * 0.5) * 0.15;
      return {
        month: m,
        violations: Math.round(totalViolations * 4 * multiplier),
        projected: Math.round(totalViolations * 4.2 * multiplier),
      };
    });
  }

  getHourlyData(): HourlyDataPoint[] {
    const totalViolations = bengaluruZoneDefs.reduce((s, z) => s + z.violations, 0);
    const hourlyAverage = totalViolations / 24;
    return Array.from({length:24}, (_, h) => {
      let vFactor = 0.3; // late night low
      if (h >= 8 && h <= 11) vFactor = 1.8; // AM peak
      else if (h >= 17 && h <= 20) vFactor = 2.1; // PM peak
      else if (h >= 12 && h <= 16) vFactor = 1.1; // midday
      return { 
        hour: `${String(h).padStart(2,"0")}:00`, 
        violations: Math.round(hourlyAverage * vFactor) 
      };
    });
  }

  getTemporalHeatmap(): TemporalHeatmapRow[] {
    return DAYS.map(day => {
      const multiplier = day === "Fri" || day === "Sat" ? 1.2 : 0.9;
      return {
        day,
        hours: Array.from({length:24}, (_, h) => {
          let v = 20;
          if (h >= 8 && h <= 11) v = 85;
          else if (h >= 17 && h <= 20) v = 95;
          else if (h >= 23 || h <= 4) v = 8;
          return Math.min(100, Math.round(v * multiplier));
        }),
      };
    });
  }

  getAlerts(): Alert[] {
    // Generate alerts based on critical zones from CSV
    const critZones = bengaluruZoneDefs.filter(z => z.severity === 'critical');
    return critZones.slice(0, 8).map((z, i) => ({
      id: i + 1,
      severity: z.severity,
      zone: z.name,
      message: i % 2 === 0 
        ? `PCII spike predicted: ${z.pcii} -> ${Math.min(99, z.pcii + 4)} within 30 min`
        : `Spillover impact detected from adjacent high-congestion zones`,
      time: `${5 + i * 8} min ago`,
      category: i % 2 === 0 ? 'congestion' : 'spillover',
    }));
  }

  getSpilloverNetwork(): SpilloverNetwork {
    const spilloverCsv = path.join(__dirname, 'spillover_network.csv');
    const nodesMap = new Map<string, any>();
    const edgesList: SpilloverEdge[] = [];

    try {
      if (fs.existsSync(spilloverCsv)) {
        const content = fs.readFileSync(spilloverCsv, 'utf-8');
        const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
        
        for (let i = 1; i < lines.length; i++) {
          const parts = parseCsvLine(lines[i]);
          if (parts.length < 5) continue;
          
          const [source, target, , , strengthStr] = parts;
          const strength = parseFloat(strengthStr);
          const strVal = parseFloat(Math.min(1.0, Math.max(0.1, strength / 10.0)).toFixed(2));

          edgesList.push({
            source,
            target,
            strength: strVal
          });

          nodesMap.set(source, source);
          nodesMap.set(target, target);
        }
      }
    } catch (e) {
      console.error("Failed to parse spillover network in mock service:", e);
    }

    const nodesList: SpilloverNode[] = Array.from(nodesMap.keys()).map((nodeName, idx) => {
      const zone = bengaluruZoneDefs.find(z => z.name === nodeName);
      const lat = zone ? zone.lat : (12.97 + (Math.random() - 0.5) * 0.05);
      const lng = zone ? zone.lng : (77.59 + (Math.random() - 0.5) * 0.05);
      const influenceScore = influenceScoreMap.get(nodeName) || (zone ? zone.pcii : 50);
      const severity = zone ? zone.severity : (influenceScore > 75 ? 'critical' : 'medium');
      
      // Calculate layout coordinates for graph view
      const angle = (idx / nodesMap.size) * 2 * Math.PI;
      const x = Math.round(500 + Math.cos(angle) * 350);
      const y = Math.round(330 + Math.sin(angle) * 230);

      return {
        id: nodeName,
        label: nodeName.split(' - ')[1] || nodeName,
        type: nodeName.includes('Metro') || nodeName.includes('Station') ? 'metro' : 'junction',
        lat,
        lng,
        influence: Math.round(influenceScore),
        severity,
        x,
        y
      };
    });

    return {
      nodes: nodesList,
      edges: edgesList
    };
  }

  getForecasts(): ForecastDay[] {
    const today = new Date();
    const days = ["Today","Thu","Fri","Sat","Sun","Mon","Tue"];
    const critZones = bengaluruZoneDefs.filter(z => z.severity === 'critical').map(z => z.short);
    
    return days.map((d, i) => {
      const date = new Date(today);
      date.setDate(date.getDate() + i);
      const dayZones = critZones.slice(i, i + 3);
      return {
        day: d,
        date: date.toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric' }),
        risk: 70 + (i * 3) % 25,
        zones: dayZones.length > 0 ? dayZones : ["Silk Board", "Hebbal"],
        weather: i % 3 === 0 ? "Clear" : i % 3 === 1 ? "Partly Cloudy" : "Rain",
      };
    });
  }

  getForecastZones(): ForecastZone[] {
    return bengaluruZoneDefs.map(z => ({
      zoneId: z.id,
      zoneName: z.name,
      short: z.short,
      lat: z.lat,
      lng: z.lng,
      riskProbability: z.forecastRisk,
      forecastRisk: z.forecastRisk,
      forecastWindow: '24h',
      expectedCongestion: z.forecastRisk > 85 ? 'Severe' : z.forecastRisk > 70 ? 'Heavy' : z.forecastRisk > 50 ? 'Moderate' : 'Normal',
      severity: z.severity,
      pcii: z.pcii,
      congestionImpact: z.congestionImpact,
      peakHour: z.peakHour
    }));
  }

  getPatrolUnits(): PatrolUnit[] {
    // Determine units based on route order
    const orderCsv = path.join(__dirname, 'patrol_route_order.csv');
    const unitsSet = new Set<string>();
    
    try {
      if (fs.existsSync(orderCsv)) {
        const content = fs.readFileSync(orderCsv, 'utf-8');
        const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
        for (let i = 1; i < lines.length; i++) {
          const parts = parseCsvLine(lines[i]);
          if (parts.length > 0) {
            unitsSet.add(parts[0].trim().toUpperCase().replace(/\s+/g, '-'));
          }
        }
      }
    } catch(e) {}

    const list = Array.from(unitsSet);
    const officers = ["Insp. Rajan Kumar", "SI Priya Nair", "Insp. Mohan Das", "SI Kavitha Rao"];
    const vehicles = ["KA-01-AB-7823", "KA-05-CD-3421", "KA-09-EF-5671", "KA-01-GH-2210"];
    
    return list.map((unitId, idx) => {
      const score = Math.round(patrolSummaryMap.get(unitId.replace('-', ' ')) || 82);
      const route = this.getPatrolRoutes().filter(r => r.unitId === unitId);
      const curZone = route.length > 0 ? route[0].zoneName : "BTP082 - KR Market Junction";

      return {
        id: unitId,
        officer: officers[idx % officers.length],
        vehicle: vehicles[idx % vehicles.length],
        zone: curZone,
        status: idx === 2 ? 'standby' as const : idx === 1 ? 'en-route' as const : 'active' as const,
        coverage: score
      };
    });
  }

  getPatrolRoutes(): PatrolRoute[] {
    const orderCsv = path.join(__dirname, 'patrol_route_order.csv');
    const routesCsv = path.join(__dirname, 'patrol_routes.csv');
    const scoreMap = new Map<string, number>();
    const routes: PatrolRoute[] = [];

    try {
      if (fs.existsSync(routesCsv)) {
        const content = fs.readFileSync(routesCsv, 'utf-8');
        const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
        for (let i = 1; i < lines.length; i++) {
          const parts = parseCsvLine(lines[i]);
          if (parts.length < 3) continue;
          const [unit, name, scoreStr] = parts;
          scoreMap.set(`${unit.trim().toUpperCase().replace(/\s+/g, '-')}_${name.trim()}`, parseFloat(scoreStr));
        }
      }

      if (fs.existsSync(orderCsv)) {
        const content = fs.readFileSync(orderCsv, 'utf-8');
        const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
        
        for (let i = 1; i < lines.length; i++) {
          const parts = parseCsvLine(lines[i]);
          if (parts.length < 5) continue;
          
          const [unit, stopOrderStr, name, latStr, lngStr] = parts;
          const stopOrder = parseInt(stopOrderStr, 10);
          const lat = parseFloat(latStr);
          const lng = parseFloat(lngStr);
          
          const zone = bengaluruZoneDefs.find(z => z.name === name);
          const unitId = unit.toUpperCase().replace(/\s+/g, '-');
          
          const scoreKey = `${unitId}_${name}`;
          const rawScore = scoreMap.get(scoreKey) || 75;
          const impact = Math.min(100, Math.round(rawScore));

          routes.push({
            id: i,
            zoneId: zone ? zone.id : i,
            zoneName: name,
            unitId,
            sequence: stopOrder,
            coverageArea: zone ? zone.sector : 'General',
            impactReduction: impact,
            lat,
            lng,
            pcii: zone ? zone.pcii : 50,
            severity: zone ? zone.severity : 'medium'
          });
        }
      }
    } catch (e) {
      console.error("Failed to load patrol routes in service:", e);
    }
    return routes;
  }

  getEnforcementPriorities(): EnforcementPriority[] {
    const simulatorCsv = path.join(__dirname, 'enforcement_simulator.csv');
    const priorities: EnforcementPriority[] = [];

    try {
      if (fs.existsSync(simulatorCsv)) {
        const content = fs.readFileSync(simulatorCsv, 'utf-8');
        const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);
        
        for (let i = 1; i < lines.length; i++) {
          const parts = parseCsvLine(lines[i]);
          if (parts.length < 8) continue;
          
          const [name, pciiStr, severityStr, influencedStr, , patrolScoreStr, , benefitStr] = parts;
          const pcii = parseFloat(pciiStr);
          const severity = severityStr.toLowerCase() as Severity;
          const influenced = parseFloat(influencedStr);
          const benefitScore = parseFloat(benefitStr);
          const patrolScore = parseFloat(patrolScoreStr);

          const zone = bengaluruZoneDefs.find(z => z.name === name);

          priorities.push({
            zoneId: zone ? zone.id : i,
            zoneName: name,
            short: zone ? zone.short : name.split(' - ')[1] || name,
            pcii,
            severity,
            forecastRisk: zone ? zone.forecastRisk : pcii,
            congestionImpact: zone ? zone.congestionImpact : Math.round(pcii),
            peakHour: zone ? zone.peakHour : '08:00-10:00',
            priorityScore: Math.round(benefitScore || patrolScore),
            recommendedUnits: Math.max(1, Math.round(influenced) || 1),
            peakWindow: zone ? zone.peakHour : '08:00-10:00',
            action: zone ? zone.action : 'Enforcement recommended'
          });
        }
      }
    } catch (e) {
      console.error("Failed to parse enforcement priorities:", e);
    }
    return priorities.sort((a,b) => b.priorityScore - a.priorityScore).slice(0, 10);
  }

  getEconomicData(): EconomicDataPoint[] {
    // Represent economic trend chart in Congestion Impact % over the past 14 days
    const totalImpact = bengaluruZoneDefs.reduce((s, z) => s + z.congestionImpact, 0) / bengaluruZoneDefs.length;
    return Array.from({length:14}, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - 13 + i);
      const wave = Math.sin(i * 0.6) * 4;
      return {
        date: d.toLocaleDateString('en-US', { month:'short', day:'numeric' }),
        loss: Math.round(totalImpact + wave), // Represent daily average congestion impact %
        projected: Math.round(totalImpact + wave + (i * 0.4)),
      };
    });
  }

  getOverviewStats(): OverviewStats {
    const zones = this.getZones();
    const weeklyData = this.getWeeklyData();
    const avgCongestionImpact = Math.round(zones.reduce((s, z) => s + z.congestionImpact, 0) / zones.length);
    return {
      totalViolations: zones.reduce((s, z) => s + z.violations, 0),
      avgCongestionImpact,
      avgPCII: Math.round(zones.reduce((s, z) => s + z.pcii, 0) / zones.length),
      activeHotspots: zones.filter(z => z.severity === 'critical' || z.severity === 'high').length,
      criticalZones: zones.filter(z => z.severity === 'critical').length,
      enforcementRate: 78,
      citizenReports: 218,
      weeklyChange: -4.5,
      totalZones: zones.length,
      weeklyData,
      monthlyData: this.getMonthlyData(),
      hourlyData: this.getHourlyData(),
      economicData: this.getEconomicData(),
    };
  }

  getExplanation(zoneId?: number): Explanation {
    const zone = zoneId ? this.getZoneById(zoneId) : bengaluruZoneDefs[0];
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
      ],
      modelConfidence: 0.91,
      prediction: zone?.severity === 'critical' 
        ? 'Critical spatial congestion concentrations predicted' 
        : 'High violation density buildup predicted',
      recommendation: zone?.action || 'Deploy patrol units',
    };
  }

  simulate(params: { reduceViolations?: number; increaseEnforcement?: number; removeHotspot?: boolean; deployAdditionalUnits?: number }): SimulatorResult {
    let pciiReduction = 0, economicSavings = 0, congestionReduction = 0, spilloverReduction = 0;
    if (params.reduceViolations) {
      const pct = Math.min(params.reduceViolations, 100);
      pciiReduction += pct * 0.32;
      congestionReduction += pct * 0.28;
    }
    if (params.increaseEnforcement) {
      const pct = Math.min(params.increaseEnforcement, 100);
      pciiReduction += pct * 0.25;
      congestionReduction += pct * 0.22;
      spilloverReduction += pct * 0.18;
    }
    if (params.removeHotspot) {
      pciiReduction += 12.5;
      congestionReduction += 15.3;
      spilloverReduction += 22.7;
    }
    if (params.deployAdditionalUnits) {
      const units = Math.min(params.deployAdditionalUnits, 20);
      pciiReduction += units * 1.8;
      congestionReduction += units * 1.5;
      spilloverReduction += units * 1.2;
    }
    return {
      pciiReduction: Math.round(pciiReduction * 10) / 10,
      economicSavings: Math.round(congestionReduction * 100), // Map savings as a representation metric
      congestionReduction: Math.round(congestionReduction * 10) / 10,
      spilloverReduction: Math.round(spilloverReduction * 10) / 10,
      newHotspotsPrevented: Math.round(pciiReduction / 8),
      citizenSatisfactionGain: Math.min(100, Math.round(pciiReduction * 1.5)),
    };
  }

  getReports(): Report[] {
    const totalViolations = bengaluruZoneDefs.reduce((s, z) => s + z.violations, 0);
    const avgCongestionImpact = Math.round(bengaluruZoneDefs.reduce((s, z) => s + z.congestionImpact, 0) / bengaluruZoneDefs.length);
    const critCount = bengaluruZoneDefs.filter(z => z.severity === 'critical').length;
    return [
      { id:1, type:"daily", title:"PARKWISE AI Daily Report", period:"Last 24 Hours", totalViolations, avgCongestionImpact, avgPCII:82, criticalZones:critCount, generatedAt:new Date().toISOString() },
      { id:2, type:"weekly", title:"PARKWISE AI Weekly Analysis", period:"Last 7 Days", totalViolations: totalViolations*7, avgCongestionImpact, avgPCII:76, criticalZones:critCount, generatedAt:new Date(Date.now() - 86400000).toISOString() },
      { id:3, type:"forecast", title:"PARKWISE AI Forecast Report", period:"Next 7 Days", totalViolations: totalViolations*6, avgCongestionImpact, avgPCII:79, criticalZones:critCount+2, generatedAt:new Date(Date.now() - 172800000).toISOString() },
    ];
  }

  getReportStats(): ReportStats {
    const totalViolations = bengaluruZoneDefs.reduce((s, z) => s + z.violations, 0);
    const avgCongestionImpact = Math.round(bengaluruZoneDefs.reduce((s, z) => s + z.congestionImpact, 0) / bengaluruZoneDefs.length);
    return {
      totalZones: bengaluruZoneDefs.length,
      totalViolations,
      avgPCII: Math.round(bengaluruZoneDefs.reduce((s, z) => s + z.pcii, 0) / bengaluruZoneDefs.length),
      avgCongestionImpact,
      criticalZones: bengaluruZoneDefs.filter(z => z.severity === 'critical').length,
      activeHotspots: bengaluruZoneDefs.filter(z => z.severity === 'critical' || z.severity === 'high').length,
    };
  }
}

export const mockData = new MockDataService();
