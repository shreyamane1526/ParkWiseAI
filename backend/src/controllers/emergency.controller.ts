import { Request, Response } from 'express';
import pool from '../models/pool.js';

export class EmergencyController {
  async getAll(req: Request, res: Response) {
    try {
      const rows = await pool.query(
        `SELECT id, junction_name, pcii, influenced_junctions, delay_risk_score, emergency_impact_level
         FROM emergency_response
         ORDER BY delay_risk_score DESC`
      );
      return res.json({ success: true, data: rows.rows });
    } catch (err) {
      console.error('Emergency controller error:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  }

  async getStats(req: Request, res: Response) {
    try {
      const stats = await pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE emergency_impact_level = 'Critical') as critical_count,
          COUNT(*) FILTER (WHERE emergency_impact_level = 'High') as high_count,
          COUNT(*) FILTER (WHERE emergency_impact_level = 'Medium') as medium_count,
          COUNT(*) FILTER (WHERE emergency_impact_level = 'Low') as low_count,
          ROUND(AVG(delay_risk_score)::numeric, 2) as avg_delay_score,
          ROUND(MAX(delay_risk_score)::numeric, 2) as max_delay_score,
          SUM(influenced_junctions) as total_influenced
        FROM emergency_response
      `);
      const top5 = await pool.query(
        `SELECT junction_name, delay_risk_score, emergency_impact_level, pcii, influenced_junctions
         FROM emergency_response ORDER BY delay_risk_score DESC LIMIT 5`
      );
      return res.json({
        success: true,
        data: { ...stats.rows[0], top5: top5.rows }
      });
    } catch (err) {
      console.error('Emergency stats error:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  }
}
