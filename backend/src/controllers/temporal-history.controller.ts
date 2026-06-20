import { Request, Response } from 'express';
import pool from '../models/pool.js';
import { config } from '../config/index.js';

export class TemporalHistoryController {
  async getJunctions(req: Request, res: Response) {
    try {
      const rows = await pool.query(
        `SELECT DISTINCT junction_name FROM temporal_violations_history ORDER BY junction_name`
      );
      const list = rows.rows.map(r => r.junction_name);
      return res.json({ success: true, data: list });
    } catch (err) {
      console.error('getJunctions error:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  }

  async getJunctionHistory(req: Request, res: Response) {
    try {
      const { name } = req.params;
      const rows = await pool.query(
        `SELECT date::text, violations, pcii, risk_level 
         FROM temporal_violations_history 
         WHERE junction_name = $1 
         ORDER BY date ASC`,
        [name]
      );
      
      // Call the FastAPI forecast endpoint if enabled
      let forecast: any[] = [];
      if (!config.ml.useMockML) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 4000);
          const response = await fetch(`${config.ml.fastapiUrl}/predict/temporal`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              junction_name: name,
              history: rows.rows.map(r => ({
                date: r.date,
                violations: parseFloat(r.violations),
                pcii: parseFloat(r.pcii)
              }))
            }),
            signal: controller.signal
          });
          clearTimeout(timeoutId);
          if (response.ok) {
            const data: any = await response.json();
            if (data?.success) {
              forecast = data.forecast;
            }
          }
        } catch (mlErr: any) {
          console.warn('FastAPI temporal prediction error, using fallback:', mlErr.message);
        }
      }

      // Rule-based fallback if ML forecast is empty
      if (forecast.length === 0 && rows.rows.length > 0) {
        const lastRow = rows.rows[rows.rows.length - 1];
        const lastDate = new Date(lastRow.date);
        const lastPcii = parseFloat(lastRow.pcii);
        const lastViolations = parseFloat(lastRow.violations);

        // Simple seasonal + trend projection for 7 days
        for (let i = 1; i <= 7; i++) {
          const nextDate = new Date(lastDate);
          nextDate.setDate(nextDate.getDate() + i);
          
          const day = nextDate.getDay();
          const isWeekend = day === 0 || day === 6;
          const seasonality = isWeekend ? 1.25 : 0.95;

          const predictedViolations = Math.round(lastViolations * seasonality * (1 + (i * 0.005)));
          const predictedPcii = Math.min(100, Math.round(lastPcii * seasonality * (1 + (i * 0.003))));

          forecast.push({
            date: nextDate.toISOString().split('T')[0],
            violations: predictedViolations,
            pcii: predictedPcii,
            risk_level: predictedPcii >= 75 ? 'Critical' : predictedPcii >= 50 ? 'High' : predictedPcii >= 30 ? 'Medium' : 'Low'
          });
        }
      }

      return res.json({
        success: true,
        data: {
          history: rows.rows,
          forecast
        }
      });
    } catch (err) {
      console.error('getJunctionHistory error:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  }

  async getDailySnapshot(req: Request, res: Response) {
    try {
      const { date } = req.query;
      if (!date) {
        return res.status(400).json({ success: false, error: 'Date parameter is required' });
      }
      
      const rows = await pool.query(
        `SELECT date::text, junction_name, latitude as lat, longitude as lng, violations, pcii, risk_level
         FROM temporal_violations_history
         WHERE date = $1`,
        [date]
      );
      
      return res.json({ success: true, data: rows.rows });
    } catch (err) {
      console.error('getDailySnapshot error:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  }
}
