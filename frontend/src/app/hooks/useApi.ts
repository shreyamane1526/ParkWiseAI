import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dataAPI } from '../services/api';

// ─── Zone Hooks ────────────────────────────────────────────────
export function useZones() {
  return useQuery({
    queryKey: ['zones'],
    queryFn: async () => {
      const data = await dataAPI.zones() as any[];
      return data.map((z: any) => ({ ...z, sev: z.sev || z.severity }));
    },
  });
}

export function useZoneById(id: number) {
  return useQuery({
    queryKey: ['zone', id],
    queryFn: async () => {
      const z = await dataAPI.zoneById(id);
      return z ? { ...z, sev: z.sev || z.severity } : z;
    },
    enabled: !!id,
  });
}

// ─── Hotspot Hooks ─────────────────────────────────────────────
export function useHotspots() {
  return useQuery({
    queryKey: ['hotspots'],
    queryFn: async () => {
      const data = await dataAPI.hotspots() as any[];
      return data.map((h: any) => ({ ...h, sev: h.sev || h.severity }));
    },
  });
}

export function useHotspotById(id: number) {
  return useQuery({
    queryKey: ['hotspot', id],
    queryFn: async () => {
      const h = await dataAPI.hotspotById(id);
      return h ? { ...h, sev: h.sev || h.severity } : h;
    },
    enabled: !!id,
  });
}

// ─── Overview Hooks ────────────────────────────────────────────
export function useOverview() {
  return useQuery({
    queryKey: ['overview'],
    queryFn: dataAPI.overview,
  });
}

// ─── Temporal Hooks ────────────────────────────────────────────
export function useTemporalData() {
  return useQuery({
    queryKey: ['temporal'],
    queryFn: dataAPI.temporal,
  });
}

// ─── Spillover Hooks ───────────────────────────────────────────
export function useSpillover() {
  return useQuery({
    queryKey: ['spillover'],
    queryFn: dataAPI.spillover,
  });
}

// ─── Forecast Hooks ────────────────────────────────────────────
export function useForecasts() {
  return useQuery({
    queryKey: ['forecasts'],
    queryFn: async () => {
      const data = await dataAPI.forecasts() as any;
      if (data && Array.isArray(data.zoneForecasts)) {
        data.zoneForecasts = data.zoneForecasts.map((z: any) => ({ ...z, sev: z.sev || z.severity }));
      }
      return data;
    },
  });
}

// ─── Alert Hooks ───────────────────────────────────────────────
export function useAlerts() {
  return useQuery({
    queryKey: ['alerts'],
    queryFn: async () => {
      const data = await dataAPI.alerts() as any[];
      return data.map((a: any) => ({ ...a, sev: a.sev || a.severity }));
    },
  });
}

// ─── Emerging Hotspot Hooks ────────────────────────────────────
export function useEmergingHotspots() {
  return useQuery({
    queryKey: ['emerging-hotspots'],
    queryFn: async () => {
      const data = await dataAPI.emergingHotspots() as any[];
      return data.map((e: any) => ({ ...e, sev: e.sev || e.severity }));
    },
  });
}

// ─── Priority Hooks ────────────────────────────────────────────
export function usePriorities() {
  return useQuery({
    queryKey: ['priorities'],
    queryFn: async () => {
      const data = await dataAPI.priorities() as any;
      if (data && Array.isArray(data.priorities)) {
        data.priorities = data.priorities.map((p: any) => ({ ...p, sev: p.sev || p.severity }));
      }
      return data;
    },
  });
}

// ─── Patrol Route Hooks ────────────────────────────────────────
export function usePatrolRoutes() {
  return useQuery({
    queryKey: ['routes'],
    queryFn: async () => {
      const data = await dataAPI.routes() as any;
      if (data && Array.isArray(data.routes)) {
        data.routes = data.routes.map((r: any) => ({ ...r, sev: r.sev || r.severity }));
      }
      if (data && Array.isArray(data.zones)) {
        data.zones = data.zones.map((z: any) => ({ ...z, sev: z.sev || z.severity }));
      }
      return data;
    },
  });
}

// ─── Explanation Hooks ─────────────────────────────────────────
export function useExplanations(zoneId?: number) {
  return useQuery({
    queryKey: ['explanations', zoneId],
    queryFn: () => dataAPI.explanations(zoneId),
  });
}

// ─── Simulator Hook ────────────────────────────────────────────
export function useSimulator() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: any) => dataAPI.simulate(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['overview'] });
    },
  });
}

// ─── Report Hooks ──────────────────────────────────────────────
export function useReports() {
  return useQuery({
    queryKey: ['reports'],
    queryFn: dataAPI.reports,
  });
}

export function useReportStats() {
  return useQuery({
    queryKey: ['report-stats'],
    queryFn: dataAPI.reportStats,
  });
}
