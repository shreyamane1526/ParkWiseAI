import { Request, Response } from 'express';
import pool from '../models/pool.js';

export class GisController {
  async getMapData(req: Request, res: Response) {
    try {
      const layers = req.query.layers?.toString().split(',') || [];
      const includeAll = layers.length === 0 || layers.includes('all');
      const result: any = {};

      if (includeAll || layers.includes('hotspots')) {
        const rows = await pool.query("SELECT id, name, sector, lat, lng, pcii, severity, violation_count, congestion_impact, peak_hour, forecast_risk, growth_percent, trend_direction FROM zones WHERE severity IN ('critical','high','medium') ORDER BY pcii DESC");
        result.hotspots = rows.rows.map(r => ({
          id: r.id, zoneId: r.id, zoneName: r.name, lat: r.lat, lng: r.lng,
          pcii: r.pcii, severity: r.severity, violations: r.violation_count,
          congestionImpact: r.congestion_impact, peakHour: r.peak_hour, riskLevel: r.severity === 'critical' ? 'Level 5' : r.severity === 'high' ? 'Level 4' : 'Level 3',
          detectedAt: new Date().toISOString(), trendDirection: r.trend_direction, growthPercent: r.growth_percent
        }));
      }
      if (includeAll || layers.includes('spillover')) {
        const nodes = await pool.query('SELECT id, name, type, lat, lng, severity, pcii FROM spillover_nodes');
        const edges = await pool.query('SELECT source_id, target_id, influence_strength FROM spillover_edges');
        result.spillover = {
          nodes: nodes.rows.map(n => ({
            id: n.id.toString(), label: n.name, type: n.type,
            lat: n.lat, lng: n.lng, severity: n.severity, influence: n.pcii
          })),
          edges: edges.rows.map(e => ({ source: e.source_id.toString(), target: e.target_id.toString(), strength: e.influence_strength }))
        };
      }
      if (includeAll || layers.includes('routes')) {
        const rows = await pool.query('SELECT pr.*, z.name as zone_name, z.pcii, z.severity FROM patrol_routes pr JOIN zones z ON z.id = pr.zone_id ORDER BY pr.unit_id, pr.sequence');
        result.routes = rows.rows.map(r => ({
          id: r.id, zoneId: r.zone_id, zoneName: r.zone_name, unitId: r.unit_id,
          sequence: r.sequence, coverageArea: r.coverage_area, impactReduction: r.impact_reduction,
          lat: r.lat, lng: r.lng, pcii: r.pcii, severity: r.severity
        }));
      }
      if (includeAll || layers.includes('forecasts')) {
        const rows = await pool.query('SELECT f.*, z.name as zone_name, z.lat, z.lng, z.congestion_impact, z.peak_hour FROM forecasts f JOIN zones z ON z.id = f.zone_id ORDER BY f.risk_probability DESC');
        result.forecasts = rows.rows.map(r => ({
          zoneId: r.zone_id, zoneName: r.zone_name, lat: r.lat, lng: r.lng,
          riskProbability: r.risk_probability, forecastRisk: r.risk_probability, forecastWindow: r.forecast_window,
          expectedCongestion: r.expected_congestion, severity: r.severity, pcii: 0,
          congestionImpact: r.congestion_impact, peakHour: r.peak_hour
        }));
      }
      if (includeAll || layers.includes('police-stations')) {
        const rows = await pool.query('SELECT * FROM police_stations');
        result.policeStations = rows.rows.map(r => ({
          id: r.id, name: r.name, sector: r.sector, lat: r.lat, lng: r.lng,
          jurisdiction: r.jurisdiction, officers: r.officers, contact: r.contact
        }));
      }
      if (includeAll || layers.includes('metro-stations')) {
        const rows = await pool.query('SELECT * FROM metro_stations');
        result.metroStations = rows.rows.map(r => ({
          id: r.id, name: r.name, line: r.line, lat: r.lat, lng: r.lng,
          zone: r.zone, dailyRidership: r.daily_ridership
        }));
      }
      if (includeAll || layers.includes('junctions')) {
        const rows = await pool.query('SELECT * FROM junctions');
        result.junctions = rows.rows.map(r => ({
          id: r.id, name: r.name, type: r.type, lat: r.lat, lng: r.lng,
          congestionLevel: r.congestion_level, sector: r.sector
        }));
      }
      if (includeAll || layers.includes('roads')) {
        const rows = await pool.query('SELECT * FROM roads');
        result.roads = rows.rows.map(r => ({
          id: r.id, name: r.name, type: r.type, path: r.path_json,
          lengthKm: r.length_km, congestion: r.congestion
        }));
      }
      if (includeAll || layers.includes('clusters')) {
        const rows = await pool.query('SELECT id, cluster_id, latitude, longitude, cluster_size, nearest_junction, cluster_risk, cluster_severity FROM cluster_hotspots ORDER BY cluster_risk DESC');
        result.clusters = rows.rows.map(r => ({
          id: r.id, clusterId: r.cluster_id, lat: r.latitude, lng: r.longitude,
          size: r.cluster_size, nearestJunction: r.nearest_junction,
          risk: r.cluster_risk, severity: r.cluster_severity.toLowerCase()
        }));
      }
      if (includeAll || layers.includes('futureRisk')) {
        const rows = await pool.query('SELECT junction_name, latitude, longitude, pcii, predicted_risk_class, predicted_label FROM future_risk_predictions ORDER BY predicted_risk_class DESC, pcii DESC');
        result.futureRisk = rows.rows.map(r => ({
          name: r.junction_name, lat: r.latitude, lng: r.longitude,
          pcii: r.pcii, riskClass: r.predicted_risk_class, label: r.predicted_label
        }));
      }
      res.json(result);
    } catch (err) {
      console.error('getMapData error:', err);
      res.status(500).json({ error: 'Failed to fetch GIS data' });
    }
  }

  async getHotspots(req: Request, res: Response) {
    try {
      const rows = await pool.query("SELECT id, name, sector, lat, lng, pcii, severity, violation_count, congestion_impact, peak_hour, forecast_risk, growth_percent, trend_direction FROM zones WHERE severity IN ('critical','high','medium') ORDER BY pcii DESC");
      res.json(rows.rows.map(r => ({
        id: r.id, zoneId: r.id, zoneName: r.name, lat: r.lat, lng: r.lng,
        pcii: r.pcii, severity: r.severity, violations: r.violation_count,
        congestionImpact: r.congestion_impact, peakHour: r.peak_hour, riskLevel: r.severity === 'critical' ? 'Level 5' : r.severity === 'high' ? 'Level 4' : 'Level 3',
        detectedAt: new Date().toISOString(), trendDirection: r.trend_direction, growthPercent: r.growth_percent
      })));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch hotspots' });
    }
  }

  async getSpillover(req: Request, res: Response) {
    try {
      const nodes = await pool.query('SELECT id, name, type, lat, lng, severity, pcii FROM spillover_nodes');
      const edges = await pool.query('SELECT source_id, target_id, influence_strength FROM spillover_edges');
      res.json({
        nodes: nodes.rows.map(n => ({ id: n.id.toString(), label: n.name, type: n.type, lat: n.lat, lng: n.lng, severity: n.severity, influence: n.pcii })),
        edges: edges.rows.map(e => ({ source: e.source_id.toString(), target: e.target_id.toString(), strength: e.influence_strength }))
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch spillover' });
    }
  }

  async getRoutes(req: Request, res: Response) {
    try {
      const rows = await pool.query('SELECT pr.*, z.name as zone_name, z.pcii, z.severity FROM patrol_routes pr JOIN zones z ON z.id = pr.zone_id ORDER BY pr.unit_id, pr.sequence');
      res.json(rows.rows.map(r => ({
        id: r.id, zoneId: r.zone_id, zoneName: r.zone_name, unitId: r.unit_id,
        sequence: r.sequence, coverageArea: r.coverage_area, impactReduction: r.impact_reduction,
        lat: r.lat, lng: r.lng, pcii: r.pcii, severity: r.severity
      })));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch routes' });
    }
  }

  async getForecasts(req: Request, res: Response) {
    try {
      const rows = await pool.query('SELECT f.*, z.name as zone_name, z.lat, z.lng, z.congestion_impact, z.peak_hour FROM forecasts f JOIN zones z ON z.id = f.zone_id ORDER BY f.risk_probability DESC');
      res.json(rows.rows.map(r => ({
        zoneId: r.zone_id, zoneName: r.zone_name, lat: r.lat, lng: r.lng,
        riskProbability: r.risk_probability, forecastRisk: r.risk_probability, forecastWindow: r.forecast_window,
        expectedCongestion: r.expected_congestion, severity: r.severity, pcii: 0,
        congestionImpact: r.congestion_impact, peakHour: r.peak_hour
      })));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch forecasts' });
    }
  }

  async getPoliceStations(req: Request, res: Response) {
    try {
      const rows = await pool.query('SELECT * FROM police_stations');
      res.json(rows.rows.map(r => ({ id: r.id, name: r.name, sector: r.sector, lat: r.lat, lng: r.lng, jurisdiction: r.jurisdiction, officers: r.officers, contact: r.contact })));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch police stations' });
    }
  }

  async getMetroStations(req: Request, res: Response) {
    try {
      const rows = await pool.query('SELECT * FROM metro_stations');
      res.json(rows.rows.map(r => ({ id: r.id, name: r.name, line: r.line, lat: r.lat, lng: r.lng, zone: r.zone, dailyRidership: r.daily_ridership })));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch metro stations' });
    }
  }

  async getJunctions(req: Request, res: Response) {
    try {
      const rows = await pool.query('SELECT * FROM junctions');
      res.json(rows.rows.map(r => ({ id: r.id, name: r.name, type: r.type, lat: r.lat, lng: r.lng, congestionLevel: r.congestion_level, sector: r.sector })));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch junctions' });
    }
  }

  async getClusters(req: Request, res: Response) {
    try {
      const rows = await pool.query('SELECT id, cluster_id, latitude, longitude, cluster_size, nearest_junction, cluster_risk, cluster_severity FROM cluster_hotspots ORDER BY cluster_risk DESC');
      res.json(rows.rows.map(r => ({
        id: r.id, clusterId: r.cluster_id, lat: r.latitude, lng: r.longitude,
        size: r.cluster_size, nearestJunction: r.nearest_junction,
        risk: r.cluster_risk, severity: r.cluster_severity.toLowerCase()
      })));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch clusters' });
    }
  }

  async getFutureRiskLayer(req: Request, res: Response) {
    try {
      const rows = await pool.query('SELECT junction_name, latitude, longitude, pcii, predicted_risk_class, predicted_label FROM future_risk_predictions ORDER BY predicted_risk_class DESC, pcii DESC');
      res.json(rows.rows.map(r => ({
        name: r.junction_name, lat: r.latitude, lng: r.longitude,
        pcii: r.pcii, riskClass: r.predicted_risk_class, label: r.predicted_label
      })));
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch future risk' });
    }
  }
}
