import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { OverviewController } from '../controllers/overview.controller.js';
import { HotspotsController } from '../controllers/hotspots.controller.js';
import { TemporalController } from '../controllers/temporal.controller.js';
import { ZonesController } from '../controllers/zones.controller.js';
import { EmergingController } from '../controllers/emerging.controller.js';
import { SpilloverController } from '../controllers/spillover.controller.js';
import { ForecastsController } from '../controllers/forecasts.controller.js';
import { PrioritiesController } from '../controllers/priorities.controller.js';
import { RoutesController } from '../controllers/routes.controller.js';
import { AlertsController } from '../controllers/alerts.controller.js';
import { ExplanationsController } from '../controllers/explanations.controller.js';
import { SimulatorController } from '../controllers/simulator.controller.js';
import { ReportsController } from '../controllers/reports.controller.js';
import { resetDemoData } from '../controllers/demo.controller.js';
import { GisController } from '../controllers/gis.controller.js';

const router = Router();

const overview = new OverviewController();
const hotspots = new HotspotsController();
const temporal = new TemporalController();
const zones = new ZonesController();
const emerging = new EmergingController();
const spillover = new SpilloverController();
const forecasts = new ForecastsController();
const priorities = new PrioritiesController();
const routes = new RoutesController();
const alerts = new AlertsController();
const explanations = new ExplanationsController();
const simulator = new SimulatorController();
const reports = new ReportsController();
const gis = new GisController();

// All data routes require authentication
router.use(authenticate);

router.get('/overview', (req, res) => overview.getStats(req, res));
router.get('/hotspots', (req, res) => hotspots.getAll(req, res));
router.get('/hotspots/:id', (req, res) => hotspots.getById(req, res));
router.get('/temporal', (req, res) => temporal.getData(req, res));
router.get('/zones', (req, res) => zones.getAll(req, res));
router.get('/zones/:id', (req, res) => zones.getById(req, res));
router.get('/emerging-hotspots', (req, res) => emerging.getAll(req, res));
router.get('/spillover', (req, res) => spillover.getNetwork(req, res));
router.get('/forecasts', (req, res) => forecasts.getAll(req, res));
router.get('/priorities', (req, res) => priorities.getAll(req, res));
router.get('/routes', (req, res) => routes.getAll(req, res));
router.get('/routes/optimize', (req, res) => routes.getOptimized(req, res));
router.get('/alerts', (req, res) => alerts.getAll(req, res));
router.get('/explanations', (req, res) => explanations.getExplanation(req, res));
router.post('/simulator', (req, res) => simulator.simulate(req, res));
router.get('/reports', (req, res) => reports.getAll(req, res));
router.get('/reports/stats', (req, res) => reports.getStats(req, res));
router.post('/demo/reset', (req, res, next) => resetDemoData(req, res, next));

// GIS / Map endpoints
router.get('/map/data', (req, res) => gis.getMapData(req, res));
router.get('/map/hotspots', (req, res) => gis.getHotspots(req, res));
router.get('/map/spillover', (req, res) => gis.getSpillover(req, res));
router.get('/map/routes', (req, res) => gis.getRoutes(req, res));
router.get('/map/forecasts', (req, res) => gis.getForecasts(req, res));
router.get('/map/police-stations', (req, res) => gis.getPoliceStations(req, res));
router.get('/map/metro-stations', (req, res) => gis.getMetroStations(req, res));
router.get('/map/junctions', (req, res) => gis.getJunctions(req, res));

export default router;
