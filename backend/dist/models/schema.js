import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from './pool.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaSQL = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'officer' CHECK (role IN ('officer', 'manager', 'commissioner', 'citizen')),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS zones (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  sector VARCHAR(100) NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  pcii DOUBLE PRECISION DEFAULT 0,
  severity VARCHAR(20) DEFAULT 'low' CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  violation_count INTEGER DEFAULT 0,
  daily_loss DOUBLE PRECISION DEFAULT 0,
  peak_hour VARCHAR(15) DEFAULT 'N/A',
  forecast_risk DOUBLE PRECISION DEFAULT 0,
  trend_direction VARCHAR(10) DEFAULT 'stable' CHECK (trend_direction IN ('up', 'down', 'stable')),
  growth_percent DOUBLE PRECISION DEFAULT 0
);

CREATE TABLE IF NOT EXISTS violations (
  id SERIAL PRIMARY KEY,
  zone_id INTEGER REFERENCES zones(id),
  timestamp TIMESTAMP DEFAULT NOW(),
  type VARCHAR(100) NOT NULL,
  vehicle_type VARCHAR(50) NOT NULL,
  location VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS alerts (
  id SERIAL PRIMARY KEY,
  zone_id INTEGER REFERENCES zones(id),
  message TEXT NOT NULL,
  severity VARCHAR(20) DEFAULT 'medium' CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  category VARCHAR(50) DEFAULT 'general',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS forecasts (
  id SERIAL PRIMARY KEY,
  zone_id INTEGER REFERENCES zones(id),
  risk_probability DOUBLE PRECISION DEFAULT 0,
  forecast_window VARCHAR(50) NOT NULL,
  expected_congestion VARCHAR(100) DEFAULT 'Normal',
  severity VARCHAR(20) DEFAULT 'low',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS patrol_routes (
  id SERIAL PRIMARY KEY,
  zone_id INTEGER REFERENCES zones(id),
  unit_id VARCHAR(50) NOT NULL,
  sequence INTEGER DEFAULT 0,
  coverage_area VARCHAR(255) DEFAULT '',
  impact_reduction DOUBLE PRECISION DEFAULT 0,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL
);

CREATE TABLE IF NOT EXISTS spillover_nodes (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('metro', 'junction', 'commercial', 'bus_terminal')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  severity VARCHAR(20) DEFAULT 'low',
  pcii DOUBLE PRECISION DEFAULT 0
);

CREATE TABLE IF NOT EXISTS spillover_edges (
  id SERIAL PRIMARY KEY,
  source_id INTEGER REFERENCES spillover_nodes(id),
  target_id INTEGER REFERENCES spillover_nodes(id),
  influence_strength DOUBLE PRECISION DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reports (
  id SERIAL PRIMARY KEY,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  period VARCHAR(50) NOT NULL,
  total_violations INTEGER DEFAULT 0,
  total_loss DOUBLE PRECISION DEFAULT 0,
  avg_pcii DOUBLE PRECISION DEFAULT 0,
  critical_zones INTEGER DEFAULT 0,
  generated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hotspot_log (
  id SERIAL PRIMARY KEY,
  zone_id INTEGER REFERENCES zones(id),
  severity VARCHAR(20) NOT NULL,
  risk_level VARCHAR(50) DEFAULT '',
  detected_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS zone_metrics (
  id SERIAL PRIMARY KEY,
  zone_id INTEGER REFERENCES zones(id),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  violation_count INTEGER DEFAULT 0,
  pcii DOUBLE PRECISION DEFAULT 0,
  daily_loss DOUBLE PRECISION DEFAULT 0,
  enforcement_actions INTEGER DEFAULT 0
);

-- GIS layers for Leaflet/PostGIS readiness
CREATE TABLE IF NOT EXISTS police_stations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  sector VARCHAR(100) NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  jurisdiction VARCHAR(255) DEFAULT '',
  officers INTEGER DEFAULT 0,
  contact VARCHAR(50) DEFAULT ''
);

CREATE TABLE IF NOT EXISTS metro_stations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  line VARCHAR(100) NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  zone VARCHAR(50) DEFAULT '',
  daily_ridership INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS junctions (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('junction', 'terminal', 'corridor')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  congestion_level VARCHAR(20) DEFAULT 'medium' CHECK (congestion_level IN ('critical', 'high', 'medium', 'low')),
  sector VARCHAR(100) DEFAULT ''
);

CREATE TABLE IF NOT EXISTS roads (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('arterial', 'ring_road', 'major', 'connector', 'corridor')),
  path_json JSONB NOT NULL DEFAULT '[]',
  length_km DOUBLE PRECISION DEFAULT 0,
  congestion VARCHAR(20) DEFAULT 'medium'
);
`;
export async function initDatabase() {
    const client = await pool.connect();
    try {
        await client.query(schemaSQL);
        console.log('Database schema initialized');
    }
    catch (err) {
        console.error('Error initializing database:', err);
        throw err;
    }
    finally {
        client.release();
    }
}
//# sourceMappingURL=schema.js.map