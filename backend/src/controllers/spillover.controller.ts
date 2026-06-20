import { Response } from 'express';
import { success, error } from '../utils/response.js';
import pool from '../models/pool.js';
import { AuthRequest } from '../middleware/auth.middleware.js';

export class SpilloverController {
  async getNetwork(req: AuthRequest, res: Response) {
    try {
      const nodes = await pool.query('SELECT id, name, type, lat, lng, severity, pcii FROM spillover_nodes');
      const edges = await pool.query('SELECT source_id, target_id, influence_strength FROM spillover_edges');
      
      const nodesList = nodes.rows.map((n, idx) => {
        const angle = (idx / nodes.rows.length) * 2 * Math.PI;
        const x = Math.round(500 + Math.cos(angle) * 350);
        const y = Math.round(330 + Math.sin(angle) * 230);
        
        return {
          id: n.name,
          label: n.name.split(' - ')[1] || n.name.split(' - ')[0] || n.name,
          type: n.type,
          lat: n.lat,
          lng: n.lng,
          influence: Math.round(n.pcii),
          severity: n.severity,
          x,
          y
        };
      });

      const edgesList = edges.rows.map(e => {
        const srcNode = nodes.rows.find(n => n.id === e.source_id);
        const tgtNode = nodes.rows.find(n => n.id === e.target_id);
        return {
          source: srcNode ? srcNode.name : e.source_id.toString(),
          target: tgtNode ? tgtNode.name : e.target_id.toString(),
          strength: e.influence_strength
        };
      });

      return success(res, {
        nodes: nodesList,
        edges: edgesList
      });
    } catch (err) {
      console.error('Spillover error:', err);
      return error(res, 'Server error');
    }
  }
}
