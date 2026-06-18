import { Zone, Hotspot, Alert, SpilloverNetwork, ForecastDay, ForecastZone, WeeklyDataPoint, MonthlyDataPoint, HourlyDataPoint, TemporalHeatmapRow, PatrolUnit, PatrolRoute, EnforcementPriority, Explanation, EconomicDataPoint, OverviewStats, Report, SimulatorResult, EmergingHotspot, ReportStats } from '../../types/index.js';
export declare class MockDataService {
    getZones(): Zone[];
    getZoneById(id: number): Zone | undefined;
    getHotspots(): Hotspot[];
    getHotspotById(id: number): Hotspot | undefined;
    getEmergingHotspots(): EmergingHotspot[];
    getWeeklyData(): WeeklyDataPoint[];
    getMonthlyData(): MonthlyDataPoint[];
    getHourlyData(): HourlyDataPoint[];
    getTemporalHeatmap(): TemporalHeatmapRow[];
    getAlerts(): Alert[];
    getSpilloverNetwork(): SpilloverNetwork;
    getForecasts(): ForecastDay[];
    getForecastZones(): ForecastZone[];
    getPatrolUnits(): PatrolUnit[];
    getPatrolRoutes(): PatrolRoute[];
    getEnforcementPriorities(): EnforcementPriority[];
    getEconomicData(): EconomicDataPoint[];
    getOverviewStats(): OverviewStats;
    getExplanation(zoneId?: number): Explanation;
    simulate(params: {
        reduceViolations?: number;
        increaseEnforcement?: number;
        removeHotspot?: boolean;
        deployAdditionalUnits?: number;
    }): SimulatorResult;
    getReports(): Report[];
    getReportStats(): ReportStats;
}
export declare const mockData: MockDataService;
//# sourceMappingURL=mock-data.service.d.ts.map