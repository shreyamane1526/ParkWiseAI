# 🏙️ ParkWise AI — Smart City Command Center

> **AI-powered traffic enforcement & parking intelligence dashboard for Bengaluru.**  
> Real-time hotspot detection · Spillover network analysis · Predictive risk forecasting · Optimized patrol routing

---

## 📸 Overview

ParkWise AI is a full-stack smart city command center that ingests real traffic and parking violation data from Bengaluru junctions, runs AI/ML analysis, and presents it through an interactive dashboard for traffic officers, operations managers, and commissioners.

### Key Features
- 🗺️ **GIS Map** — Interactive Leaflet map with hotspots, spillover networks, patrol routes, forecasts, metro/police stations
- 📊 **Hotspot Intelligence** — Junction-level violation clusters ranked by PCII (Parking Congestion Impact Index)
- 🔥 **Emerging Hotspots** — Time-series based rising threat detection
- 🌊 **Spillover Analysis** — Network graph showing how congestion propagates between junctions
- 🔮 **Risk Forecasts** — 24-hour and 7-day risk predictions per zone
- 🚔 **Patrol Routing** — AI-optimized patrol unit assignments with impact reduction scoring
- 📈 **Traffic Intelligence** — Historical daily features, volume trends, severity classification
- ⚡ **Enforcement Simulator** — Scenario-based impact projection (measured in % reduction)
- 🔔 **Alerts** — Real-time severity-tiered alert feed
- 📋 **Reports** — Automated daily/weekly/forecast/enforcement reports

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18 + TypeScript, Vite |
| **Map SDK** | Mappls (MapmyIndia) Web SDK v3 |
| **Backend** | Node.js + Express + TypeScript (`tsx`) |
| **Database** | PostgreSQL 15+ |
| **Auth** | JWT (JSON Web Tokens) + bcryptjs |
| **HTTP Client** | Axios |
| **Data Source** | CSV files seeded into PostgreSQL via seed script |

---

## 📁 Project Structure

```
Smart City Command Center/
├── frontend/                  # React + Vite frontend
│   └── src/
│       ├── app/
│       │   ├── components/    # Dashboard UI components (GisMap, Charts, etc.)
│       │   ├── pages/         # Page-level views
│       │   └── services/
│       │       └── api.ts     # All API call functions (axios)
│       └── main.tsx
│
├── backend/                   # Express + TypeScript backend
│   ├── src/
│   │   ├── config/
│   │   │   └── index.ts       # DB + JWT + port config (reads from .env)
│   │   ├── controllers/       # Route handlers
│   │   │   ├── overview.controller.ts
│   │   │   ├── hotspots.controller.ts
│   │   │   ├── zones.controller.ts
│   │   │   ├── spillover.controller.ts
│   │   │   ├── forecasts.controller.ts
│   │   │   ├── routes.controller.ts
│   │   │   ├── gis.controller.ts
│   │   │   └── ...
│   │   ├── models/
│   │   │   ├── pool.ts        # PostgreSQL connection pool
│   │   │   ├── schema.ts      # CREATE TABLE statements
│   │   │   ├── seed.ts        # CSV → PostgreSQL seed script
│   │   │   └── init.ts        # Schema initializer
│   │   ├── routes/
│   │   │   └── api.routes.ts  # All Express route definitions
│   │   └── services/
│   │       └── data/          # Raw CSV data files
│   └── .env                   # Environment variables (DB credentials, port)
│
├── CSVs/                      # Original source CSV files (ML model outputs)
│   ├── traffic_intelligence.csv
│   ├── junction_hotspots.csv
│   ├── daily_features.csv
│   ├── risk_predictions.csv
│   ├── spillover_network.csv
│   ├── influential_hotspots.csv
│   ├── patrol_routes.csv
│   ├── patrol_route_order.csv
│   ├── cluster_hotspots.csv
│   ├── emerging_hotspots.csv
│   ├── enforcement_simulator.csv
│   ├── emergency_response_impact.csv
│   └── future_risk_hotspots_full_data.csv
│
└── package.json               # Root dev runner (concurrently)
```

---

## ⚙️ Prerequisites

Make sure the following are installed on your machine:

| Tool | Version | Download |
|------|---------|----------|
| **Node.js** | v18+ | https://nodejs.org |
| **npm** | v9+ | Comes with Node.js |
| **PostgreSQL** | v15+ | https://www.postgresql.org/download |

---

## 🚀 Getting Started (First-Time Setup)

### Step 1 — Clone the Repository

```bash
git clone https://github.com/<your-username>/parkwise-ai.git
cd parkwise-ai
```

---

### Step 2 — Set Up PostgreSQL Database

1. **Open pgAdmin or psql** and create a new database:

```sql
CREATE DATABASE parkwise;
```

2. Make sure your PostgreSQL server is running on `localhost:5432`.

---

### Step 3 — Configure Backend Environment Variables

Navigate to the `backend/` folder and update `.env`:

```bash
cd backend
```

Edit `backend/.env`:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=parkwise
DB_USER=postgres
DB_PASSWORD=your_postgres_password_here

JWT_SECRET=parkwise-jwt-secret-key-change-in-production
PORT=3001
```

> ⚠️ **Change `DB_PASSWORD`** to match your PostgreSQL password. All other values can remain as-is for local development.

---

### Step 3b — Configure Frontend Environment Variables (Map API Key)

The GIS Map uses **Mappls (MapmyIndia)** SDK, which requires a free API key.

1. **Get a free API key** at: https://apis.mappls.com/console/
2. Copy the example file:

```bash
cp frontend/.env.example frontend/.env
```

3. Edit `frontend/.env` and paste your key:

```env
# MapmyIndia (Mappls) Configuration
VITE_MAPMYINDIA_API_KEY=your_mappls_api_key_here
```

> ℹ️ Without this key the map panel will not load, but all other dashboard panels (charts, tables, alerts, etc.) will still work normally.

---

### Step 4 — Install Dependencies

Install dependencies for **all layers** from the project root:

```bash
# From the root directory
npm install

# Install backend dependencies
cd backend && npm install && cd ..

# Install frontend dependencies
cd frontend && npm install && cd ..
```

---

### Step 5 — Seed the Database

The seed script reads all CSV files from `backend/src/services/data/` and populates PostgreSQL with real data:

```bash
cd backend
npm run db:seed
```

This will:
- Drop and recreate all tables (safe for first-time setup)
- Seed **zones** from `traffic_intelligence.csv` (~100+ Bengaluru junctions)
- Seed **risk forecasts** from `risk_predictions.csv`
- Seed **patrol routes** from `patrol_route_order.csv` + `patrol_routes.csv`
- Seed **spillover network** from `spillover_network.csv` + `influential_hotspots.csv`
- Seed **daily metrics & violations** from `daily_features.csv`
- Seed **GIS layers** (police stations, metro stations, junctions, roads)
- Create **default user accounts** (see below)

Expected output:
```
Dropping old tables...
Re-initializing database schema...
Seeding users...
Parsing risk predictions...
Parsing traffic intelligence and seeding zones...
Seeded 104 zones
Seeding forecasts...
Seeding patrol routes...
Seeding spillover network...
Seeded 20 spillover nodes and 45 edges
Database seeded successfully from CSV files!
```

---

### Step 5b — Set Up and Run the Python ML Microservice

The smart city command center relies on a Python FastAPI microservice to generate real-time LightGBM risk predictions, SHAP explanations, and time-series forecasts.

1. **Navigate to the `ml/` folder**:
   ```bash
   cd ml
   ```

2. **Create a virtual environment**:
   ```bash
   python -m venv .venv
   ```

3. **Activate the virtual environment**:
   * **Windows (PowerShell)**:
     ```powershell
     .\.venv\Scripts\Activate.ps1
     ```
   * **macOS/Linux**:
     ```bash
     source .venv/bin/activate
     ```

4. **Install Python dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

5. **Train the LightGBM Model**:
   Run the training script to analyze daily features and output versioned `.pkl` model binaries to `models/`:
   ```bash
   python train.py
   ```

6. **Start the FastAPI Dev Server**:
   ```bash
   uvicorn api.main:app --port 8000 --reload
   ```
   The ML API will start running on `http://localhost:8000`. You can inspect interactive Swagger API documentation at `http://localhost:8000/docs`.

---

### Step 6 — Run the Application

Once the FastAPI ML service is running on port `8000`, open a new terminal window at the **project root** and run the following command to start both the Express backend and React frontend concurrently:

```bash
npm run dev
```

This starts:
- **Backend API** → `http://localhost:3001` (communicating dynamically with the ML service on port `8000`)
- **Frontend Dev Server** → `http://localhost:5173`

Open your browser at: **http://localhost:5173**

---

## 🔑 Default Login Credentials

After seeding, the following accounts are available:

| Role | Email | Password |
|------|-------|----------|
| Traffic Officer | `officer@parkwise.gov` | `password123` |
| Operations Manager | `manager@parkwise.gov` | `password123` |
| Commissioner | `commissioner@parkwise.gov` | `password123` |
| Officer (Demo) | `officer@demo` | `demo123` |
| Manager (Demo) | `manager@demo` | `demo123` |
| Commissioner (Demo) | `commissioner@demo` | `demo123` |

---

## 🔌 API Endpoints

All endpoints are prefixed with `/api`. The frontend proxies `/api` → `http://localhost:3001/api`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/login` | Login and get JWT token |
| `POST` | `/api/auth/signup` | Register new user |
| `GET` | `/api/auth/profile` | Get current user profile |
| `GET` | `/api/overview` | Dashboard summary stats |
| `GET` | `/api/hotspots` | All hotspot zones |
| `GET` | `/api/hotspots/:id` | Single hotspot detail |
| `GET` | `/api/temporal` | Time-series violation data |
| `GET` | `/api/zones` | All zones |
| `GET` | `/api/emerging-hotspots` | Rising threat junctions |
| `GET` | `/api/spillover` | Spillover network graph |
| `GET` | `/api/forecasts` | Risk forecasts (24h + 7d) |
| `GET` | `/api/routes` | Patrol route assignments |
| `GET` | `/api/routes/optimize` | Optimized patrol sequence |
| `GET` | `/api/alerts` | Live alert feed |
| `GET` | `/api/explanations` | AI explanation logs |
| `POST` | `/api/simulator` | Enforcement scenario simulation |
| `GET` | `/api/reports` | Generated reports list |
| `GET` | `/api/map/data` | GIS map full data |
| `GET` | `/api/map/hotspots` | Map hotspot layer |
| `GET` | `/api/map/spillover` | Map spillover layer |
| `GET` | `/api/map/routes` | Map patrol routes layer |
| `GET` | `/api/map/forecasts` | Map forecast heatmap layer |
| `GET` | `/api/map/police-stations` | Map police stations |
| `GET` | `/api/map/metro-stations` | Map metro stations |
| `GET` | `/api/map/junctions` | Map all junctions |
| `GET` | `/api/map/clusters` | Map cluster hotspots overlay data |
| `GET` | `/api/map/future-risk` | Map future ML risk layer |
| `GET` | `/api/emergency` | All emergency delay risk index data |
| `GET` | `/api/emergency/stats` | Aggregated stats & top 5 delay risks |
| `GET` | `/api/future-risk` | Future risk hotspot predictions |
| `GET` | `/api/future-risk/stats` | Summary class metrics & distribution |
| `GET` | `/api/temporal/junctions` | List of all junctions for temporal analysis |
| `GET` | `/api/temporal/junctions/:name` | Daily history for a specific junction |
| `GET` | `/api/temporal/daily-snapshot` | Multi-junction snapshot for selected date |
| `GET` | `/api/parking/model-info` | AI model accuracy, features, and meta info |
| `POST` | `/api/parking/predict` | Predict congestion and delay for vehicle counts |
| `GET` | `/api/parking/enforcement-priorities` | Bengaluru junctions prioritized for patrol |
| `GET` | `/api/parking/analytics` | Analytics metadata for violations |

---

## 🗃️ Database Schema

The PostgreSQL database has the following tables:

| Table | Description |
|-------|-------------|
| `users` | Auth accounts (officers, managers, commissioners) |
| `zones` | Junction hotspots with PCII, severity, forecast risk |
| `violations` | Individual traffic violation events |
| `alerts` | System-generated alerts by severity |
| `forecasts` | 24h and 7-day risk predictions per zone |
| `patrol_routes` | Unit-wise patrol stop sequences |
| `spillover_nodes` | Network nodes (junctions, metro, commercial) |
| `spillover_edges` | Influence edges between spillover nodes |
| `reports` | Aggregated daily/weekly reports |
| `hotspot_log` | Historical hotspot detection log |
| `zone_metrics` | Daily violation + PCII metrics per zone |
| `police_stations` | GIS reference layer: police station locations |
| `metro_stations` | GIS reference layer: metro station locations |
| `junctions` | GIS reference layer: all junction points |
| `roads` | GIS reference layer: major road paths (as JSON) |
| `emergency_response` | Emergency response dispatch & delay risk factors |
| `future_risk_predictions` | Predicted risk class & PCII for junctions |
| `cluster_hotspots` | Spatial cluster coordinates & severity risk levels |
| `junction_hotspots` | Normalized ranks & severity for hotspots |

---

## 📊 Data Sources (CSV Files)

All CSV files are ML model outputs placed in `backend/src/services/data/`:

| File | Used For |
|------|----------|
| `traffic_intelligence.csv` | Zone seeding — PCII, violations, lat/lng, severity |
| `risk_predictions.csv` | Forecast risk probabilities per junction |
| `daily_features.csv` | Historical daily violation counts per junction |
| `spillover_network.csv` | Junction-to-junction spillover influence edges |
| `influential_hotspots.csv` | Top influential nodes with influence scores |
| `patrol_routes.csv` | Patrol unit → junction impact scores |
| `patrol_route_order.csv` | Ordered patrol stops per unit with coordinates |
| `cluster_hotspots.csv` | Cluster-based hotspot groupings |
| `emerging_hotspots.csv` | Junctions with rapidly rising violation trends |
| `enforcement_simulator.csv` | Scenario-based enforcement impact projections |
| `emergency_response_impact.csv` | Emergency deployment impact data |
| `future_risk_hotspots_full_data.csv` | Future risk prediction dataset |
| `junction_hotspots.csv` | Junction-level hotspot metadata |
| `junction_stats.csv` | Aggregated junction statistics |

---

## 🔧 Useful Scripts

| Location | Command | Description |
|----------|---------|-------------|
| Root | `npm run dev` | Run frontend + backend together |
| Root | `npm run frontend` | Run only the Vite frontend |
| Root | `npm run backend` | Run only the Express backend |
| Root | `npm run db:seed` | Seed the PostgreSQL database from CSVs |
| Root | `npm run db:reset` | Drop all tables, reinitialize schema, and reseed |
| `backend/` | `npm run dev` | Run backend with hot reload |
| `backend/` | `npm run db:init` | Create tables only (no seeding) |
| `backend/` | `npm run db:seed` | Seed data from CSVs |
| `backend/` | `npm run build` | Compile TypeScript to `dist/` |
| `backend/` | `npm start` | Run compiled production build |
| `frontend/` | `npx vite` | Run frontend dev server |
| `frontend/` | `npx vite build` | Build frontend for production |

---

## 🐛 Troubleshooting

### ❌ `ECONNREFUSED` — Cannot connect to database
- Make sure PostgreSQL is running: `pg_ctl status` or check Services (Windows)
- Verify `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` in `backend/.env`
- Make sure the `parkwise` database exists: `CREATE DATABASE parkwise;`

### ❌ `relation "zones" does not exist`
- You haven't seeded the database yet. Run: `cd backend && npm run db:seed`

### ❌ Frontend shows "Failed to load data"
- Make sure the backend is running on port `3001`
- Check that `vite.config.ts` has the proxy configured: `/api` → `http://localhost:3001`

### ❌ Login fails with valid credentials
- The seed script may not have run. Run: `cd backend && npm run db:seed`

### ❌ Map shows blank / "Failed to load MapmyIndia Map SDK"
- Check that `frontend/.env` exists and contains `VITE_MAPMYINDIA_API_KEY=your_key`
- Get a free API key at: https://apis.mappls.com/console/
- After editing the `.env`, **restart** the Vite dev server (Ctrl+C → `npm run dev`)
- Note: The key must start with `https://sdk.mappls.com/...` in the generated script tag — if you see a 401 in the browser console, the key is invalid

### ❌ Port already in use
- Backend default port is `3001`. Change `PORT=` in `backend/.env`
- Frontend default port is `5173`. Vite will auto-increment to `5174` if busy

---

## 🚢 Production Deployment

### Build for Production

```bash
# Build frontend static files
npm run build

# Compile backend TypeScript
cd backend && npm run build
```

### Run Production Server

```bash
# Set NODE_ENV and start backend
cd backend
NODE_ENV=production npm start
```

Serve the compiled `frontend/dist/` folder via nginx or any static host, pointing `/api` requests to your backend server.

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

## 👥 Contributors

Built with ❤️ for the Smart City Initiative.  
Data sourced from Bengaluru traffic enforcement records, processed through ML pipeline.
