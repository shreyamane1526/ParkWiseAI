import { Request, Response } from 'express';
import { success, error } from '../utils/response.js';
import pool from '../models/pool.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class ForecastsController {
  async getAll(req: AuthRequest, res: Response) {
    try {
      // 1. Get zone-level forecasts from DB
      const zoneRows = await pool.query(`
        SELECT f.zone_id as "zoneId", z.name as "zoneName", z.name as "short", z.lat, z.lng,
               f.risk_probability as "riskProbability", f.risk_probability as "forecastRisk",
               f.forecast_window as "forecastWindow", f.expected_congestion as "expectedCongestion",
               f.severity, z.pcii, z.congestion_impact as "congestionImpact", z.peak_hour as "peakHour"
        FROM forecasts f
        JOIN zones z ON z.id = f.zone_id
        ORDER BY f.risk_probability DESC
      `);

      // 2. Aggregate forecast day summary
      const today = new Date();
      const criticalZones = zoneRows.rows.filter(r => r.severity === 'critical').map(r => r.zoneName.split(' - ')[1] || r.zoneName.split(' - ')[0]);
      
      // Query peak risk timeslot per day from timeslot_forecasts
      const peakSlotsRes = await pool.query(`
        SELECT DISTINCT ON (forecast_date) forecast_date::text as date, time_slot as "timeSlot", predicted_label as label, pcii
        FROM timeslot_forecasts
        ORDER BY forecast_date, pcii DESC
      `);

      const daily = Array.from({ length: 7 }, (_, i) => {
        const date = new Date(today);
        date.setDate(date.getDate() + i);
        const dayName = i === 0 ? "Today" : i === 1 ? "Tomorrow" : date.toLocaleDateString('en-US', { weekday: 'short' });
        const dayZones = criticalZones.slice(i % 3, (i % 3) + 2);
        
        const dStr = date.toISOString().split('T')[0];
        const peakSlot = peakSlotsRes.rows.find((r: any) => r.date === dStr);
        const peakText = peakSlot ? `Peak: ${peakSlot.timeSlot} (${peakSlot.label})` : `Peak: 6-9 PM (High)`;

        return {
          day: dayName,
          date: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
          risk: Math.round(zoneRows.rows[i % zoneRows.rows.length]?.forecastRisk || 50),
          zones: dayZones.length > 0 ? dayZones : ["Silk Board", "Hebbal"],
          weather: peakText
        };
      });

      // 3. Get hourly prediction breakdown
      const hourlyData = Array.from({ length: 24 }, (_, h) => {
        let vFactor = 0.3;
        if (h >= 8 && h <= 11) vFactor = 1.8;
        else if (h >= 17 && h <= 20) vFactor = 2.1;
        else if (h >= 12 && h <= 16) vFactor = 1.1;
        return {
          hour: `${String(h).padStart(2, "0")}:00`,
          violations: Math.round(50 * vFactor)
        };
      });

      return success(res, {
        daily,
        zoneForecasts: zoneRows.rows,
        hourlyData
      });
    } catch (err) {
      console.error('Forecasts error:', err);
      return error(res, 'Server error');
    }
  }

  async getTimeslots(req: Request, res: Response) {
    try {
      const { junction } = req.query;
      let q = `
        SELECT 
          forecast_date::text as date, 
          junction_name as "junctionName", 
          time_slot as "timeSlot", 
          latitude as lat, 
          longitude as lng, 
          pcii, 
          predicted_risk_class as "riskClass", 
          predicted_label as "label" 
        FROM timeslot_forecasts
      `;
      const params: any[] = [];
      if (junction) {
        q += ` WHERE junction_name = $1`;
        params.push(junction);
      }
      q += ` ORDER BY forecast_date ASC, 
             CASE time_slot 
               WHEN '12-3 AM' THEN 1 
               WHEN '3-6 AM' THEN 2 
               WHEN '6-9 AM' THEN 3 
               WHEN '9-12 AM' THEN 4 
               WHEN '12-3 PM' THEN 5 
               WHEN '3-6 PM' THEN 6 
               WHEN '6-9 PM' THEN 7 
               WHEN '9-12 PM' THEN 8 
               ELSE 9 
             END`;
      const rows = await pool.query(q, params);
      return res.json({ success: true, data: rows.rows });
    } catch (err) {
      console.error('getTimeslots error:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  }
}
