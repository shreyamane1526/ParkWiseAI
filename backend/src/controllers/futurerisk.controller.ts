import { Request, Response } from 'express';
import pool from '../models/pool.js';

export class FutureRiskController {
  async getAll(req: Request, res: Response) {
    try {
      const rows = await pool.query(
        `SELECT id, junction_name, latitude, longitude, pcii, predicted_risk_class, predicted_label
         FROM future_risk_predictions
         ORDER BY predicted_risk_class DESC, pcii DESC`
      );
      return res.json({ success: true, data: rows.rows });
    } catch (err) {
      console.error('FutureRisk controller error:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  }

  async getStats(req: Request, res: Response) {
    try {
      const stats = await pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE predicted_risk_class = 3) as critical_count,
          COUNT(*) FILTER (WHERE predicted_risk_class = 2) as high_count,
          COUNT(*) FILTER (WHERE predicted_risk_class = 1) as medium_count,
          COUNT(*) FILTER (WHERE predicted_risk_class = 0) as low_count,
          ROUND(AVG(pcii)::numeric, 2) as avg_pcii,
          COUNT(*) as total_junctions
        FROM future_risk_predictions
      `);
      const top10 = await pool.query(
        `SELECT junction_name, latitude, longitude, pcii, predicted_risk_class, predicted_label
         FROM future_risk_predictions
         WHERE predicted_risk_class >= 2
         ORDER BY predicted_risk_class DESC, pcii DESC LIMIT 10`
      );
      const distribution = await pool.query(
        `SELECT predicted_label, COUNT(*) as count
         FROM future_risk_predictions GROUP BY predicted_label
         ORDER BY COUNT(*) DESC`
      );
      return res.json({
        success: true,
        data: { ...stats.rows[0], top10: top10.rows, distribution: distribution.rows }
      });
    } catch (err) {
      console.error('FutureRisk stats error:', err);
      return res.status(500).json({ success: false, error: 'Server error' });
    }
  }
}
