// ─── User & Role Types ──────────────────────────────────────────
export type UserRole = 'officer' | 'manager' | 'commissioner' | 'citizen';
export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type TrendDirection = 'up' | 'down' | 'stable';

export interface User {
  id: number;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  created_at: string;
}

export interface PublicUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface AuthPayload {
  id: number;
  email: string;
  role: UserRole;
  name: string;
}

// ─── Zone Types ─────────────────────────────────────────────────
export interface Zone {
  id: number;
  name: string;
  short: string;
  sector: string;
  lat: number;
  lng: number;
  pcii: number;
  severity: Severity;
  violations: number;
  congestionImpact: number;
  peakHour: string;
  forecastRisk: number;
  growth: number;
  trend: number[];
  zone: string;
  action: string;
}

export interface ZoneMetric {
  id: number;
  zoneId: number;
  zoneName: string;
  date: string;
  violationCount: number;
  pcii: number;
  congestionImpact: number;
  enforcementActions: number;
}

// ─── Hotspot Types ──────────────────────────────────────────────
export interface Hotspot {
  id: number;
  zoneId: number;
  zoneName: string;
  lat: number;
  lng: number;
  pcii: number;
  severity: Severity;
  violations: number;
  congestionImpact: number;
  peakHour: string;
  riskLevel: string;
  detectedAt: string;
  trendDirection: TrendDirection;
  growthPercent: number;
}

export interface EmergingHotspot {
  id: number;
  name: string;
  pcii: number;
  growthPercent: number;
  trendDirection: TrendDirection;
  severity: Severity;
  riskFactor: number;
  estimatedTimeToCritical: string;
  contributingFactors: string[];
  short: string;
  zone: string;
  trend: number[];
  forecastRisk: number;
}

// ─── Alert Types ────────────────────────────────────────────────
export interface Alert {
  id: number;
  severity: Severity;
  zone: string;
  zoneId?: number;
  message: string;
  time: string;
  category?: string;
  createdAt?: string;
}

// ─── Spillover Types ───────────────────────────────────────────
export interface SpilloverNode {
  id: string;
  label: string;
  type: string;
  lat: number;
  lng: number;
  influence: number;
  severity: Severity;
  /** @deprecated SVG pixel position — use lat/lng for GIS */
  x?: number;
  /** @deprecated SVG pixel position — use lat/lng for GIS */
  y?: number;
}

export interface SpilloverEdge {
  source: string;
  target: string;
  strength: number;
}

export interface SpilloverNetwork {
  nodes: SpilloverNode[];
  edges: SpilloverEdge[];
}

// ─── Forecast Types ────────────────────────────────────────────
export interface ForecastDay {
  day: string;
  date: string;
  risk: number;
  zones: string[];
  weather: string;
}

export interface ForecastZone {
  zoneId: number;
  zoneName: string;
  lat: number;
  lng: number;
  riskProbability: number;
  forecastRisk?: number;
  forecastWindow: string;
  expectedCongestion: string;
  severity: Severity;
  pcii: number;
  congestionImpact: number;
  peakHour: string;
}

// ─── Temporal Analysis Types ───────────────────────────────────
export interface WeeklyDataPoint {
  day: string;
  violations: number;
  loss: number;
}

export interface MonthlyDataPoint {
  month: string;
  violations: number;
  projected: number;
}

export interface HourlyDataPoint {
  hour: string;
  violations: number;
}

export interface TemporalHeatmapRow {
  day: string;
  hours: number[];
}

// ─── Enforcement & Patrol Types ────────────────────────────────
export interface PatrolUnit {
  id: string;
  officer: string;
  vehicle: string;
  zone: string;
  status: 'active' | 'en-route' | 'standby';
  coverage: number;
}

export interface PatrolRoute {
  id: number;
  zoneId: number;
  zoneName: string;
  unitId: string;
  sequence: number;
  coverageArea: string;
  impactReduction: number;
  lat: number;
  lng: number;
  pcii: number;
  severity: Severity;
}

export interface EnforcementPriority {
  zoneId: number;
  zoneName: string;
  short?: string;
  pcii: number;
  severity: Severity;
  forecastRisk?: number;
  congestionImpact?: number;
  peakHour?: string;
  priorityScore: number;
  recommendedUnits: number;
  peakWindow: string;
  action: string;
}

// ─── Explainable AI Types ──────────────────────────────────────
export interface FeatImportance {
  feature: string;
  value: number;
}

export interface Explanation {
  zoneId: number;
  zoneName: string;
  topFeatures: FeatImportance[];
  modelConfidence: number;
  prediction: string;
  recommendation: string;
}

// ─── Economic Types ────────────────────────────────────────────
export interface EconomicDataPoint {
  date: string;
  loss: number;
  projected: number;
}

// ─── Overview / Dashboard Types ───────────────────────────────
export interface OverviewStats {
  totalViolations: number;
  avgCongestionImpact: number;
  avgPCII: number;
  activeHotspots: number;
  criticalZones: number;
  enforcementRate: number;
  citizenReports: number;
  weeklyChange: number;
  totalZones: number;
  weeklyData: WeeklyDataPoint[];
  monthlyData: MonthlyDataPoint[];
  hourlyData: HourlyDataPoint[];
  economicData: EconomicDataPoint[];
}

// ─── GIS / Leaflet Types ───────────────────────────────────────
export interface GISJunction {
  id: number;
  name: string;
  type: 'junction' | 'terminal' | 'corridor';
  lat: number;
  lng: number;
  congestionLevel: string;
  sector: string;
}

export interface GISPoliceStation {
  id: number;
  name: string;
  sector: string;
  lat: number;
  lng: number;
  jurisdiction: string;
  officers: number;
  contact: string;
}

export interface GISMetroStation {
  id: number;
  name: string;
  line: string;
  lat: number;
  lng: number;
  zone: string;
  dailyRidership: number;
}

export interface GISRoad {
  id: number;
  name: string;
  type: string;
  path: [number, number][];
  lengthKm: number;
  congestion: string;
}

export interface GISMapData {
  hotspots: Hotspot[];
  spillover: SpilloverNetwork;
  routes: PatrolRoute[];
  forecasts: ForecastZone[];
  policeStations: GISPoliceStation[];
  metroStations: GISMetroStation[];
  junctions: GISJunction[];
}

// ─── Report Types ──────────────────────────────────────────────
export interface Report {
  id: number;
  type: string;
  title: string;
  period: string;
  totalViolations: number;
  avgCongestionImpact: number;
  avgPCII: number;
  criticalZones: number;
  generatedAt: string;
}

export interface ReportStats {
  totalZones: number;
  totalViolations: number;
  avgPCII: number;
  avgCongestionImpact: number;
  criticalZones: number;
  activeHotspots: number;
}

// ─── Simulator Types ───────────────────────────────────────────
export interface SimulatorParams {
  reduceViolations?: number;
  increaseEnforcement?: number;
  removeHotspot?: boolean;
  deployAdditionalUnits?: number;
}

export interface SimulatorResult {
  pciiReduction: number;
  economicSavings: number;
  congestionReduction: number;
  spilloverReduction: number;
  newHotspotsPrevented: number;
  citizenSatisfactionGain: number;
}

// ─── ML Service Types ──────────────────────────────────────────
export interface MLHotspotDetectionInput {
  zones: { id: number; violations: number; lat: number; lng: number; timestamp: string }[];
}

export interface MLHotspotDetectionOutput {
  hotspots: { zoneId: number; pcii: number; severity: Severity; confidence: number }[];
}

export interface MLPCIIInput {
  violationDensity: number;
  peakHourProximity: number;
  historicalPCII: number;
  spilloverInfluence: number;
  weekendEffect: number;
  metroProximity: number;
  parkingAvailability: number;
  rainProbability: number;
}

export interface MLPCIIOutput {
  pcii: number;
  severity: Severity;
  shapValues: { feature: string; value: number }[];
}

export interface MLForecastInput {
  zoneId: number;
  historicalViolations: number[];
  dayOfWeek: number;
  hourOfDay: number;
  weatherCondition: string;
  isHoliday: boolean;
}

export interface MLForecastOutput {
  riskProbability: number;
  expectedCongestion: string;
  confidence: number;
}

export interface MLSpilloverInput {
  zoneId: number;
  adjacentZones: { id: number; pcii: number; violations: number }[];
  trafficFlow: number;
}

export interface MLSpilloverOutput {
  spilloverRisk: number;
  affectedZones: { zoneId: number; influenceStrength: number }[];
  timeToImpact: number;
}

export interface MLPatrolOptimizationInput {
  zones: { id: number; pcii: number; severity: Severity; lat: number; lng: number }[];
  availableUnits: number;
}

export interface MLPatrolOptimizationOutput {
  routes: { unitId: string; zoneIds: number[]; sequence: number[]; coverage: number }[];
}
