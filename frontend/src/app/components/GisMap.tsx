import { useState, useEffect, useMemo, useRef } from "react";
import { dataAPI } from "../services/api";
import { toast } from "sonner";

declare global {
  interface Window {
    mappls: any;
    Mappls: any;
  }
}

const BLR_CENTER = { lat: 12.9716, lng: 77.5946 };
const UNIT_COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444"];

function severityColor(s: string): string {
  switch (s) {
    case "critical": return "#ef4444";
    case "high": return "#f97316";
    case "medium": return "#eab308";
    case "low": return "#22c55e";
    default: return "#6b7280";
  }
}

function getGranularColor(val: number): string {
  // Scale the raw PCII values relative to the maximum observed value in the CSV dataset (76.21)
  const normalized = (val / 76.21) * 100;
  
  if (normalized >= 95) return "#ff3b3b";      // Critical Red (PCII >= 72.4)
  if (normalized >= 70) return "#ff8c00";      // High Orange (PCII >= 53.3)
  if (normalized >= 50) return "#f5c518";      // Medium-High Yellow (PCII >= 38.1)
  if (normalized >= 30) return "#00e676";      // Medium Green (PCII >= 22.8)
  if (normalized >= 15) return "#00c8ff";      // Low-Medium Cyan (PCII >= 11.4)
  return "#2979ff";                            // Low Blue (PCII < 11.4)
}

// ─── Defensively Wrapped Mappls Constructors ───────────────────
const createMarker = (options: any) => {
  const m = window.mappls || (window as any).Mappls;
  if (!m) return null;
  const MarkerClass = m.Marker || m.marker;
  return MarkerClass ? new MarkerClass(options) : null;
};

const createCircle = (options: any) => {
  const m = window.mappls || (window as any).Mappls;
  if (!m) return null;
  const CircleClass = m.Circle || m.circle;
  return CircleClass ? new CircleClass(options) : null;
};

const createPolyline = (options: any) => {
  const m = window.mappls || (window as any).Mappls;
  if (!m) return null;
  const PolyClass = m.polyline || m.Polyline;
  return PolyClass ? new PolyClass(options) : null;
};

const createInfoWindow = (options: any) => {
  const m = window.mappls || (window as any).Mappls;
  if (!m) return null;
  const InfoWindowClass = m.InfoWindow || m.infowindow;
  return InfoWindowClass ? new InfoWindowClass(options) : null;
};

const removeLayer = (map: any, layer: any) => {
  const m = window.mappls || (window as any).Mappls;
  if (m && m.remove) {
    try {
      m.remove({ map, layer });
    } catch (e) {
      console.warn("Failed to remove layer:", e);
    }
  }
};

type LayerKey = "hotspots" | "spillover" | "routes" | "forecasts" | "police" | "metro" | "junctions" | "roads" | "clusters" | "futureRisk";

const LAYER_LABELS: Record<LayerKey, string> = {
  hotspots: "🔥 Hotspots", spillover: "🔄 Spillover", routes: "🚓 Patrol Routes",
  forecasts: "📊 Forecasts", police: "👮 Police Stations", metro: "🚇 Metro Stations",
  junctions: "📍 Junctions", roads: "🛣️ Roads",
  clusters: "🎯 Violation Clusters", futureRisk: "🔮 Future Risk Forecast"
};

export default function GisMap({
  compact = false,
  onZoneClick,
  initialLayers = ["hotspots", "roads"],
  selectedUnitId
}: {
  compact?: boolean;
  onZoneClick?: (zone: any) => void;
  initialLayers?: LayerKey[];
  selectedUnitId?: string;
}) {
  const mmiApiKey = import.meta.env.VITE_MAPMYINDIA_API_KEY;
  
  const [activeLayers, setActiveLayers] = useState<Set<LayerKey>>(new Set(initialLayers));
  const [data, setData] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapCenter, setMapCenter] = useState(BLR_CENTER);
  const [zoom, setZoom] = useState(12);
  const [hotspotViewMode, setHotspotViewMode] = useState<"top25" | "all">("top25");
  const [mapStyleMode, setMapStyleMode] = useState<"dark" | "hybrid">("dark");
  const [renderMode, setRenderMode] = useState<"circles" | "heatmap">("circles");
  const [styleLoaded, setStyleLoaded] = useState(true);

  // Playback timeline state
  const PLAYBACK_DATES = useMemo(() => {
    const dates = [];
    const start = new Date("2023-11-09");
    const end = new Date("2024-04-08");
    for (let d = start; d <= end; d.setDate(d.getDate() + 1)) {
      dates.push(d.toISOString().split('T')[0]);
    }
    return dates;
  }, []);

  const [dateIndex, setDateIndex] = useState(0);
  const [playbackActive, setPlaybackActive] = useState(false);
  const [snapshotData, setSnapshotData] = useState<any[]>([]);
  const [fetchingSnapshot, setFetchingSnapshot] = useState(false);

  const playbackDate = PLAYBACK_DATES[dateIndex];

  // Playback timer loop
  useEffect(() => {
    if (!playbackActive) return;
    const interval = setInterval(() => {
      setDateIndex(idx => (idx + 1) % PLAYBACK_DATES.length);
    }, 1200);
    return () => clearInterval(interval);
  }, [playbackActive, PLAYBACK_DATES.length]);

  // Fetch temporal snapshots for date playback heatmap
  useEffect(() => {
    if (activeLayers.has("hotspots") && renderMode === "heatmap" && playbackDate) {
      setFetchingSnapshot(true);
      dataAPI.temporalDailySnapshot(playbackDate)
        .then((res: any) => {
          if (res?.success && Array.isArray(res.data)) {
            setSnapshotData(res.data);
          }
          setFetchingSnapshot(false);
        })
        .catch(() => {
          setFetchingSnapshot(false);
        });
    }
  }, [playbackDate, activeLayers, renderMode]);

  const mapIdRef = useRef(`mappls-map-${Math.random().toString(36).substring(2, 9)}`);
  const mapRef = useRef<any>(null);
  const layersRef = useRef<any[]>([]);

  // Layout View Mode (single map vs 2x2 grid)
  const [viewLayout, setViewLayout] = useState<"single" | "grid">("single");
  const [gridReadyTrigger, setGridReadyTrigger] = useState(0);
  const gridMapsRef = useRef<any>({
    urbanHeat: null,
    riskHotspots: null,
    priorityIntervention: null,
    solutionSuitability: null
  });
  const gridLayersRef = useRef<any>({
    urbanHeat: [],
    riskHotspots: [],
    priorityIntervention: [],
    solutionSuitability: []
  });

  // 1. Load MapmyIndia JS SDK
  useEffect(() => {
    if (!mmiApiKey) {
      setLoading(false);
      return;
    }

    const scriptId = "mappls-map-script";
    let script = document.getElementById(scriptId) as HTMLScriptElement;

    if (script) {
      if (window.mappls || (window as any).Mappls) {
        setScriptLoaded(true);
      } else {
        script.addEventListener("load", () => setScriptLoaded(true));
      }
      return;
    }

    script = document.createElement("script");
    script.id = scriptId;
    script.src = `https://sdk.mappls.com/map/sdk/web?v=3.0&access_token=${mmiApiKey}`;
    script.defer = true;
    script.async = true;
    script.addEventListener("load", () => {
      setScriptLoaded(true);
    });
    script.addEventListener("error", () => {
      toast.error("Failed to load MapmyIndia Map SDK");
      setLoading(false);
    });
    document.head.appendChild(script);
  }, [mmiApiKey]);

  // 2. Fetch Map Data
  useEffect(() => {
    setLoading(true);
    dataAPI.mapData()
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Failed to load GIS data from backend");
        setLoading(false);
      });
  }, []);

  // Cleanup maps on layout switch to prevent WebGL context exhaustion and memory leaks
  useEffect(() => {
    if (viewLayout === "single") {
      // Clear grid maps
      Object.keys(gridMapsRef.current).forEach(key => {
        const map = gridMapsRef.current[key];
        if (map) {
          try {
            if (gridLayersRef.current[key]) {
              gridLayersRef.current[key].forEach((l: any) => {
                if (l) removeLayer(map, l);
              });
              gridLayersRef.current[key] = [];
            }
          } catch (e) {
            console.warn("Failed to clear grid map layers:", e);
          }
          gridMapsRef.current[key] = null;
        }
      });
      setGridReadyTrigger(0);
    } else {
      // Clear single map
      if (mapRef.current) {
        layersRef.current.forEach(l => {
          if (l) removeLayer(mapRef.current, l);
        });
        layersRef.current = [];
        mapRef.current = null;
        setMapReady(false);
      }
    }
  }, [viewLayout]);

  // 3. Initialize Mappls Map (Single Layout Mode)
  useEffect(() => {
    if (viewLayout !== "single" || !scriptLoaded || !document.getElementById(mapIdRef.current) || mapRef.current) return;

    try {
      const m = window.mappls || (window as any).Mappls;
      if (!m || !m.Map) return;

      mapRef.current = new m.Map(mapIdRef.current, {
        center: BLR_CENTER,
        zoom: zoom,
        zoomControl: !compact,
      });

      mapRef.current.on("load", () => {
        setMapReady(true);
      });
    } catch (e) {
      console.error("Mappls Initialization Error:", e);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current = null;
      }
    };
  }, [scriptLoaded, viewLayout]);

  // Initialize Grid Maps when layout is grid
  useEffect(() => {
    if (viewLayout !== "grid" || !scriptLoaded) return;

    const m = window.mappls || (window as any).Mappls;
    if (!m || !m.Map) return;

    const gridSpecs = [
      { key: "urbanHeat", id: "mappls-map-urban-heat" },
      { key: "riskHotspots", id: "mappls-map-risk-hotspots" },
      { key: "priorityIntervention", id: "mappls-map-priority-intervention" },
      { key: "solutionSuitability", id: "mappls-map-solution-suitability" }
    ];

    gridSpecs.forEach(({ key, id }) => {
      if (gridMapsRef.current[key]) return; // already initialized

      const el = document.getElementById(id);
      if (!el) return;

      try {
        const instance = new m.Map(id, {
          center: BLR_CENTER,
          zoom: 11.2,
          zoomControl: false,
          attributionControl: false
        });

        instance.on("load", () => {
          gridMapsRef.current[key] = instance;
          setGridReadyTrigger(prev => prev + 1);
        });
      } catch (err) {
        console.error(`Failed to initialize mini map ${key}:`, err);
      }
    });
  }, [viewLayout, scriptLoaded]);

  // Style Changer Effect
  useEffect(() => {
    if (mapRef.current && mapReady) {
      try {
        setStyleLoaded(false);
        const styleName = mapStyleMode === "dark" ? "standard" : "hybrid";
        mapRef.current.setStyle(styleName);
        
        const onStyleLoad = () => {
          setStyleLoaded(true);
        };
        
        mapRef.current.on("style.load", onStyleLoad);
        
        // Safety timeout
        const t = setTimeout(() => setStyleLoaded(true), 1500);
        
        return () => {
          clearTimeout(t);
          if (mapRef.current) {
            mapRef.current.off("style.load", onStyleLoad);
          }
        };
      } catch (e) {
        console.warn("Mappls setStyle error:", e);
        setStyleLoaded(true);
      }
    }
  }, [mapStyleMode, mapReady]);

  // 4. Update Map Center & Zoom dynamically
  useEffect(() => {
    if (mapRef.current && mapReady && styleLoaded) {
      try {
        mapRef.current.setCenter(mapCenter);
        mapRef.current.setZoom(zoom);
      } catch (e) {
        console.warn("Mappls view update error:", e);
      }
    }
  }, [mapCenter, zoom, mapReady, styleLoaded]);

  // 5. Draw overlay layers when map data or toggles change (Single Layout Mode)
  useEffect(() => {
    if (viewLayout !== "single" || !mapRef.current || !mapReady || !data || !styleLoaded) return;

    const mapInstance = mapRef.current;

    // Clear previous layers
    layersRef.current.forEach(layer => {
      if (layer) {
        removeLayer(mapInstance, layer);
      }
    });
    layersRef.current = [];

    // Helper to draw circles
    const drawCircles = (hotspotsToDraw: any[]) => {
      hotspotsToDraw.forEach((h: any) => {
        const val = h.pcii || 0;
        const col = getGranularColor(val);
        const radius = 80 + (val * 2.8);
        
        const triggerClick = () => {
          if (onZoneClick) {
            onZoneClick({
              ...h,
              id: h.zoneId || h.id,
              name: h.zoneName || h.name,
              short: h.zoneName || h.name,
              pcii: h.pcii,
              violations: h.violations,
              congestionImpact: h.congestionImpact,
              dailyLoss: h.congestionImpact, // fallback
              peakHour: h.peakHour,
              sev: h.severity || h.sev,
              lat: h.lat,
              lng: h.lng
            });
          }

          const info = createInfoWindow({
            map: mapInstance,
            position: { lat: h.lat, lng: h.lng },
            content: `
              <div style="font-family: Inter, sans-serif; min-width: 170px; padding: 4px; color: #fff;">
                <div style="font-weight: 700; font-size: 12px; margin-bottom: 4px; color: ${col};">${h.zoneName || h.name}</div>
                <table style="font-size: 10px; width: 100%; border-collapse: collapse; color: #aaa;">
                  <tbody>
                    <tr><td style="padding: 2px 0;">PCII</td><td style="font-weight: 600; color: #fff; text-align: right;">${h.pcii}</td></tr>
                    <tr><td style="padding: 2px 0;">Violations</td><td style="font-weight: 600; color: #fff; text-align: right;">${(h.violations || 0).toLocaleString()}</td></tr>
                    <tr><td style="padding: 2px 0;">Congestion Impact</td><td style="font-weight: 600; color: #fff; text-align: right;">${h.congestionImpact || 0}%</td></tr>
                    <tr><td style="padding: 2px 0;">Peak Window</td><td style="font-weight: 600; color: #fff; text-align: right;">${h.peakHour}</td></tr>
                  </tbody>
                </table>
              </div>
            `
          });
          if (info) layersRef.current.push(info);
        };

        const circle = createCircle({
          map: mapInstance,
          center: { lat: h.lat, lng: h.lng },
          radius: radius,
          fillColor: col,
          fillOpacity: 0.12,
          strokeColor: col,
          strokeWeight: 1,
          strokeOpacity: 0.45
        });

        if (circle) {
          circle.addListener("click", triggerClick);
          layersRef.current.push(circle);
        }

        // Pulse marker in the center for moderate to critical to give life to map
        if (h.severity === "critical" || h.severity === "high" || val >= 55) {
          const markerHtml = `
            <div style="position: relative; width: 14px; height: 14px; display: flex; align-items: center; justify-content: center;">
              <div style="position: absolute; width: 8px; height: 8px; border-radius: 50%; background: ${col}; border: 1.5px solid #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,0.6); z-index: 2;"></div>
              <div style="position: absolute; width: 14px; height: 14px; border-radius: 50%; background: ${col}; opacity: 0.5; animation: mappls-pulse 2s infinite ease-out; z-index: 1;"></div>
            </div>
          `;
          const marker = createMarker({
            map: mapInstance,
            position: { lat: h.lat, lng: h.lng },
            html: markerHtml,
            width: 14,
            height: 14
          });
          if (marker) {
            marker.addListener("click", triggerClick);
            layersRef.current.push(marker);
          }
        }
      });
    };

    // ─── Layer: Hotspots ───
    if (activeLayers.has("hotspots") && data.hotspots) {
      let hotspotsToDraw = data.hotspots;
      if (hotspotViewMode === "top25") {
        hotspotsToDraw = [...data.hotspots]
          .sort((a: any, b: any) => (b.pcii || 0) - (a.pcii || 0))
          .slice(0, 25);
      }

      if (renderMode === "heatmap") {
        try {
          const m = window.mappls || (window as any).Mappls;
          const sourceData = (snapshotData.length > 0) ? snapshotData : hotspotsToDraw;
          const heatmapData = sourceData.map((h: any) => ({
            lat: h.lat,
            lng: h.lng,
            weight: h.pcii || h.violations || 50
          }));

          if (m && m.HeatmapLayer) {
            const heatmapLayer = new m.HeatmapLayer({
              map: mapInstance,
              data: heatmapData,
              opacity: 0.8,
              radius: 35,
              maxIntensity: 100,
              gradient: ['rgba(0, 255, 255, 0)', 'rgba(0, 230, 118, 0.6)', 'rgba(234, 179, 8, 0.85)', 'rgba(239, 68, 68, 1)']
            });
            layersRef.current.push(heatmapLayer);
          } else {
            console.warn("Mappls HeatmapLayer class not found, falling back to circles");
            drawCircles(hotspotsToDraw);
          }
        } catch (e) {
          console.error("Failed to render heatmap:", e);
          drawCircles(hotspotsToDraw);
        }
      } else {
        drawCircles(hotspotsToDraw);
      }
    }

    // ─── Layer: Spillover ───
    if (activeLayers.has("spillover") && data.spillover) {
      const { nodes, edges } = data.spillover;
      const nodeMap = new Map();
      
      nodes.forEach((n: any) => {
        nodeMap.set(n.id, n);
        const col = severityColor(n.severity);
        const circle = createCircle({
          map: mapInstance,
          center: { lat: n.lat, lng: n.lng },
          radius: 120,
          fillColor: col,
          fillOpacity: 0.35,
          strokeColor: col,
          strokeWeight: 2,
        });

        const triggerNodeClick = () => {
          if (onZoneClick) {
            onZoneClick({
              id: n.id,
              label: n.label,
              type: n.type,
              influence: n.influence,
              sev: n.severity || 'medium',
              severity: n.severity || 'medium',
              lat: n.lat,
              lng: n.lng
            });
          }

          const info = createInfoWindow({
            map: mapInstance,
            position: { lat: n.lat, lng: n.lng },
            content: `<div style="font-family: Inter, sans-serif; font-size: 11px; color: #fff;"><strong>${n.label}</strong><br/>${n.type} · Influence: ${n.influence}</div>`
          });
          if (info) layersRef.current.push(info);
        };

        if (circle) {
          circle.addListener("click", triggerNodeClick);
          layersRef.current.push(circle);
        }
      });

      edges.forEach((e: any) => {
        const src = nodeMap.get(e.source);
        const tgt = nodeMap.get(e.target);
        if (src && tgt) {
          const poly = createPolyline({
            map: mapInstance,
            path: [{ lat: src.lat, lng: src.lng }, { lat: tgt.lat, lng: tgt.lng }],
            strokeColor: "#ef4444",
            strokeWeight: Math.max(1, e.strength * 4),
            strokeOpacity: 0.5,
          });
          if (poly) layersRef.current.push(poly);

          // Add a midpoint directional arrow pointing from src to tgt
          try {
            const midLat = (src.lat + tgt.lat) / 2;
            const midLng = (src.lng + tgt.lng) / 2;
            
            // Calculate bearing (angle)
            const dLng = (tgt.lng - src.lng) * Math.PI / 180;
            const rLat1 = src.lat * Math.PI / 180;
            const rLat2 = tgt.lat * Math.PI / 180;
            const y = Math.sin(dLng) * Math.cos(rLat2);
            const x = Math.cos(rLat1) * Math.sin(rLat2) - Math.sin(rLat1) * Math.cos(rLat2) * Math.cos(dLng);
            const angle = Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360);

            // Create arrow marker HTML
            const arrowHtml = `
              <div style="transform: rotate(${angle}deg); color: #ef4444; font-size: 14px; font-weight: bold; width: 12px; height: 12px; display: flex; align-items: center; justify-content: center; text-shadow: 0 1px 2px rgba(0,0,0,0.8); pointer-events: none;">
                ➤
              </div>
            `;
            const marker = createMarker({
              map: mapInstance,
              position: { lat: midLat, lng: midLng },
              html: arrowHtml,
              width: 12,
              height: 12
            });
            if (marker) layersRef.current.push(marker);
          } catch (err) {
            console.warn("Failed to draw spillover direction arrow:", err);
          }
        }
      });
    }

    // ─── Layer: Patrol Routes ───
    if (activeLayers.has("routes") && data.routes) {
      const byUnit: Record<string, any[]> = {};
      data.routes.forEach((r: any) => {
        if (!byUnit[r.unitId]) byUnit[r.unitId] = [];
        byUnit[r.unitId].push(r);
      });

      Object.keys(byUnit).forEach((uid, ui) => {
        const pts = byUnit[uid].sort((a, b) => a.sequence - b.sequence);
        const pathCoords = pts.map(p => ({ lat: p.lat, lng: p.lng }));
        const col = UNIT_COLORS[ui % UNIT_COLORS.length];

        const isSelected = selectedUnitId ? uid.toLowerCase() === selectedUnitId.toLowerCase() : true;
        const weight = isSelected ? 5.5 : 2;
        const opacity = isSelected ? 0.95 : 0.15;

        const poly = createPolyline({
          map: mapInstance,
          path: pathCoords,
          strokeColor: col,
          strokeWeight: weight,
          strokeOpacity: opacity,
        });
        if (poly) layersRef.current.push(poly);

        pts.forEach((p, pi) => {
          const circle = createCircle({
            map: mapInstance,
            center: { lat: p.lat, lng: p.lng },
            radius: pi === 0 ? 90 : 60,
            fillColor: col,
            fillOpacity: isSelected ? 0.8 : 0.25,
            strokeColor: "#ffffff",
            strokeWeight: isSelected ? 1.5 : 0.5,
            strokeOpacity: isSelected ? 1 : 0.3,
          });

          if (circle) {
            circle.addListener("click", () => {
              const info = createInfoWindow({
                map: mapInstance,
                position: { lat: p.lat, lng: p.lng },
                content: `<div style="font-family: Inter, sans-serif; font-size: 11px; color: #fff;"><strong>${uid} Stop ${pi + 1}</strong><br/>Zone: ${p.zoneName}<br/>Impact Reduction: ${p.impactReduction}%</div>`
              });
              if (info) layersRef.current.push(info);
            });
            layersRef.current.push(circle);
          }
        });
      });
    }

    // ─── Layer: Forecasts ───
    if (activeLayers.has("forecasts") && data.forecasts) {
      data.forecasts.forEach((f: any) => {
        if (!f.lat || !f.lng) return;
        const risk = f.riskProbability || 0;
        const col = risk >= 80 ? "#ef4444" : risk >= 60 ? "#f97316" : risk >= 40 ? "#eab308" : "#22c55e";
        
        const circle = createCircle({
          map: mapInstance,
          center: { lat: f.lat, lng: f.lng },
          radius: 100 + (risk / 100) * 150,
          fillColor: col,
          fillOpacity: 0.25,
          strokeColor: col,
          strokeWeight: 1,
        });

        if (circle) {
          circle.addListener("click", () => {
            const info = createInfoWindow({
              map: mapInstance,
              position: { lat: f.lat, lng: f.lng },
              content: `<div style="font-family: Inter, sans-serif; font-size: 11px; color: #fff;"><strong>${f.zoneName}</strong><br/>Risk: ${risk}%<br/>Window: ${f.forecastWindow}<br/>Expected: ${f.expectedCongestion}</div>`
            });
            if (info) layersRef.current.push(info);
          });
          layersRef.current.push(circle);
        }
      });
    }

    // ─── Layer: Police Stations ───
    if (activeLayers.has("police") && data.policeStations) {
      data.policeStations.forEach((s: any) => {
        const marker = createMarker({
          map: mapInstance,
          position: { lat: s.lat, lng: s.lng },
          title: s.name,
        });

        if (marker) {
          marker.addListener("click", () => {
            const info = createInfoWindow({
              map: mapInstance,
              position: { lat: s.lat, lng: s.lng },
              content: `<div style="font-family: Inter, sans-serif; font-size: 11px; color: #fff;"><strong>👮 ${s.name}</strong><br/>Jurisdiction: ${s.jurisdiction}<br/>Contact: ${s.contact}</div>`
            });
            if (info) layersRef.current.push(info);
          });
          layersRef.current.push(marker);
        }
      });
    }

    // ─── Layer: Metro Stations ───
    if (activeLayers.has("metro") && data.metroStations) {
      data.metroStations.forEach((s: any) => {
        const marker = createMarker({
          map: mapInstance,
          position: { lat: s.lat, lng: s.lng },
          title: s.name,
        });

        if (marker) {
          marker.addListener("click", () => {
            const info = createInfoWindow({
              map: mapInstance,
              position: { lat: s.lat, lng: s.lng },
              content: `<div style="font-family: Inter, sans-serif; font-size: 11px; color: #fff;"><strong>🚇 ${s.name} Metro Station</strong><br/>Line: ${s.line} Line<br/>Daily Ridership: ${s.dailyRidership?.toLocaleString()}</div>`
            });
            if (info) layersRef.current.push(info);
          });
          layersRef.current.push(marker);
        }
      });
    }

    // ─── Layer: Junctions ───
    if (activeLayers.has("junctions") && data.junctions) {
      data.junctions.forEach((j: any) => {
        const marker = createMarker({
          map: mapInstance,
          position: { lat: j.lat, lng: j.lng },
          title: j.name,
        });

        if (marker) {
          marker.addListener("click", () => {
            const info = createInfoWindow({
              map: mapInstance,
              position: { lat: j.lat, lng: j.lng },
              content: `<div style="font-family: Inter, sans-serif; font-size: 11px; color: #fff;"><strong>📍 ${j.name}</strong><br/>Type: ${j.type}<br/>Congestion Level: ${j.congestionLevel}</div>`
            });
            if (info) layersRef.current.push(info);
          });
          layersRef.current.push(marker);
        }
      });
    }

    // ─── Layer: Roads ───
    if (activeLayers.has("roads") && data.roads) {
      data.roads.forEach((r: any) => {
        const pathCoords = r.path.map((p: any) => ({ lat: p[0], lng: p[1] }));
        const col = severityColor(r.congestion);
        
        const poly = createPolyline({
          map: mapInstance,
          path: pathCoords,
          strokeColor: col,
          strokeWeight: r.type === "ring_road" ? 4.5 : r.type === "arterial" ? 3 : 2,
          strokeOpacity: 0.65,
        });
        if (poly) layersRef.current.push(poly);
      });
    }

    // ─── Layer: Clusters ───
    if (activeLayers.has("clusters") && data.clusters) {
      data.clusters.forEach((c: any) => {
        const val = c.risk || 0;
        const col = getGranularColor(val);
        const radius = Math.min(600, Math.max(150, c.size * 0.3));
        
        const triggerClick = () => {
          const info = createInfoWindow({
            map: mapInstance,
            position: { lat: c.lat, lng: c.lng },
            content: `
              <div style="font-family: Inter, sans-serif; min-width: 150px; padding: 4px; color: #fff; background: rgba(8,10,24,0.92);">
                <div style="font-weight: 700; font-size: 11px; margin-bottom: 2px; color: #6366f1;">Violation Cluster #${c.clusterId}</div>
                <div style="font-size: 10px; color: #aaa;">
                  Size: <strong>${c.size} violations</strong><br/>
                  Risk Score: <strong>${parseFloat(c.risk).toFixed(1)}</strong><br/>
                  Severity: <strong style="color: ${col};">${c.severity.toUpperCase()}</strong><br/>
                  Nearest Jct: <strong>${c.nearestJunction.split(' - ')[1] || c.nearestJunction}</strong>
                </div>
              </div>
            `
          });
          if (info) layersRef.current.push(info);
        };

        const circle = createCircle({
          map: mapInstance,
          center: { lat: c.lat, lng: c.lng },
          radius: radius,
          fillColor: col,
          fillOpacity: 0.15,
          strokeColor: col,
          strokeWeight: 1.5,
          strokeOpacity: 0.6
        });

        if (circle) {
          circle.addListener("click", triggerClick);
          layersRef.current.push(circle);
        }
      });
    }

    // ─── Layer: Future Risk Predictions ───
    if (activeLayers.has("futureRisk") && data.futureRisk) {
      data.futureRisk.forEach((r: any) => {
        const val = r.pcii || 0;
        const col = getGranularColor(val);
        const triggerClick = () => {
          const info = createInfoWindow({
            map: mapInstance,
            position: { lat: r.lat, lng: r.lng },
            content: `
              <div style="font-family: Inter, sans-serif; min-width: 150px; padding: 4px; color: #fff; background: rgba(8,10,24,0.92);">
                <div style="font-weight: 700; font-size: 11px; margin-bottom: 2px; color: ${col};">${r.name}</div>
                <div style="font-size: 10px; color: #aaa;">
                  Predicted Label: <strong style="color: ${col};">${r.label}</strong><br/>
                  Predicted Class: <strong>Class ${r.riskClass}</strong><br/>
                  Model PCII: <strong>${parseFloat(r.pcii).toFixed(1)}%</strong>
                </div>
              </div>
            `
          });
          if (info) layersRef.current.push(info);
        };

        const markerHtml = `
          <div style="position: relative; width: 14px; height: 14px; display: flex; align-items: center; justify-content: center;">
            <div style="position: absolute; width: 8px; height: 8px; border-radius: 50%; background: ${col}; border: 1.5px solid #ffffff; box-shadow: 0 1px 3px rgba(0,0,0,0.6); z-index: 2;"></div>
            <div style="position: absolute; width: 14px; height: 14px; border-radius: 50%; background: ${col}; opacity: 0.5; animation: mappls-pulse 2.5s infinite ease-out; z-index: 1;"></div>
          </div>
        `;
        const marker = createMarker({
          map: mapInstance,
          position: { lat: r.lat, lng: r.lng },
          html: markerHtml,
          width: 14,
          height: 14
        });

        if (marker) {
          marker.addListener("click", triggerClick);
          layersRef.current.push(marker);
        }
      });
    }
  }, [mapReady, data, activeLayers, hotspotViewMode, renderMode, mapStyleMode, styleLoaded, snapshotData, viewLayout, selectedUnitId]);

  // 6. Draw overlay layers on Grid Maps
  useEffect(() => {
    if (viewLayout !== "grid" || !data || !scriptLoaded) return;

    const m = window.mappls || (window as any).Mappls;
    if (!m) return;

    const maps = gridMapsRef.current;

    // Helper to clear specific map layers
    const clearLayers = (key: string, mapInstance: any) => {
      if (gridLayersRef.current[key] && mapInstance) {
        gridLayersRef.current[key].forEach((l: any) => {
          if (l) removeLayer(mapInstance, l);
        });
        gridLayersRef.current[key] = [];
      }
    };

    // --- PANE 1: Urban Congestion Heat Map (Continuous Risk Gradient) ---
    const map1 = maps.urbanHeat;
    if (map1 && data.hotspots) {
      clearLayers("urbanHeat", map1);
      try {
        const sourceData = (snapshotData.length > 0) ? snapshotData : data.hotspots;
        const heatmapData = sourceData.map((h: any) => ({
          lat: h.lat,
          lng: h.lng,
          weight: h.pcii || h.violations || 50
        }));

        if (m.HeatmapLayer) {
          const heatmapLayer = new m.HeatmapLayer({
            map: map1,
            data: heatmapData,
            opacity: 0.85,
            radius: 30,
            maxIntensity: 100,
            gradient: ['rgba(0, 255, 255, 0)', 'rgba(0, 230, 118, 0.65)', 'rgba(255, 235, 59, 0.85)', 'rgba(239, 68, 68, 1)']
          });
          gridLayersRef.current.urbanHeat.push(heatmapLayer);
        }
      } catch (err) {
        console.error("Failed to render Grid Map 1 Heatmap:", err);
      }
    }

    // --- PANE 2: Violation Risk Hotspots (DBSCAN Density Rings) ---
    const map2 = maps.riskHotspots;
    if (map2 && data.clusters) {
      clearLayers("riskHotspots", map2);
      try {
        data.clusters.forEach((c: any) => {
          const col = c.severity === "critical" ? "#ff3b3b" : c.severity === "high" ? "#ff8c00" : "#f5c518";
          const pixelSize = 40 + (c.size * 1.6);
          const html = `
            <div style="
              display: flex;
              align-items: center;
              justify-content: center;
              width: ${pixelSize}px;
              height: ${pixelSize}px;
              border: 2px dashed ${col};
              background-color: ${col}18;
              border-radius: 50%;
              transform: translate(-50%, -50%);
            ">
              <span style="font-family: 'JetBrains Mono', monospace; font-size: 8px; font-weight: bold; color: ${col}; text-shadow: 0 1px 2px rgba(0,0,0,0.6);">${c.size}</span>
            </div>
          `;

          const marker = createMarker({
            map: map2,
            position: { lat: c.lat, lng: c.lng },
            html: html,
            width: pixelSize,
            height: pixelSize
          });

          if (marker) gridLayersRef.current.riskHotspots.push(marker);
        });
      } catch (err) {
        console.error("Failed to render Grid Map 2 Clusters:", err);
      }
    }

    // --- PANE 3: Priority Intervention Areas (Recommended Patrol Pins) ---
    const map3 = maps.priorityIntervention;
    if (map3 && data.hotspots) {
      clearLayers("priorityIntervention", map3);
      try {
        // Draw top 20 priority pins
        const priorities = [...data.hotspots]
          .sort((a: any, b: any) => (b.pcii || 0) - (a.pcii || 0))
          .slice(0, 20);

        priorities.forEach((h: any) => {
          const col = getGranularColor(h.pcii);
          const markerHtml = `
            <div style="position: relative; width: 22px; height: 28px; display: flex; flex-direction: column; align-items: center; justify-content: center; transform: translate(-50%, -100%);">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="${col}" stroke="#0a0e20" stroke-width="1.5" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.6));">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
              </svg>
              <div style="position: absolute; bottom: -2px; width: 8px; height: 3px; border-radius: 50%; background: rgba(0,0,0,0.4); filter: blur(1px); z-index: -1;"></div>
            </div>
          `;

          const marker = createMarker({
            map: map3,
            position: { lat: h.lat, lng: h.lng },
            html: markerHtml,
            width: 22,
            height: 28
          });

          if (marker) gridLayersRef.current.priorityIntervention.push(marker);
        });
      } catch (err) {
        console.error("Failed to render Grid Map 3 Priorities:", err);
      }
    }

    // --- PANE 4: Smart Solution Suitability (Efficacy Suitability Gradient) ---
    const map4 = maps.solutionSuitability;
    if (map4 && data.hotspots) {
      clearLayers("solutionSuitability", map4);
      try {
        // Suitability values are scaled PCII to indicate where police/mitigation is most efficacy-rich
        const suitabilityData = data.hotspots.map((h: any) => ({
          lat: h.lat,
          lng: h.lng,
          weight: (h.pcii || 50) * 1.15
        }));

        if (m.HeatmapLayer) {
          const heatmapLayer = new m.HeatmapLayer({
            map: map4,
            data: suitabilityData,
            opacity: 0.85,
            radius: 30,
            maxIntensity: 100,
            // Cooling gradient: Blue -> Cyan -> Green/Emerald
            gradient: ['rgba(0, 0, 255, 0)', 'rgba(41, 121, 255, 0.65)', 'rgba(0, 200, 255, 0.85)', 'rgba(0, 230, 118, 1)']
          });
          gridLayersRef.current.solutionSuitability.push(heatmapLayer);
        }
      } catch (err) {
        console.error("Failed to render Grid Map 4 Suitability:", err);
      }
    }
  }, [viewLayout, data, scriptLoaded, gridReadyTrigger, snapshotData]);

  const toggle = (k: LayerKey) => {
    setActiveLayers(prev => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k); else next.add(k);
      return next;
    });
  };

  if (!mmiApiKey) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center" style={{ background: "#0a0e20" }}>
        <div className="text-red-400 font-bold mb-2 font-['Rajdhani'] text-lg">MAPMYINDIA KEY MISSING</div>
        <div className="text-xs text-white/40 max-w-sm">
          Please add your Mappls API key as <strong>VITE_MAPMYINDIA_API_KEY</strong> inside your <code>frontend/.env</code> file to enable live maps.
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full overflow-hidden" style={{ background: "#0a0e20" }}>
      <style>{`
        @keyframes mappls-pulse {
          0% { transform: scale(1); opacity: 0.7; }
          100% { transform: scale(3.5); opacity: 0; }
        }
      `}</style>
      
      {/* Layer control sidebar */}
      {!compact && (
        <div style={{ width: 190, background: "rgba(8,10,24,0.96)", borderRight: "1px solid rgba(255,255,255,0.06)", flexShrink: 0, overflow: "auto" }}>
          <div className="p-3 text-[10px] font-['JetBrains_Mono'] text-white/30 tracking-widest">MAP LAYERS</div>
          {(Object.keys(LAYER_LABELS) as LayerKey[]).map(k => (
            <button key={k} onClick={() => toggle(k)}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-left transition-all hover:bg-white/[0.03]"
              style={{ color: activeLayers.has(k) ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.3)" }}>
              <div className="w-3.5 h-3.5 rounded-sm flex items-center justify-center" style={{ background: activeLayers.has(k) ? "#00c8ff" : "rgba(255,255,255,0.08)", border: activeLayers.has(k) ? "none" : "1px solid rgba(255,255,255,0.15)" }}>
                {activeLayers.has(k) && <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
              </div>
              {LAYER_LABELS[k]}
            </button>
          ))}
          <div className="mt-4 px-3 py-2 text-[10px] text-white/20 font-['JetBrains_Mono']">
            Center: {mapCenter.lat.toFixed(4)}, {mapCenter.lng.toFixed(4)}<br />
            Zoom: {zoom}
          </div>
        </div>
      )}
      
      {/* Map Element */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        
        {/* Top Control Bar with Layout Toggle */}
        {!compact && (
          <div className="p-3 bg-[#0d1022] border-b border-white/[0.06] flex items-center justify-between z-20">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-bold font-['Rajdhani'] text-white uppercase tracking-wider">Analysis Layout:</span>
              <div className="flex bg-white/[0.04] p-0.5 rounded-lg border border-white/[0.06]">
                <button 
                  onClick={() => setViewLayout("single")}
                  className="px-3 py-1 text-[9px] font-['JetBrains_Mono'] rounded transition-all cursor-pointer"
                  style={{
                    background: viewLayout === "single" ? "#00c8ff" : "transparent",
                    color: viewLayout === "single" ? "#000" : "rgba(255,255,255,0.4)"
                  }}
                >
                  Live Interactive Map
                </button>
                <button 
                  onClick={() => setViewLayout("grid")}
                  className="px-3 py-1 text-[9px] font-['JetBrains_Mono'] rounded transition-all cursor-pointer"
                  style={{
                    background: viewLayout === "grid" ? "#00c8ff" : "transparent",
                    color: viewLayout === "grid" ? "#000" : "rgba(255,255,255,0.4)"
                  }}
                >
                  4-Pane Analytics Grid
                </button>
              </div>
            </div>
            
            <span className="text-[10px] text-white/40 font-['JetBrains_Mono'] uppercase tracking-wider font-bold">
              BENGALURU GIS SPATIAL INTELLIGENCE
            </span>
          </div>
        )}

        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-[1000]" style={{ background: "rgba(6,7,15,0.85)" }}>
            <div className="text-sm text-white/50 font-['JetBrains_Mono']">Loading GIS data...</div>
          </div>
        )}

        {viewLayout === "single" ? (
          <div className="flex-1 relative w-full h-full">
            <div id={mapIdRef.current} className="w-full h-full" style={{ background: "#0a0e20" }} />

            {/* Playback Slider UI */}
            {!compact && (
              <div className="absolute bottom-5 left-1/2 transform -translate-x-1/2 z-10 p-3 rounded-xl backdrop-blur-md flex items-center gap-4"
                   style={{ background: "rgba(8,10,24,0.92)", border: "1px solid rgba(255,255,255,0.08)", width: "70%", maxWidth: 600 }}>
                <button onClick={() => setPlaybackActive(p => !p)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-sm transition-colors text-black font-bold font-['Rajdhani']"
                        style={{ background: playbackActive ? "#ef4444" : "#00c8ff" }}>
                  {playbackActive ? "⏸" : "▶"}
                </button>
                <div className="flex-1 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] font-['JetBrains_Mono'] text-white/40">
                    <span>TIMELINE PLAYBACK</span>
                    <span className="text-[#00c8ff] font-bold">{PLAYBACK_DATES[dateIndex]}</span>
                  </div>
                  <input type="range" min={0} max={PLAYBACK_DATES.length - 1} value={dateIndex}
                         onChange={(e) => {
                           setDateIndex(parseInt(e.target.value));
                           setPlaybackActive(false);
                         }}
                         className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#00c8ff]"/>
                </div>
                {fetchingSnapshot && <div className="text-[9px] font-['JetBrains_Mono'] text-[#00c8ff] animate-pulse">SYNCING</div>}
              </div>
            )}

            {/* Floating map index legend & display mode controls */}
            <div className="absolute top-3 right-3 z-10 flex flex-col gap-2 p-3 rounded-xl backdrop-blur-md" 
                 style={{ background: "rgba(8,10,24,0.88)", border: "1px solid rgba(255,255,255,0.08)", width: 170 }}>
              
              <div className="text-[10px] font-['JetBrains_Mono'] text-white/40 tracking-wider mb-1 font-bold">MAP THEME</div>
              <div className="flex rounded-lg p-0.5 mb-2" style={{ background: "rgba(255,255,255,0.05)" }}>
                <button onClick={() => setMapStyleMode("dark")}
                        className="flex-1 text-[9px] py-1 rounded text-center transition-colors font-medium font-['JetBrains_Mono']"
                        style={{ background: mapStyleMode === "dark" ? "#00c8ff" : "transparent", color: mapStyleMode === "dark" ? "#000" : "rgba(255,255,255,0.5)" }}>
                  Dark
                </button>
                <button onClick={() => setMapStyleMode("hybrid")}
                        className="flex-1 text-[9px] py-1 rounded text-center transition-colors font-medium font-['JetBrains_Mono']"
                        style={{ background: mapStyleMode === "hybrid" ? "#00c8ff" : "transparent", color: mapStyleMode === "hybrid" ? "#000" : "rgba(255,255,255,0.5)" }}>
                  Satellite
                </button>
              </div>

              <div className="text-[10px] font-['JetBrains_Mono'] text-white/40 tracking-wider mb-1 font-bold">HOTSPOT RENDER</div>
              <div className="flex rounded-lg p-0.5 mb-2" style={{ background: "rgba(255,255,255,0.05)" }}>
                <button onClick={() => setRenderMode("circles")}
                        className="flex-1 text-[9px] py-1 rounded text-center transition-colors font-medium font-['JetBrains_Mono']"
                        style={{ background: renderMode === "circles" ? "#00c8ff" : "transparent", color: renderMode === "circles" ? "#000" : "rgba(255,255,255,0.5)" }}>
                  Circles
                </button>
                <button onClick={() => setRenderMode("heatmap")}
                        className="flex-1 text-[9px] py-1 rounded text-center transition-colors font-medium font-['JetBrains_Mono']"
                        style={{ background: renderMode === "heatmap" ? "#00c8ff" : "transparent", color: renderMode === "heatmap" ? "#000" : "rgba(255,255,255,0.5)" }}>
                  Heatmap
                </button>
              </div>

              <div className="text-[10px] font-['JetBrains_Mono'] text-white/40 tracking-wider mb-1 font-bold">HOTSPOT RANGE</div>
              <div className="flex rounded-lg p-0.5 mb-2.5" style={{ background: "rgba(255,255,255,0.05)" }}>
                <button onClick={() => setHotspotViewMode("top25")}
                        className="flex-1 text-[9px] py-1 rounded text-center transition-colors font-medium font-['JetBrains_Mono']"
                        style={{ background: hotspotViewMode === "top25" ? "#00c8ff" : "transparent", color: hotspotViewMode === "top25" ? "#000" : "rgba(255,255,255,0.5)" }}>
                  Top 25
                </button>
                <button onClick={() => setHotspotViewMode("all")}
                        className="flex-1 text-[9px] py-1 rounded text-center transition-colors font-medium font-['JetBrains_Mono']"
                        style={{ background: hotspotViewMode === "all" ? "#00c8ff" : "transparent", color: hotspotViewMode === "all" ? "#000" : "rgba(255,255,255,0.5)" }}>
                  All
                </button>
              </div>

              <div className="text-[10px] font-['JetBrains_Mono'] text-white/40 tracking-wider mb-1.5 font-bold">MAP INDEX (PCII)</div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[10px] text-white/70">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#ff3b3b" }} />
                  <span>🔴 Critical (PCII &ge; 72.4)</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-white/70">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#ff8c00" }} />
                  <span>🟠 High (53.3 - 72.3)</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-white/70">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#f5c518" }} />
                  <span>🟡 Med-High (38.1 - 53.2)</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-white/70">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#00e676" }} />
                  <span>🟢 Medium (22.8 - 38.0)</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-white/70">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#00c8ff" }} />
                  <span>🔵 Low-Med (11.4 - 22.7)</span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-white/70">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#2979ff" }} />
                  <span>⚫ Low (&lt; 11.4)</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Grid View Mode */
          <div className="flex-1 grid grid-cols-2 grid-rows-2 gap-3 p-3 bg-[#080a18] overflow-hidden select-none relative">
            
            {/* Map 1: Urban Congestion Heat Map */}
            <div className="relative rounded-xl border border-white/[0.06] bg-[#0d1025] overflow-hidden flex flex-col">
              <div className="px-3 py-2 bg-[#0f132e] border-b border-white/[0.05] flex items-center justify-between text-[10px] font-['JetBrains_Mono'] text-white/60 font-bold uppercase tracking-wider">
                <span>1. Urban Congestion Heat Map</span>
                <span className="text-[#ff3b3b]">Continuous Risk Gradient</span>
              </div>
              <div id="mappls-map-urban-heat" className="flex-1 w-full h-full" style={{ background: "#0a0e20" }} />
            </div>

            {/* Map 2: Violation Risk Hotspots */}
            <div className="relative rounded-xl border border-white/[0.06] bg-[#0d1025] overflow-hidden flex flex-col">
              <div className="px-3 py-2 bg-[#0f132e] border-b border-white/[0.05] flex items-center justify-between text-[10px] font-['JetBrains_Mono'] text-white/60 font-bold uppercase tracking-wider">
                <span>2. Violation Risk Hotspots</span>
                <span className="text-[#ff8c00]">DBSCAN Density Rings</span>
              </div>
              <div id="mappls-map-risk-hotspots" className="flex-1 w-full h-full" style={{ background: "#0a0e20" }} />
            </div>

            {/* Map 3: Priority Intervention Areas */}
            <div className="relative rounded-xl border border-white/[0.06] bg-[#0d1025] overflow-hidden flex flex-col">
              <div className="px-3 py-2 bg-[#0f132e] border-b border-white/[0.05] flex items-center justify-between text-[10px] font-['JetBrains_Mono'] text-white/60 font-bold uppercase tracking-wider">
                <span>3. Priority Intervention Areas</span>
                <span className="text-[#00c8ff]">Recommended Patrol Pins</span>
              </div>
              <div id="mappls-map-priority-intervention" className="flex-1 w-full h-full" style={{ background: "#0a0e20" }} />
            </div>

            {/* Map 4: Smart Solution Suitability */}
            <div className="relative rounded-xl border border-white/[0.06] bg-[#0d1025] overflow-hidden flex flex-col">
              <div className="px-3 py-2 bg-[#0f132e] border-b border-white/[0.05] flex items-center justify-between text-[10px] font-['JetBrains_Mono'] text-white/60 font-bold uppercase tracking-wider">
                <span>4. Smart Parking Suitability</span>
                <span className="text-[#00e676]">Efficacy Suitability (Blue/Green)</span>
              </div>
              <div id="mappls-map-solution-suitability" className="flex-1 w-full h-full" style={{ background: "#0a0e20" }} />
            </div>

            {/* shared color scale legend matching example image exactly */}
            <div className="absolute bottom-5 left-1/2 transform -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-xl backdrop-blur-md border border-white/[0.08]"
                 style={{ background: "rgba(8,10,24,0.94)" }}>
              <span className="text-[9px] font-['JetBrains_Mono'] text-white/40 uppercase tracking-wider font-bold">Risk / Suitability Scale:</span>
              <div className="flex items-center gap-2">
                <span className="text-[9px] text-[#2979ff] font-['JetBrains_Mono'] font-bold">LOW</span>
                <div className="w-36 h-2 rounded-lg" style={{ background: "linear-gradient(to right, #2979ff, #00c8ff, #00e676, #f5c518, #ff8c00, #ff3b3b)" }} />
                <span className="text-[9px] text-[#ff3b3b] font-['JetBrains_Mono'] font-bold">HIGH</span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
