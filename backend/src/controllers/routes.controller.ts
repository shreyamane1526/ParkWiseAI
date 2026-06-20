import { Response } from 'express';
import { success, error } from '../utils/response.js';
import pool from '../models/pool.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class RoutesController {
  async getAll(req: AuthRequest, res: Response) {
    try {
      // 1. Get patrol routes
      const routesRes = await pool.query(
        `SELECT pr.id, pr.zone_id as "zoneId", COALESCE(z.name, 'Virtual Depot') as "zoneName", pr.unit_id as "unitId",
                pr.sequence, pr.coverage_area as "coverageArea", pr.impact_reduction as "impactReduction",
                pr.lat, pr.lng, COALESCE(z.pcii, 0) as pcii, COALESCE(z.severity, 'low') as severity
         FROM patrol_routes pr
         LEFT JOIN zones z ON z.id = pr.zone_id
         ORDER BY pr.unit_id, pr.sequence`
      );

      // 2. Derive patrol units dynamically
      const unitsMap = new Map<string, any>();
      const officers = ["Insp. Rajan Kumar", "SI Priya Nair", "Insp. Mohan Das", "SI Kavitha Rao", "SI Harish Gowda"];
      const vehicles = ["KA-01-AB-7823", "KA-05-CD-3421", "KA-09-EF-5671", "KA-01-GH-2210", "KA-03-JK-9081"];

      routesRes.rows.forEach((r: any) => {
        if (!unitsMap.has(r.unitId)) {
          const idx = unitsMap.size;
          unitsMap.set(r.unitId, {
            id: r.unitId,
            officer: officers[idx % officers.length],
            vehicle: vehicles[idx % vehicles.length],
            zone: r.zoneName,
            status: idx === 1 ? 'en-route' : idx === 2 ? 'standby' : 'active',
            coverage: 80 + (idx * 3) % 15
          });
        }
      });
      const units = Array.from(unitsMap.values());

      // 3. Get zones slice
      const zonesRes = await pool.query(
        `SELECT id, name, sector, lat, lng, pcii, severity, violation_count as violations, congestion_impact as "congestionImpact", peak_hour as "peakHour"
         FROM zones
         ORDER BY pcii DESC
         LIMIT 6`
      );

      return success(res, {
        routes: routesRes.rows,
        units,
        zones: zonesRes.rows
      });
    } catch (err) {
      console.error('Routes error:', err);
      return error(res, 'Server error');
    }
  }

  async getOptimized(req: AuthRequest, res: Response) {
    try {
      const rows = await pool.query(
        `SELECT id as "zoneId", name as "zoneName", name as "short", pcii, severity,
                forecast_risk as "forecastRisk", congestion_impact as "congestionImpact", peak_hour as "peakHour",
                ROUND(pcii)::integer as "priorityScore", 2 as "recommendedUnits", peak_hour as "peakWindow",
                'Enforcement recommended' as "action"
         FROM zones
         ORDER BY pcii DESC
         LIMIT 10`
      );
      return success(res, rows.rows);
    } catch (err) {
      console.error('getOptimized error:', err);
      return error(res, 'Server error');
    }
  }
}
