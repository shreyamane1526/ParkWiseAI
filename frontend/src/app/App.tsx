import { useState, useEffect, useRef, Component, ReactNode } from "react";
import { useApp } from "./context/AppContext";
import { ThemeToggle } from "./components/ThemeToggle";
import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { queryClient } from "./services/queryClient";
import { Toaster, toast } from "sonner";
import { dataAPI } from "./services/api";
import GisMap from "./components/GisMap";
import { useZones, useHotspots, useOverview, useTemporalData, useSpillover, useForecasts, useAlerts, useEmergingHotspots, usePriorities, usePatrolRoutes, useExplanations, useReports, useSimulator, useEmergencyData, useEmergencyStats, useFutureRisk, useFutureRiskStats, useTemporalJunctions, useTemporalJunctionHistory, useTimeslotForecast, useParkingModelInfo, useParkingPredict, useParkingPriorities, useParkingAnalytics } from "./hooks/useApi";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ReferenceLine,
  PieChart, Pie, Legend, ScatterChart, Scatter, ZAxis,
} from "recharts";
import {
  AlertTriangle, Activity, MapPin, TrendingUp, TrendingDown,
  Shield, Clock, DollarSign, Navigation, Bell,
  ChevronRight, Eye, BarChart2, Zap, Map, Car,
  ArrowUp, ArrowDown, Download, FileText, RefreshCw,
  Search, X, LogOut, Brain, Sliders,
  AlertCircle, CheckCircle, Building2,
  Lock, Mail, User, Network, Route, Megaphone,
  FlaskConical, LayoutDashboard, ChevronDown,
  Calendar, ArrowRight, Cpu, Target,
  Play, Info, ChevronLeft, Siren, ScanLine
} from "lucide-react";

// ─── SEVERITY SYSTEM ─────────────────────────────────────────
const SC = {
  critical: { color: "#ff3b3b", bg: "rgba(255,59,59,0.12)", border: "rgba(255,59,59,0.28)", label: "CRITICAL" },
  high:     { color: "#ff8c00", bg: "rgba(255,140,0,0.12)",  border: "rgba(255,140,0,0.28)",  label: "HIGH" },
  medium:   { color: "#f5c518", bg: "rgba(245,197,24,0.12)", border: "rgba(245,197,24,0.28)", label: "MEDIUM" },
  low:      { color: "#00e676", bg: "rgba(0,230,118,0.12)",  border: "rgba(0,230,118,0.28)",  label: "LOW" },
  forecast: { color: "#2979ff", bg: "rgba(41,121,255,0.12)", border: "rgba(41,121,255,0.28)", label: "FORECAST" },
} as const;
type Sev = keyof typeof SC;

// ─── DATA ────────────────────────────────────────────────────
const ZONES = [
  { id:1,  name:"Silk Board Junction",    short:"Silk Board",      x:540, y:562, pcii:94, sev:"critical" as Sev, violations:847, congestionImpact:92, peakHour:"08:00–10:00", forecastRisk:96, growth:18, trend:[65,72,78,85,89,94,97], zone:"South Bengaluru",     action:"Deploy 4 units immediately — critical congestion imminent" },
  { id:2,  name:"Hebbal Flyover",         short:"Hebbal",          x:490, y:192, pcii:88, sev:"critical" as Sev, violations:712, congestionImpact:86, peakHour:"07:30–09:30", forecastRisk:91, growth:14, trend:[70,75,80,83,86,88,90], zone:"North Bengaluru",     action:"Coordinate with NH44 traffic management cell" },
  { id:3,  name:"Marathahalli Bridge",    short:"Marathahalli",    x:752, y:415, pcii:82, sev:"high"     as Sev, violations:634, congestionImpact:80, peakHour:"09:00–11:00", forecastRisk:85, growth:11, trend:[60,65,70,74,78,82,84], zone:"East Bengaluru",      action:"Deploy 3 units during AM peak — bridge saturation risk" },
  { id:4,  name:"MG Road Metro Station",  short:"MG Road",         x:538, y:385, pcii:79, sev:"high"     as Sev, violations:589, congestionImpact:76, peakHour:"17:00–20:00", forecastRisk:82, growth:9,  trend:[55,62,68,72,76,79,81], zone:"Central Bengaluru",   action:"Evening enforcement priority — PM peak spillover" },
  { id:5,  name:"Electronic City Gate",   short:"E-City Gate",     x:554, y:658, pcii:76, sev:"high"     as Sev, violations:521, congestionImpact:74, peakHour:"08:00–10:00", forecastRisk:79, growth:8,  trend:[50,55,62,68,72,76,78], zone:"South Bengaluru",     action:"Coordinate with NICE Road authority for spillover" },
  { id:6,  name:"Koramangala 5th Block",  short:"Koramangala",     x:554, y:490, pcii:71, sev:"high"     as Sev, violations:478, congestionImpact:69, peakHour:"19:00–22:00", forecastRisk:74, growth:7,  trend:[45,52,57,63,67,71,73], zone:"SE Bengaluru",        action:"Night patrol essential — weekend spike expected Fri–Sat" },
  { id:7,  name:"Indiranagar 100ft Rd",   short:"Indiranagar",     x:650, y:368, pcii:65, sev:"medium"   as Sev, violations:412, congestionImpact:64, peakHour:"20:00–23:00", forecastRisk:68, growth:5,  trend:[40,46,51,57,61,65,67], zone:"East Bengaluru",      action:"Weekend evening enforcement window recommended" },
  { id:8,  name:"Whitefield Main Road",   short:"Whitefield",      x:802, y:357, pcii:62, sev:"medium"   as Sev, violations:387, congestionImpact:61, peakHour:"08:30–10:30", forecastRisk:65, growth:4,  trend:[38,43,48,54,58,62,64], zone:"East Bengaluru",      action:"IT corridor — morning patrol window 08:00–10:00" },
  { id:9,  name:"KR Puram Signal",        short:"KR Puram",        x:728, y:308, pcii:58, sev:"medium"   as Sev, violations:341, congestionImpact:56, peakHour:"09:00–11:00", forecastRisk:61, growth:3,  trend:[35,40,45,50,54,58,60], zone:"East Bengaluru",      action:"Monitor during AM peak — possible escalation to HIGH" },
  { id:10, name:"JP Nagar 6th Phase",     short:"JP Nagar",        x:410, y:568, pcii:54, sev:"medium"   as Sev, violations:298, congestionImpact:52, peakHour:"18:00–21:00", forecastRisk:57, growth:2,  trend:[30,36,40,46,50,54,56], zone:"South Bengaluru",     action:"Evening residential patrol — standard protocol" },
  { id:11, name:"Yeshwanthpur Circle",    short:"Yeshwanthpur",    x:325, y:283, pcii:48, sev:"medium"   as Sev, violations:267, congestionImpact:46, peakHour:"07:00–09:00", forecastRisk:52, growth:6,  trend:[25,30,35,40,44,48,51], zone:"NW Bengaluru",        action:"Industrial area — early morning check critical" },
  { id:12, name:"Rajajinagar Junction",   short:"Rajajinagar",     x:323, y:384, pcii:42, sev:"low"      as Sev, violations:231, congestionImpact:40, peakHour:"18:00–20:00", forecastRisk:45, growth:1,  trend:[20,25,30,35,39,42,44], zone:"West Bengaluru",      action:"Routine patrol schedule adequate — continue monitoring" },
  { id:13, name:"BTM Layout",            short:"BTM Layout",      x:490, y:553, pcii:38, sev:"low"      as Sev, violations:198, congestionImpact:36, peakHour:"19:00–22:00", forecastRisk:41, growth:-1, trend:[18,22,27,32,36,38,40], zone:"South Bengaluru",     action:"Low priority — weekly check-in sufficient" },
  { id:14, name:"HSR Layout Sector 2",   short:"HSR Layout",      x:614, y:580, pcii:35, sev:"low"      as Sev, violations:167, congestionImpact:33, peakHour:"20:00–23:00", forecastRisk:38, growth:-2, trend:[15,19,24,28,32,35,37], zone:"SE Bengaluru",        action:"Scheduled weekly patrol — no immediate action needed" },
  { id:15, name:"Jayanagar 4th Block",   short:"Jayanagar",       x:455, y:500, pcii:31, sev:"low"      as Sev, violations:143, congestionImpact:29, peakHour:"18:00–21:00", forecastRisk:34, growth:-3, trend:[12,16,20,24,28,31,33], zone:"South Bengaluru",     action:"Minimum intervention required — situation stable" },
];

const SPILLOVER_NODES = [
  { id:"silk_board",    label:"Silk Board Jct",  type:"Junction",   x:490, y:400, influence:94, sev:"critical" as Sev },
  { id:"hebbal",        label:"Hebbal Flyover",  type:"Flyover",    x:162, y:105, influence:88, sev:"critical" as Sev },
  { id:"marathahalli",  label:"Marathahalli",    type:"Junction",   x:810, y:278, influence:82, sev:"high"     as Sev },
  { id:"mg_road",       label:"MG Road Metro",   type:"Metro Hub",  x:388, y:200, influence:79, sev:"high"     as Sev },
  { id:"ecity",         label:"Electronic City", type:"Commercial", x:468, y:558, influence:76, sev:"high"     as Sev },
  { id:"koramangala",   label:"Koramangala",     type:"Commercial", x:568, y:328, influence:71, sev:"high"     as Sev },
  { id:"indiranagar",   label:"Indiranagar",     type:"Commercial", x:690, y:142, influence:65, sev:"medium"   as Sev },
  { id:"whitefield",    label:"Whitefield Hub",  type:"IT Park",    x:890, y:145, influence:62, sev:"medium"   as Sev },
  { id:"kr_puram",      label:"KR Puram",        type:"Junction",   x:822, y:92,  influence:58, sev:"medium"   as Sev },
  { id:"jpnagar",       label:"JP Nagar",        type:"Residential",x:252, y:468, influence:54, sev:"medium"   as Sev },
  { id:"yeshwanthpur",  label:"Yeshwanthpur",    type:"Junction",   x:112, y:262, influence:48, sev:"medium"   as Sev },
];

const SPILLOVER_EDGES = [
  { s:"silk_board",   t:"koramangala",  str:0.92 }, { s:"silk_board",   t:"ecity",        str:0.87 },
  { s:"silk_board",   t:"jpnagar",      str:0.71 }, { s:"hebbal",       t:"mg_road",      str:0.83 },
  { s:"hebbal",       t:"yeshwanthpur", str:0.76 }, { s:"marathahalli", t:"whitefield",   str:0.88 },
  { s:"marathahalli", t:"kr_puram",     str:0.82 }, { s:"marathahalli", t:"indiranagar",  str:0.74 },
  { s:"mg_road",      t:"indiranagar",  str:0.78 }, { s:"mg_road",      t:"koramangala",  str:0.67 },
  { s:"koramangala",  t:"jpnagar",      str:0.62 }, { s:"ecity",        t:"jpnagar",      str:0.57 },
  { s:"kr_puram",     t:"whitefield",   str:0.72 }, { s:"indiranagar",  t:"koramangala",  str:0.63 },
  { s:"yeshwanthpur", t:"mg_road",      str:0.58 },
];

const WEEKLY_DATA = [
  { day:"Mon", violations:1892, loss:520000 }, { day:"Tue", violations:2134, loss:587000 },
  { day:"Wed", violations:2287, loss:630000 }, { day:"Thu", violations:2456, loss:676000 },
  { day:"Fri", violations:2891, loss:796000 }, { day:"Sat", violations:3124, loss:860000 },
  { day:"Sun", violations:2234, loss:615000 },
];

const MONTHLY_DATA = [
  { m:"Jan", v:42000, p:44000 }, { m:"Feb", v:38000, p:40000 }, { m:"Mar", v:45000, p:46000 },
  { m:"Apr", v:51000, p:52000 }, { m:"May", v:58000, p:57000 }, { m:"Jun", v:54000, p:55000 },
  { m:"Jul", v:61000, p:63000 }, { m:"Aug", v:67000, p:68000 }, { m:"Sep", v:72000, p:71000 },
  { m:"Oct", v:78000, p:80000 }, { m:"Nov", v:74000, p:76000 }, { m:"Dec", v:82000, p:84000 },
];

const HOURLY_DATA = Array.from({length:24},(_,h)=>{
  const am = (h>=7&&h<=10)?75+Math.sin(h)*15:0;
  const pm = (h>=17&&h<=21)?80+Math.sin(h)*12:0;
  return { hour:`${String(h).padStart(2,"0")}:00`, v: Math.floor(am+pm+(15+Math.random()*10)) };
});

const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const TEMPORAL = DAYS.map((_,di)=>
  Array.from({length:24},(_,h)=>{
    let base = 20;
    if(h>=6&&h<8) base=30+(h-6)*15;
    else if(h>=8&&h<=11) base=65+Math.random()*25;
    else if(h>11&&h<16) base=40+Math.random()*20;
    else if(h>=16&&h<=20) base=75+Math.random()*25;
    else if(h>20&&h<23) base=50-(h-20)*15;
    else base=8+Math.random()*12;
    return Math.min(100,Math.floor(base * (0.6 + di*0.05)));
  })
);

const FORECAST_7DAY = [
  { day:"Today", date:"Wed Jun 18", risk:87, zones:["Silk Board","Hebbal","Marathahalli"],    weather:"Clear" },
  { day:"Thu",   date:"Thu Jun 19", risk:79, zones:["MG Road","Silk Board","KR Puram"],       weather:"Partly Cloudy" },
  { day:"Fri",   date:"Fri Jun 20", risk:93, zones:["Silk Board","Hebbal","Electronic City"], weather:"Clear" },
  { day:"Sat",   date:"Sat Jun 21", risk:96, zones:["Koramangala","Indiranagar","Whitefield"],weather:"Clear" },
  { day:"Sun",   date:"Sun Jun 22", risk:71, zones:["JP Nagar","BTM Layout"],                 weather:"Cloudy" },
  { day:"Mon",   date:"Mon Jun 23", risk:84, zones:["Silk Board","Marathahalli","KR Puram"],  weather:"Clear" },
  { day:"Tue",   date:"Tue Jun 24", risk:77, zones:["Hebbal","Electronic City"],              weather:"Partly Cloudy" },
];

const ALERTS = [
  { id:1, sev:"critical" as Sev, zone:"Silk Board Junction",   msg:"PCII spike — 94→97 predicted in 45 min", time:"2 min ago" },
  { id:2, sev:"high"     as Sev, zone:"Marathahalli Bridge",   msg:"Violation cluster — 23 vehicles in 500m", time:"8 min ago" },
  { id:3, sev:"critical" as Sev, zone:"Hebbal Flyover",        msg:"Spillover impact from KR Puram detected",  time:"15 min ago" },
  { id:4, sev:"medium"   as Sev, zone:"Indiranagar 100ft Rd",  msg:"Evening peak approaching — pre-position",  time:"22 min ago" },
  { id:5, sev:"low"      as Sev, zone:"Jayanagar 4th Block",   msg:"Violation count normalised — below limit", time:"31 min ago" },
  { id:6, sev:"high"     as Sev, zone:"Electronic City Gate",  msg:"Morning rush — 12 violations in 5 min",    time:"45 min ago" },
];

const FEAT_IMPORTANCE = [
  { feat:"Violation Density (500m radius)",  val:28.7 }, { feat:"Peak Hour Proximity",       val:23.4 },
  { feat:"Historical PCII Score",            val:19.8 }, { feat:"Spillover Influence Score",  val:14.2 },
  { feat:"Day of Week (Weekend Effect)",     val:8.9  }, { feat:"Nearby Metro Proximity",     val:-7.1 },
  { feat:"Parking Space Availability",       val:-5.8 }, { feat:"Rain Probability",           val:3.4  },
];

const PATROL_UNITS = [
  { id:"UNIT-7A", officer:"Insp. Rajan Kumar",  vehicle:"KA-01-AB-7823", zone:"Silk Board Jct",   status:"active",   coverage:94 },
  { id:"UNIT-4B", officer:"SI Priya Nair",       vehicle:"KA-05-CD-3421", zone:"Hebbal Flyover",   status:"active",   coverage:88 },
  { id:"UNIT-2C", officer:"Insp. Mohan Das",     vehicle:"KA-09-EF-5671", zone:"Marathahalli",     status:"en-route", coverage:76 },
  { id:"UNIT-9D", officer:"SI Kavitha Rao",      vehicle:"KA-01-GH-2210", zone:"MG Road Station",  status:"standby",  coverage:62 },
];

const ECON_DATA = Array.from({length:14},(_,i)=>({
  d:`Jun ${i+5}`, loss:3500000+Math.floor(Math.sin(i*0.5)*700000+300000), proj:3800000+i*55000,
}));

// ─── HOOKS ───────────────────────────────────────────────────
function useCounter(target:number, dur=1800, delay=0) {
  const [n, setN] = useState(0);
  useEffect(()=>{
    const t=setTimeout(()=>{
      let cur=0; const step=target/(dur/16);
      const iv=setInterval(()=>{
        cur+=step;
        if(cur>=target){setN(target);clearInterval(iv);}
        else setN(Math.floor(cur));
      },16);
      return ()=>clearInterval(iv);
    },delay);
    return ()=>clearTimeout(t);
  },[target,dur,delay]);
  return n;
}

// ─── HELPERS ─────────────────────────────────────────────────
const fmtINR = (n:number)=>`${n}%`;
const fmtINRCr = (n:number)=>`${n}%`;

function heatColor(v:number){
  if(v>=80) return "#ff3b3b"; if(v>=60) return "#ff8c00";
  if(v>=40) return "#f5c518"; if(v>=20) return "#22c55e"; return "#1a2240";
}
function riskColor(r:number){
  if(r>=85) return SC.critical.color; if(r>=70) return SC.high.color;
  if(r>=50) return SC.medium.color;  return SC.low.color;
}

// ─── LOADING / ERROR COMPONENTS ───────────────────────────────
function LoadingSkeleton({lines=4}:{lines?:number}){
  return <div className="space-y-2 p-4">{Array.from({length:lines}).map((_,i)=>
    <div key={i} className="h-3 rounded animate-pulse" style={{background:"rgba(255,255,255,0.06)",width:`${60+Math.random()*30}%`}}/>
  )}</div>;
}
function LoadingScreen({label="Loading..."}:{label?:string}){
  return <div className="flex flex-col items-center justify-center h-96 gap-3">
    <div className="w-8 h-8 border-2 border-white/20 border-t-blue-500 rounded-full animate-spin"/>
    <span className="text-xs text-white/30 font-['JetBrains_Mono']">{label}</span>
  </div>;
}
function ErrorState({message,onRetry}:{message:string;onRetry?:()=>void}){
  return <div className="flex flex-col items-center justify-center h-96 gap-3">
    <AlertCircle size={24} className="text-red-400"/>
    <span className="text-sm text-red-400">{message}</span>
    {onRetry&&<button onClick={onRetry}
      className="px-4 py-1.5 rounded-lg text-xs text-white bg-white/10 hover:bg-white/15 transition-colors">
      <RefreshCw size={12} className="inline mr-1.5"/>Retry
    </button>}
  </div>;
}
class ErrorBoundary extends Component<{children:ReactNode},{hasError:boolean;error:Error|null}>{
  constructor(p:any){super(p);this.state={hasError:false,error:null};}
  static getDerivedStateFromError(error:Error){return{hasError:true,error};}
  render(){
    if(this.state.hasError) return <div className="flex flex-col items-center justify-center h-96 gap-3 p-8">
      <AlertCircle size={32} className="text-red-400"/>
      <span className="text-sm text-red-400">Something went wrong</span>
      <span className="text-[10px] text-white/20 font-['JetBrains_Mono'] max-w-md text-center">{this.state.error?.message}</span>
      <button onClick={()=>this.setState({hasError:false})}
        className="px-4 py-1.5 rounded-lg text-xs text-white bg-white/10 hover:bg-white/15 transition-colors">
        Try Again
      </button>
    </div>;
    return this.props.children;
  }
}

// ─── SHARED COMPONENTS ───────────────────────────────────────
function Badge({sev}:{sev:Sev}){
  return(
    <span className="text-[9px] font-['JetBrains_Mono'] font-bold px-2 py-0.5 rounded-full tracking-widest"
      style={{color:SC[sev].color,background:SC[sev].bg,border:`1px solid ${SC[sev].border}`}}>
      {SC[sev].label}
    </span>
  );
}

function Glass({children,className="",style={}}:{children:React.ReactNode;className?:string;style?:React.CSSProperties}){
  return(
    <div className={`rounded-xl border ${className}`}
      style={{background:"rgba(13,16,34,0.78)",backdropFilter:"blur(18px)",
              borderColor:"rgba(255,255,255,0.065)",...style}}>
      {children}
    </div>
  );
}

function KPICard({label,value,sub,Icon,color,delta}:{label:string;value:string;sub?:string;Icon:any;color:string;delta?:number}){
  return(
    <Glass className="p-4 flex flex-col gap-2 relative overflow-hidden hover:border-white/10 transition-colors">
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-white/40 font-['JetBrains_Mono'] uppercase tracking-widest">{label}</span>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{background:`${color}20`}}>
          <Icon size={15} style={{color}} />
        </div>
      </div>
      <div className="text-2xl font-bold font-['Rajdhani'] tracking-wide" style={{color}}>{value}</div>
      {sub&&<div className="text-[11px] text-white/35">{sub}</div>}
      {delta!==undefined&&(
        <div className={`text-[11px] flex items-center gap-1 ${delta>=0?"text-red-400":"text-green-400"}`}>
          {delta>=0?<ArrowUp size={10}/>:<ArrowDown size={10}/>}
          {Math.abs(delta)}% vs yesterday
        </div>
      )}
      <div className="absolute bottom-0 left-0 right-0 h-[2px]" style={{background:`linear-gradient(90deg,${color}55,transparent)`}}/>
    </Glass>
  );
}

function CTip({active,payload,label}:any){
  if(!active||!payload?.length) return null;
  return(
    <div className="rounded-lg p-2.5 text-xs" style={{background:"rgba(8,9,20,0.97)",border:"1px solid rgba(255,255,255,0.1)"}}>
      <div className="text-white/50 mb-1.5 font-['JetBrains_Mono'] text-[10px]">{label}</div>
      {payload.map((p:any,i:number)=>(
        <div key={i} className="flex items-center gap-2 mb-0.5">
          <div className="w-2 h-2 rounded-full" style={{background:p.color||p.stroke||"#00c8ff"}}/>
          <span className="text-white/60">{p.name}: </span>
          <span className="text-white font-medium">{typeof p.value==="number"?p.value.toLocaleString("en-IN"):p.value}</span>
        </div>
      ))}
    </div>
  );
}

// ─── BENGALURU MAP ────────────────────────────────────────────
function BengaluruMap({zones=ZONES,selected,onZoneClick,compact=false}:{
  zones?:typeof ZONES; selected?:typeof ZONES[0]|null; onZoneClick?:(z:typeof ZONES[0])=>void; compact?:boolean;
}){
  const [hov,setHov]=useState<number|null>(null);
  return(
    <div className="w-full h-full" style={{background:"radial-gradient(ellipse 90% 80% at 50% 45%,#0a0e20 0%,#04050d 100%)"}}>
      <svg viewBox="0 0 1000 750" className="w-full h-full">
        <defs>
          <radialGradient id="rg-crit" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff3b3b" stopOpacity="0.35"/><stop offset="100%" stopColor="#ff3b3b" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="rg-high" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff8c00" stopOpacity="0.28"/><stop offset="100%" stopColor="#ff8c00" stopOpacity="0"/>
          </radialGradient>
          <radialGradient id="rg-med" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f5c518" stopOpacity="0.18"/><stop offset="100%" stopColor="#f5c518" stopOpacity="0"/>
          </radialGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="sglow">
            <feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <style>{`
            @keyframes mring{0%{opacity:.6;r:0}100%{opacity:0;r:40}}
            .pring{animation:mring 2.4s ease-out infinite;transform-box:fill-box}
          `}</style>
        </defs>
        {/* Grid */}
        {Array.from({length:20},(_,i)=>(
          <line key={`h${i}`} x1="0" y1={i*40} x2="1000" y2={i*40} stroke="#0b1028" strokeWidth="0.6"/>
        ))}
        {Array.from({length:26},(_,i)=>(
          <line key={`v${i}`} x1={i*40} y1="0" x2={i*40} y2="800" stroke="#0b1028" strokeWidth="0.6"/>
        ))}
        {/* Outer Ring Road */}
        <path d="M 272 172 Q 490 82 732 172 Q 872 308 848 508 Q 804 662 588 718 Q 420 758 265 682 Q 128 592 128 414 Q 128 262 272 172 Z"
          fill="none" stroke="#1a2448" strokeWidth="2.5" strokeDasharray="9 5"/>
        {/* Major roads */}
        <path d="M 175 388 Q 358 383 540 381 Q 682 379 862 373" fill="none" stroke="#1e2d52" strokeWidth="2.5"/>
        <path d="M 498 68 L 494 388 L 490 732" fill="none" stroke="#1e2d52" strokeWidth="2.5"/>
        <path d="M 545 386 Q 549 520 553 663" fill="none" stroke="#18253e" strokeWidth="2"/>
        <path d="M 547 380 Q 660 366 762 350 Q 842 338 902 328" fill="none" stroke="#18253e" strokeWidth="2"/>
        <path d="M 478 368 Q 398 318 298 272 Q 208 238 128 198" fill="none" stroke="#18253e" strokeWidth="2"/>
        <path d="M 518 398 Q 398 428 278 448 Q 188 462 108 478" fill="none" stroke="#18253e" strokeWidth="2"/>
        <path d="M 513 418 Q 498 518 478 628 Q 462 698 448 748" fill="none" stroke="#18253e" strokeWidth="2"/>
        <path d="M 428 678 Q 318 638 248 578 Q 158 508 158 418" fill="none" stroke="#18253e" strokeWidth="1.5" strokeDasharray="6 4"/>
        {/* Inner roads */}
        <path d="M 338 308 L 732 308" fill="none" stroke="#11193a" strokeWidth="1.5"/>
        <path d="M 338 458 L 702 458" fill="none" stroke="#11193a" strokeWidth="1.5"/>
        <path d="M 338 558 L 652 558" fill="none" stroke="#11193a" strokeWidth="1.5"/>
        <path d="M 338 308 L 338 598" fill="none" stroke="#11193a" strokeWidth="1.5"/>
        <path d="M 448 252 L 448 638" fill="none" stroke="#11193a" strokeWidth="1.5"/>
        <path d="M 648 288 L 648 598" fill="none" stroke="#11193a" strokeWidth="1.5"/>
        <path d="M 732 298 L 732 488" fill="none" stroke="#11193a" strokeWidth="1.5"/>
        {/* Metro Purple E-W */}
        <path d="M 158 386 L 540 382 L 862 376" fill="none" stroke="#7c3aed" strokeWidth="2.5" strokeDasharray="11 4" opacity="0.65"/>
        {/* Metro Green N-S */}
        <path d="M 494 88 L 492 388 L 488 678" fill="none" stroke="#059669" strokeWidth="2.5" strokeDasharray="11 4" opacity="0.65"/>
        {/* Metro station dots */}
        {([[490,192],[492,288],[492,386],[492,484],[491,573],[248,386],[378,384],[602,380],[732,376],[842,373]]as[number,number][]).map(([x,y],i)=>(
          <circle key={`ms${i}`} cx={x} cy={y} r="4" fill="#04050d" stroke="#7c3aed" strokeWidth="1.5" opacity="0.8"/>
        ))}
        {/* Heat overlays */}
        {zones.filter(z=>z.sev==="critical"||z.sev==="high").map(z=>(
          <ellipse key={`heat${z.id}`} cx={z.x} cy={z.y}
            rx={z.sev==="critical"?88:65} ry={z.sev==="critical"?66:50}
            fill={z.sev==="critical"?"url(#rg-crit)":"url(#rg-high)"} opacity={0.75}/>
        ))}
        {zones.filter(z=>z.sev==="medium").map(z=>(
          <ellipse key={`heatm${z.id}`} cx={z.x} cy={z.y} rx="52" ry="40" fill="url(#rg-med)" opacity={0.6}/>
        ))}
        {/* Zone markers */}
        {zones.map(z=>{
          const isSel=selected?.id===z.id; const isHov=hov===z.id;
          const col=SC[z.sev].color;
          const r=z.sev==="critical"?14:z.sev==="high"?11:z.sev==="medium"?9:7;
          const showLabel=!compact||(isSel||isHov||z.sev==="critical");
          return(
            <g key={z.id} onClick={()=>onZoneClick?.(z)} onMouseEnter={()=>setHov(z.id)} onMouseLeave={()=>setHov(null)}
              style={{cursor:"pointer"}} filter={isSel||isHov?"url(#sglow)":"url(#glow)"}>
              {(z.sev==="critical")&&<circle cx={z.x} cy={z.y} r="1" fill={col} className="pring" opacity="0.5"/>}
              {(z.sev==="critical"||z.sev==="high")&&(
                <circle cx={z.x} cy={z.y} r={r+14} fill="none" stroke={col} strokeWidth="0.8" opacity={isSel?0.5:0.2}/>
              )}
              <circle cx={z.x} cy={z.y} r={r} fill={`${col}30`} stroke={col} strokeWidth={isSel?2.5:1.5}/>
              <circle cx={z.x} cy={z.y} r={r*0.42} fill={col} opacity="0.9"/>
              {showLabel&&(
                <g>
                  <rect x={z.x+r+3} y={z.y-10} width={z.short.length*5.8+10} height={20} rx="3"
                    fill="rgba(4,5,13,0.92)" stroke={col} strokeWidth="0.5"/>
                  <text x={z.x+r+8} y={z.y+4} fontSize="9" fill={col}
                    fontFamily="'JetBrains Mono',monospace" fontWeight="500">{z.short}</text>
                </g>
              )}
            </g>
          );
        })}
        {/* Legend */}
        {!compact&&(
          <g transform="translate(22,690)">
            {(["critical","high","medium","low"] as Sev[]).map((s,i)=>(
              <g key={s} transform={`translate(${i*110},0)`}>
                <circle cx="6" cy="6" r="6" fill={SC[s].bg} stroke={SC[s].color} strokeWidth="1.5"/>
                <circle cx="6" cy="6" r="2.5" fill={SC[s].color}/>
                <text x="16" y="10" fontSize="9" fill="rgba(255,255,255,0.45)"
                  fontFamily="'JetBrains Mono',monospace">{SC[s].label}</text>
              </g>
            ))}
          </g>
        )}
        {/* Metro legend */}
        {!compact&&(
          <g transform="translate(500,710)">
            <line x1="0" y1="6" x2="24" y2="6" stroke="#7c3aed" strokeWidth="2" strokeDasharray="6 3"/>
            <text x="28" y="10" fontSize="8" fill="rgba(255,255,255,0.35)" fontFamily="'JetBrains Mono',monospace">Namma Metro</text>
          </g>
        )}
        {/* Compass */}
        <g transform="translate(942,55)">
          <circle cx="0" cy="0" r="22" fill="rgba(13,16,34,0.85)" stroke="rgba(255,255,255,0.1)" strokeWidth="1"/>
          <text x="0" y="-8" textAnchor="middle" fontSize="8" fill="#00c8ff" fontFamily="'JetBrains Mono',monospace" fontWeight="600">N</text>
          <path d="M 0 -4 L 2.5 7 L 0 5 L -2.5 7 Z" fill="#00c8ff"/>
          <path d="M 0 5 L 2.5 -7 L 0 -5 L -2.5 -7 Z" fill="rgba(255,255,255,0.25)"/>
        </g>
        {/* PARKWISE AI watermark */}
        <text x="500" y="742" textAnchor="middle" fontSize="7.5" fill="rgba(255,255,255,0.08)"
          fontFamily="'JetBrains Mono',monospace" letterSpacing="3">
          BENGALURU SMART CITY • PARKWISE AI INTELLIGENCE LAYER v2.4.1
        </text>
      </svg>
    </div>
  );
}

// ─── SIDEBAR ─────────────────────────────────────────────────
const NAV = [
  { id:"dashboard",    label:"Executive Dashboard",  Icon:LayoutDashboard, roles:["manager","commissioner"] },
  { id:"hotspot",      label:"Hotspot Intelligence", Icon:Map,             roles:["officer","manager","commissioner"] },
  { id:"temporal",     label:"Temporal Analysis",    Icon:Clock,           roles:["manager","commissioner"] },
  { id:"zones",        label:"Zone Intelligence",    Icon:Building2,       roles:["manager","commissioner"] },
  { id:"emerging",     label:"Emerging Hotspots",    Icon:TrendingUp,      roles:["manager","commissioner"] },
  { id:"spillover",    label:"Spillover Analysis",   Icon:Network,         roles:["manager","commissioner"] },
  { id:"forecast",     label:"Forecast Center",      Icon:Calendar,        roles:["manager","commissioner"] },
  { id:"enforcement",  label:"Enforcement Center",   Icon:Shield,          roles:["officer","manager","commissioner"] },
  { id:"patrol",       label:"Patrol Optimization",  Icon:Route,           roles:["officer","manager","commissioner"] },
  { id:"citizen",      label:"Citizen Alerts",        Icon:Megaphone,      roles:["officer","manager","commissioner","citizen"] },
  { id:"ai",           label:"Explainable AI",        Icon:Brain,          roles:["manager","commissioner"] },
  { id:"simulator",    label:"What-If Simulator",    Icon:FlaskConical,    roles:["manager","commissioner"] },
  { id:"reports",      label:"Reports Center",        Icon:FileText,       roles:["manager","commissioner"] },
  { id:"gis",          label:"GIS Map Intelligence",  Icon:Map,             roles:["officer","manager","commissioner"] },
  { id:"emergency",    label:"Emergency Impact",      Icon:Siren,          roles:["manager","commissioner"] },
  { id:"futurerisk",   label:"Future Risk Forecast",  Icon:ScanLine,        roles:["manager","commissioner"] },
  { id:"parking",      label:"AI Parking Enforcement", Icon:Car,             roles:["officer","manager","commissioner"] },
] as const;
type Screen = typeof NAV[number]["id"];
const ROLE_MAP:Record<string,string[]> = {
  officer: ["officer"],
  manager: ["manager","officer"],
  commissioner: ["commissioner","manager"],
  citizen: ["citizen"],
  "Traffic Officer": ["officer"],
  "Operations Manager": ["manager","officer"],
  "Commissioner": ["commissioner","manager"],
  "Public": ["citizen"]
};
function getFilteredNav(role:string){ const allowed=ROLE_MAP[role]||["citizen"]; return NAV.filter(n=>n.roles.some(r=>allowed.includes(r))); }

function Sidebar({active,onChange,role,onLogout}:{active:Screen;onChange:(s:Screen)=>void;role:string;onLogout?:()=>void}){
  const { theme } = useApp();
  const isDark = theme === 'dark';
  const navItems = getFilteredNav(role);
  return(
    <aside className={`flex flex-col h-full ${isDark ? '' : 'bg-white border-r border-gray-200'}`} style={{
      width:230,
      background: isDark ? "rgba(8,10,24,0.98)" : "#ffffff",
      borderRight: `1px solid ${isDark ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.08)'}`
    }}>
      {/* Brand */}
      <div className={`flex items-center gap-2.5 px-4 py-4 border-b ${isDark ? '' : 'border-gray-200'}`} style={{borderColor: isDark ? "rgba(255,255,255,0.055)" : undefined}}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{background:"linear-gradient(135deg,#00c8ff,#6366f1)"}}>
          <MapPin size={15} className="text-white"/>
        </div>
        <div>
          <div className={`text-sm font-bold font-['Rajdhani'] tracking-wider ${isDark ? 'text-white' : 'text-gray-900'}`}>PARKWISE AI</div>
          <div className={`text-[9px] font-['JetBrains_Mono'] tracking-widest ${isDark ? 'text-white/30' : 'text-gray-400'}`}>SMART CITY v2.4</div>
        </div>
      </div>
      {/* Status bar */}
      <div className="mx-3 mt-3 mb-1 rounded-lg px-3 py-2 flex items-center gap-2" style={{background:"rgba(0,200,255,0.07)",border:"1px solid rgba(0,200,255,0.12)"}}>
        <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"/>
        <span className="text-[10px] text-white/50 font-['JetBrains_Mono']">LIVE • Bengaluru</span>
        <span className="ml-auto text-[9px] text-white/30 font-['JetBrains_Mono']">14:32 IST</span>
      </div>
      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-2 space-y-0.5 px-2" style={{scrollbarWidth:"none"}}>
        {navItems.map(({id,label,Icon})=>{
          const isA=active===id;
          return(
            <button key={id} onClick={()=>{onChange(id);}}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-all duration-150 group"
              style={{
                background:isA?(isDark?"rgba(0,200,255,0.1)":"rgba(0,200,255,0.08)"):"transparent",
                border:`1px solid ${isA?"rgba(0,200,255,0.2)":"transparent"}`,
              }}>
              <Icon size={15} style={{color:isA?"#00c8ff":(isDark?"rgba(255,255,255,0.35)":"rgba(0,0,0,0.35)")}}/>
              <span className={`text-[12px] font-medium transition-colors ${isA?"text-[#00c8ff]":(isDark?"text-white/40 group-hover:text-white/70":"text-gray-500 group-hover:text-gray-700")}`}>{label}</span>
              {isA&&<div className="ml-auto w-1 h-1 rounded-full bg-[#00c8ff]"/>}
            </button>
          );
        })}
      </nav>
      {/* User */}
      <div className="p-3 border-t" style={{borderColor: isDark ? "rgba(255,255,255,0.055)" : "rgba(0,0,0,0.08)"}}>
        <div className="flex items-center gap-2.5 px-2 py-2">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white"
            style={{background:"linear-gradient(135deg,#6366f1,#00c8ff)"}}>
            {role[0]}
          </div>
          <div>
            <div className={`text-[11px] font-medium ${isDark ? 'text-white/70' : 'text-gray-700'}`}>{role}</div>
            <div className={`text-[9px] font-['JetBrains_Mono'] ${isDark ? 'text-white/30' : 'text-gray-400'}`}>BBMP Smart City</div>
          </div>
          <LogOut size={13} onClick={onLogout} className={`ml-auto ${isDark ? 'text-white/25 hover:text-white/60' : 'text-gray-400 hover:text-gray-700'} cursor-pointer transition-colors`}/>
        </div>
      </div>
    </aside>
  );
}

function TopBar({screen}:{screen:Screen}){
  const { theme, history, goBack, navigateTo } = useApp();
  const nav=NAV.find(n=>n.id===screen);
  const [time,setTime]=useState(new Date());
  const [sQ,setSQ]=useState("");
  const [sQOpen,setSQOpen]=useState(false);
  const qc=useQueryClient();
  useEffect(()=>{const iv=setInterval(()=>setTime(new Date()),1000);return()=>clearInterval(iv);},[]);
  useEffect(()=>{setSQ('');setSQOpen(false);},[screen]);
  const showBack = history.length > 0 || screen !== 'dashboard';
  return(
    <header className="flex items-center px-3 gap-3" style={{
      height:52,
      background: theme === 'dark' ? "rgba(6,7,15,0.95)" : "rgba(255,255,255,0.95)",
      borderBottom: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.08)'}`
    }}>
      {showBack && (
        <button onClick={() => history.length > 0 ? goBack() : navigateTo('dashboard')}
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5"
          title="Back to previous page">
          <ChevronLeft size={16} className={theme === 'dark' ? 'text-white/40' : 'text-gray-500'}/>
        </button>
      )}
      <div>
        <span className={`text-sm font-bold font-['Rajdhani'] tracking-wide ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
          {nav?.label||"Dashboard"}
        </span>
        <span className="ml-2 text-[10px] text-white/30 font-['JetBrains_Mono']">/ Bengaluru Smart City</span>
      </div>
      <div className="relative ml-8" style={{width:220}}>
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30"/>
        <input value={sQ} onChange={e=>{setSQ(e.target.value);setSQOpen(e.target.value.length>0);}}
          placeholder="Search zones..."
          className="w-full pl-8 pr-3 py-1.5 text-xs text-white/60 placeholder-white/20 rounded-lg outline-none transition-colors"
          style={{background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)"}}/>
        {sQOpen && sQ && <div className="absolute top-full left-0 right-0 mt-1 rounded-lg overflow-hidden z-50" style={{background:"rgba(13,16,34,0.98)",border:"1px solid rgba(255,255,255,0.1)",backdropFilter:"blur(12px)",maxHeight:240,overflowY:"auto"}}>
          {ZONES.filter(z=>z.name.toLowerCase().includes(sQ.toLowerCase())).slice(0,8).map(z=>
            <div key={z.id} onClick={()=>{setSQ('');setSQOpen(false);navigateTo('zones',z);}}
              className="px-3 py-2 text-xs text-white/60 hover:text-white hover:bg-white/5 cursor-pointer transition-colors flex items-center gap-2">
              <MapPin size={11} className="text-white/30"/><span>{z.name}</span><Badge sev={z.sev}/>
            </div>
          )}
        </div>}
      </div>
      <div className="ml-auto flex items-center gap-3">
        <ThemeToggle />
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full" style={{background:"rgba(0,230,118,0.08)",border:"1px solid rgba(0,230,118,0.18)"}}>
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"/>
          <span className="text-[10px] text-green-400 font-['JetBrains_Mono'] font-medium">LIVE</span>
          <span className="text-[10px] text-white/30 font-['JetBrains_Mono']">{time.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",second:"2-digit"})}</span>
        </div>
        <button onClick={()=>qc.invalidateQueries()} className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5" title="Refresh all data">
          <RefreshCw size={14} className="text-white/40 hover:text-white/70"/>
        </button>
        <div className="relative">
          <Bell size={15} onClick={()=>navigateTo('citizen')} className="text-white/40 hover:text-white/70 cursor-pointer transition-colors" title="View alerts"/>
          <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-red-500 flex items-center justify-center text-[7px] text-white font-bold">6</div>
        </div>
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center text-xs font-bold text-white">M</div>
      </div>
    </header>
  );
}

// ─── SCREEN 1: LANDING ────────────────────────────────────────
function LandingPage({onLaunch,onPublic}:{onLaunch:()=>void;onPublic:()=>void}){
  const [mounted,setMounted]=useState(false);
  const featRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{setTimeout(()=>setMounted(true),100);},[]);
  const scrollToFeatures=()=>featRef.current?.scrollIntoView({behavior:'smooth'});
  const features=[
    {Icon:AlertTriangle,color:"#ff3b3b",title:"Illegal Parking Detection",desc:"Real-time violation clustering with PCII scoring across 50+ active hotspot zones"},
    {Icon:Activity,color:"#ff8c00",title:"Congestion Impact Intelligence",desc:"Quantify economic cost of each parking violation in live rupee-per-minute precision"},
    {Icon:Network,color:"#2979ff",title:"Spillover Analysis",desc:"Network graph intelligence showing how primary hotspots cascade to secondary impact zones"},
    {Icon:Brain,color:"#6366f1",title:"AI Forecasting",desc:"92% accurate 24-hour and 7-day risk prediction using temporal pattern recognition"},
    {Icon:Route,color:"#00e676",title:"Patrol Optimization",desc:"AI-generated patrol routes maximising coverage with minimum unit deployment"},
    {Icon:Megaphone,color:"#00c8ff",title:"Citizen Alerts",desc:"Real-time push notifications for high-risk zones, delays, and travel advisories"},
  ];
  const steps=[
    {n:"01",label:"Violation Data",desc:"Sensor, camera, and officer-reported violations stream in real-time"},
    {n:"02",label:"Hotspot Detection",desc:"DBSCAN clustering identifies spatial violation concentrations"},
    {n:"03",label:"Risk Scoring",desc:"PCII algorithm quantifies parking-to-congestion impact index"},
    {n:"04",label:"Forecasting",desc:"LSTM model predicts 24h and 7-day zone risk probabilities"},
    {n:"05",label:"Enforcement Actions",desc:"Priority dispatch with patrol route generation and citizen alerts"},
  ];
  const stats=[
    {val:"50+",label:"Active Hotspot Zones"},{val:"92%",label:"Prediction Accuracy"},
    {val:"82%",label:"Average Congestion Index"},{val:"15 min",label:"Average Response Time"},
  ];
  return(
    <div className="min-h-screen" style={{background:"#06070f",fontFamily:"Inter,sans-serif"}}>
      {/* Hero */}
      <div className="relative h-screen flex flex-col overflow-hidden">
        <img src="https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=1920&h=1080&fit=crop&auto=format"
          alt="Bengaluru aerial city traffic" className="absolute inset-0 w-full h-full object-cover opacity-18"/>
        <div className="absolute inset-0" style={{background:"linear-gradient(to bottom,rgba(6,7,15,0.4) 0%,rgba(6,7,15,0.7) 50%,rgba(6,7,15,0.97) 100%)"}}/>
        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-20" style={{backgroundImage:"linear-gradient(rgba(0,200,255,0.07) 1px,transparent 1px),linear-gradient(90deg,rgba(0,200,255,0.07) 1px,transparent 1px)",backgroundSize:"60px 60px"}}/>
        {/* Navbar */}
        <nav className="relative z-10 flex items-center px-10 py-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:"linear-gradient(135deg,#00c8ff,#6366f1)"}}>
              <MapPin size={17} className="text-white"/>
            </div>
            <div>
              <div className="text-lg font-black font-['Rajdhani'] text-white tracking-wider">PARKWISE AI</div>
              <div className="text-[9px] text-white/30 font-['JetBrains_Mono'] tracking-widest -mt-0.5">SMART CITY COMMAND CENTER</div>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-6">
            <span onClick={scrollToFeatures} className="text-sm text-white/50 hover:text-white/80 cursor-pointer transition-colors">Features</span>
            <button onClick={onPublic} className="text-sm px-4 py-2 rounded-lg border text-white/70 hover:text-white transition-colors" style={{borderColor:"rgba(255,255,255,0.15)"}}>Public View</button>
            <button onClick={onLaunch} className="text-sm px-5 py-2 rounded-lg font-semibold text-white transition-all hover:opacity-90" style={{background:"linear-gradient(135deg,#00c8ff,#6366f1)"}}>Login</button>
          </div>
        </nav>
        {/* Hero content */}
        <div className={`relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 transition-all duration-1000 ${mounted?"opacity-100 translate-y-0":"opacity-0 translate-y-8"}`}>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-6 text-[11px] font-['JetBrains_Mono'] text-cyan-400 tracking-widest"
            style={{background:"rgba(0,200,255,0.08)",border:"1px solid rgba(0,200,255,0.2)"}}>
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"/>
            BENGALURU SMART CITY INITIATIVE • LIVE OPERATIONS
          </div>
          <h1 className="text-5xl md:text-6xl font-black font-['Rajdhani'] text-white tracking-tight max-w-3xl leading-tight mb-4">
            Transform Parking Violations Into{" "}
            <span style={{backgroundImage:"linear-gradient(135deg,#00c8ff,#6366f1)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
              Traffic Intelligence
            </span>
          </h1>
          <p className="text-lg text-white/50 max-w-2xl mb-8 leading-relaxed">
            Detect hotspots, forecast congestion, optimise enforcement, and improve urban mobility across Bengaluru with AI-powered spillover intelligence.
          </p>
          <div className="flex gap-4">
            <button onClick={onLaunch} className="flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold text-white text-sm transition-all hover:scale-105 active:scale-95"
              style={{background:"linear-gradient(135deg,#00c8ff,#6366f1)",boxShadow:"0 0 40px rgba(0,200,255,0.25)"}}>
              <Zap size={16}/> Launch Command Center
            </button>
            <button onClick={onPublic} className="flex items-center gap-2 px-7 py-3.5 rounded-xl font-semibold text-sm transition-all hover:bg-white/5"
              style={{border:"1px solid rgba(255,255,255,0.15)",color:"rgba(255,255,255,0.7)"}}>
              <Eye size={16}/> View Public Dashboard
            </button>
          </div>
          {/* Stat pills */}
          <div className="flex gap-4 mt-10">
            {stats.map(s=>(
              <div key={s.label} className="px-4 py-2.5 rounded-xl text-center" style={{background:"rgba(13,16,34,0.7)",backdropFilter:"blur(12px)",border:"1px solid rgba(255,255,255,0.07)"}}>
                <div className="text-xl font-bold font-['Rajdhani'] text-[#00c8ff]">{s.val}</div>
                <div className="text-[10px] text-white/40">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-white/25 text-xs">
          <ChevronDown size={18} className="animate-bounce"/>
        </div>
      </div>
      {/* Features */}
      <div className="px-10 py-20 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <div className="text-[11px] text-cyan-500 font-['JetBrains_Mono'] tracking-widest mb-3">PLATFORM CAPABILITIES</div>
          <h2 className="text-3xl font-bold font-['Rajdhani'] text-white">End-to-End Urban Intelligence</h2>
        </div>
        <div className="grid grid-cols-3 gap-5">
          {features.map(f=>(
            <Glass key={f.title} className="p-6 hover:border-white/10 transition-all duration-200 cursor-default group">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110" style={{background:`${f.color}15`}}>
                <f.Icon size={20} style={{color:f.color}}/>
              </div>
              <h3 className="text-base font-bold font-['Rajdhani'] text-white mb-2">{f.title}</h3>
              <p className="text-sm text-white/40 leading-relaxed">{f.desc}</p>
            </Glass>
          ))}
        </div>
      </div>
      {/* How it works */}
      <div className="px-10 pb-20" style={{background:"rgba(0,0,0,0.3)"}}>
        <div className="max-w-5xl mx-auto pt-16">
          <div className="text-center mb-12">
            <div className="text-[11px] text-indigo-400 font-['JetBrains_Mono'] tracking-widest mb-3">INTELLIGENCE PIPELINE</div>
            <h2 className="text-3xl font-bold font-['Rajdhani'] text-white">How It Works</h2>
          </div>
          <div className="flex items-start gap-0">
            {steps.map((s,i)=>(
              <div key={s.n} className="flex-1 flex flex-col items-center text-center px-4 relative">
                <div className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold font-['Rajdhani'] mb-3 z-10"
                  style={{background:"linear-gradient(135deg,rgba(0,200,255,0.2),rgba(99,102,241,0.2))",border:"1px solid rgba(0,200,255,0.3)",color:"#00c8ff"}}>
                  {s.n}
                </div>
                {i<steps.length-1&&(
                  <div className="absolute top-6 left-[calc(50%+24px)] right-0 h-px" style={{background:"linear-gradient(90deg,rgba(0,200,255,0.4),rgba(99,102,241,0.4))"}}/>
                )}
                <div className="text-sm font-bold font-['Rajdhani'] text-white mb-1">{s.label}</div>
                <div className="text-xs text-white/35 leading-relaxed">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* CTA footer */}
      <div className="text-center py-16 px-10">
        <h2 className="text-2xl font-bold font-['Rajdhani'] text-white mb-4">Ready to Deploy Intelligence?</h2>
        <p className="text-white/40 mb-6 text-sm">Used by Bengaluru Traffic Police, BBMP, and Smart City Operations</p>
        <button onClick={onLaunch} className="px-8 py-3.5 rounded-xl font-bold text-sm text-white transition-all hover:scale-105"
          style={{background:"linear-gradient(135deg,#00c8ff,#6366f1)"}}>
          Launch Command Center <ArrowRight size={16} className="inline ml-1"/>
        </button>
        <div className="mt-10 text-[10px] text-white/15 font-['JetBrains_Mono']">
          PARKWISE AI v2.4.1 • Bengaluru Smart City Initiative • BBMP & Traffic Police
        </div>
      </div>
    </div>
  );
}

// ─── SCREEN 2: LOGIN ──────────────────────────────────────────
function LoginPage({onLogin}:{onLogin:(role:string)=>void}){
  const [mode,setMode]=useState<"login"|"signup">("login");
  const [email,setEmail]=useState("");
  const [pass,setPass]=useState("");
  const [name,setName]=useState("");
  const [signupRole,setSignupRole]=useState("manager");
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  const roles=[
    {label:"Traffic Officer",color:"#00e676",dbRole:"officer",display:"Traffic Officer"},
    {label:"Operations Manager",color:"#ff8c00",dbRole:"manager",display:"Operations Manager"},
    {label:"Commissioner",color:"#ff3b3b",dbRole:"commissioner",display:"Commissioner"},
  ];

  const handleApiLogin = async () => {
    if (!email || !pass) { setError("Please enter email and password"); return; }
    setLoading(true); setError(""); setSuccess("");
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pass }),
      });
      if (!res.ok) { setError("Invalid email or password. Haven't signed up yet?"); setLoading(false); return; }
      const data = await res.json();
      localStorage.setItem('parkwise_token', data.token);
      const displayRole = data.user.role === 'officer' ? 'Traffic Officer'
        : data.user.role === 'manager' ? 'Operations Manager' : 'Commissioner';
      onLogin(displayRole);
    } catch {
      setError("Cannot connect to server.");
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    if (!name || !email || !pass) { setError("Please fill all fields"); return; }
    if (pass.length < 6) { setError("Password must be at least 6 characters"); return; }
    setLoading(true); setError(""); setSuccess("");
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password: pass, role: signupRole }),
      });
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "Signup failed"); setLoading(false); return;
      }
      const data = await res.json();
      localStorage.setItem('parkwise_token', data.token);
      setSuccess("Account created! Logging you in...");
      setTimeout(() => {
        const displayRole = data.user.role === 'officer' ? 'Traffic Officer'
          : data.user.role === 'manager' ? 'Operations Manager' : 'Commissioner';
        onLogin(displayRole);
      }, 800);
    } catch {
      setError("Cannot connect to server."); setLoading(false);
    }
  };

  const handleDemoLogin = async (dbRole: string, display: string) => {
    setLoading(true); setError("");
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: `${dbRole}@demo`, password: 'demo123' }),
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('parkwise_token', data.token);
      }
    } catch {}
    if (!localStorage.getItem('parkwise_token')) {
      localStorage.setItem('parkwise_token', 'demo-token');
    }
    onLogin(display);
  };

  return(
    <div className="min-h-screen flex" style={{background:"#06070f"}}>
      {/* Left panel */}
      <div className="flex-1 relative overflow-hidden hidden md:block">
        <img src="https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=900&h=1200&fit=crop&auto=format"
          alt="Smart city operations center" className="absolute inset-0 w-full h-full object-cover opacity-30"/>
        <div className="absolute inset-0" style={{background:"linear-gradient(135deg,rgba(6,7,15,0.6) 0%,rgba(0,50,80,0.4) 100%)"}}/>
        <div className="absolute inset-0 flex flex-col justify-end p-12">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5" style={{background:"linear-gradient(135deg,#00c8ff,#6366f1)"}}>
            <MapPin size={22} className="text-white"/>
          </div>
          <h2 className="text-4xl font-black font-['Rajdhani'] text-white mb-3">Bengaluru Smart City<br/>Command Center</h2>
          <p className="text-white/40 text-sm leading-relaxed max-w-sm">Real-time parking intelligence and congestion early warning system for urban traffic management.</p>
          <div className="flex gap-6 mt-8">
            {[["50+","Hotspot Zones"],["92%","AI Accuracy"],["15m","Response Time"]].map(([v,l])=>(
              <div key={l}>
                <div className="text-xl font-bold font-['Rajdhani'] text-[#00c8ff]">{v}</div>
                <div className="text-[11px] text-white/35">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Right panel */}
      <div className="w-full md:w-[420px] flex items-center justify-center p-8" style={{background:"rgba(8,10,24,0.98)"}}>
        <div className="w-full max-w-sm">
          <div className="mb-6">
            <div className="text-[10px] text-cyan-500 font-['JetBrains_Mono'] tracking-widest mb-2">PARKWISE AI • SECURE ACCESS</div>
            {/* Mode toggle */}
            <div className="flex gap-0 mb-4 p-0.5 rounded-lg" style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.06)"}}>
              {(["login","signup"] as const).map(m => (
                <button key={m} onClick={()=>{setMode(m);setError("");setSuccess("");}}
                  className="flex-1 py-1.5 rounded-md text-xs font-medium transition-all"
                  style={{
                    background: mode === m ? "rgba(0,200,255,0.15)" : "transparent",
                    color: mode === m ? "#00c8ff" : "rgba(255,255,255,0.35)",
                    border: mode === m ? "1px solid rgba(0,200,255,0.2)" : "1px solid transparent"
                  }}>
                  {m === "login" ? "Sign In" : "Sign Up"}
                </button>
              ))}
            </div>
            <h1 className="text-2xl font-bold font-['Rajdhani'] text-white">
              {mode === "login" ? "Sign In to Command Center" : "Create Your Account"}
            </h1>
            <p className="text-sm text-white/35 mt-1">
              {mode === "login" ? "Authorised personnel only" : "Register for PARKWISE AI access"}
            </p>
          </div>
          {error && (
            <div className="mb-3 p-2.5 rounded-lg text-xs text-red-400" style={{background:"rgba(255,59,59,0.1)",border:"1px solid rgba(255,59,59,0.25)"}}>
              {error}
            </div>
          )}
          {success && (
            <div className="mb-3 p-2.5 rounded-lg text-xs text-green-400" style={{background:"rgba(0,230,118,0.1)",border:"1px solid rgba(0,230,118,0.25)"}}>
              {success}
            </div>
          )}
          <div className="space-y-3 mb-5">
            {mode === "signup" && (
              <div>
                <label className="text-xs text-white/40 font-['JetBrains_Mono'] mb-1.5 block">FULL NAME</label>
                <div className="relative">
                  <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25"/>
                  <input value={name} onChange={e=>setName(e.target.value)} placeholder="Your full name"
                    className="w-full pl-9 pr-4 py-2.5 rounded-lg text-sm text-white/80 placeholder-white/20 outline-none"
                    style={{background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)"}}/>
                </div>
              </div>
            )}
            <div>
              <label className="text-xs text-white/40 font-['JetBrains_Mono'] mb-1.5 block">EMAIL ADDRESS</label>
              <div className="relative">
                <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25"/>
                <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@domain.gov.in"
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg text-sm text-white/80 placeholder-white/20 outline-none"
                  style={{background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)"}}/>
              </div>
            </div>
            <div>
              <label className="text-xs text-white/40 font-['JetBrains_Mono'] mb-1.5 block">PASSWORD</label>
              <div className="relative">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25"/>
                <input type="password" value={pass} onChange={e=>setPass(e.target.value)} placeholder="••••••••••••"
                  onKeyDown={e=>e.key==='Enter'&&(mode==="login"?handleApiLogin():handleSignup())}
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg text-sm text-white/80 placeholder-white/20 outline-none"
                  style={{background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)"}}/>
              </div>
            </div>
            {mode === "signup" && (
              <div>
                <label className="text-xs text-white/40 font-['JetBrains_Mono'] mb-1.5 block">ROLE</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[{l:"Officer",r:"officer",c:"#00e676"},{l:"Manager",r:"manager",c:"#ff8c00"},{l:"Commissioner",r:"commissioner",c:"#ff3b3b"}].map(ro=>(
                    <button key={ro.r} onClick={()=>setSignupRole(ro.r)}
                      className="py-1.5 rounded-lg text-xs font-medium transition-all"
                      style={{
                        background: signupRole === ro.r ? `${ro.c}20` : "rgba(255,255,255,0.05)",
                        border: `1px solid ${signupRole === ro.r ? `${ro.c}40` : "rgba(255,255,255,0.08)"}`,
                        color: signupRole === ro.r ? ro.c : "rgba(255,255,255,0.4)"
                      }}>
                      {ro.l}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {mode === "login" && (
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-white/40 cursor-pointer">
                  <input type="checkbox" onChange={e=>localStorage.setItem('parkwise_remember',e.target.checked?'1':'')} className="w-3.5 h-3.5"/><span>Remember me</span>
                </label>
                <span onClick={()=>alert('Contact your administrator to reset your password.')} className="text-cyan-500 cursor-pointer hover:text-cyan-400">Forgot password?</span>
              </div>
            )}
          </div>
          <button onClick={mode==="login"?handleApiLogin:handleSignup} disabled={loading}
            className="w-full py-2.5 rounded-lg font-semibold text-sm text-white mb-3 transition-all hover:opacity-90 disabled:opacity-50"
            style={{background:"linear-gradient(135deg,#00c8ff,#6366f1)"}}>
            {loading ? "Processing..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
          <div className="relative flex items-center gap-3 mb-3">
            <div className="flex-1 h-px" style={{background:"rgba(255,255,255,0.08)"}}/>
            <span className="text-[11px] text-white/25">QUICK DEMO ACCESS</span>
            <div className="flex-1 h-px" style={{background:"rgba(255,255,255,0.08)"}}/>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {roles.map(r=>(
              <button key={r.dbRole} onClick={()=>handleDemoLogin(r.dbRole, r.display)}
                disabled={loading}
                className="py-2 rounded-lg text-xs font-medium transition-all hover:scale-105 disabled:opacity-50"
                style={{background:r.color+"15",border:`1px solid ${r.color}30`,color:r.color}}>
                {r.label}
              </button>
            ))}
          </div>
          <p className="text-center text-[10px] text-white/20 mt-6">
            Authorised by BBMP Smart City & Bengaluru Traffic Police
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── SCREEN 3: EXECUTIVE DASHBOARD ───────────────────────────
function ExecDashboard(){
  const { theme, navigateTo } = useApp();
  const isDark = theme === 'dark';
  const { data: overviewStats } = useOverview();
  const { data: alertsData = ALERTS } = useAlerts();
  const { data: zones = ZONES } = useZones();
  const weeklyData = overviewStats?.weeklyData || WEEKLY_DATA;
  const econData = overviewStats?.economicData || ECON_DATA;
  const totalV=useCounter(overviewStats?.totalViolations || 5837,1800);
  const activeHS=useCounter(overviewStats?.activeHotspots || 53,1400,200);
  const critZ=useCounter(overviewStats?.criticalZones || 7,1200,400);
  const avgPCII=useCounter(overviewStats?.avgPCII || 67,1600,300);
  const econLoss=useCounter(overviewStats?.avgCongestionImpact || 42,1500,100);
  const forecastR=useCounter(zones.filter(z => (z.forecastRisk || z.riskProbability || 0) > 80).length || 12,1300,500);
  const [selZ,setSelZ]=useState<typeof ZONES[0]|null>(null);
  return(
    <div className="flex flex-col h-full overflow-auto p-4 gap-4" style={{scrollbarWidth:"none",background: isDark ? "#06070f" : "#f5f5f8"}}>
      {/* KPI row */}
      <div className="grid grid-cols-6 gap-3">
        <KPICard label="Total Violations" value={totalV.toLocaleString("en-IN")} sub="Today, all zones" Icon={AlertTriangle} color="#ff3b3b" delta={8}/>
        <KPICard label="Active Hotspots" value={String(activeHS)} sub="50+ threshold zones" Icon={MapPin} color="#ff8c00" delta={3}/>
        <KPICard label="Critical Zones" value={String(critZ)} sub="PCII > 80 today" Icon={Zap} color="#ff3b3b" delta={2}/>
        <KPICard label="Average PCII" value={String(avgPCII)} sub="Across all zones" Icon={BarChart2} color="#f5c518" delta={5}/>
        <KPICard label="Congestion Level" value={`${econLoss}%`} sub="Daily average congestion index" Icon={Activity} color="#ff8c00" delta={11}/>
        <KPICard label="Forecast Risk Zones" value={String(forecastR)} sub="High risk — next 24h" Icon={Brain} color="#2979ff"/>
      </div>
      {/* Map + Alerts row */}
      <div className="flex gap-4" style={{minHeight:400}}>
        <Glass className="flex-1 overflow-hidden relative">
          <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
            <div className="px-3 py-1 rounded-full text-[10px] font-['JetBrains_Mono'] text-white/60" style={{background:"rgba(0,0,0,0.6)",backdropFilter:"blur(8px)"}}>
              🗺 Bengaluru Hotspot Map • Live
            </div>
          </div>
          <GisMap compact onZoneClick={(z)=>{ setSelZ(z); navigateTo('hotspot', z); }}/>
        </Glass>
        <div className="flex flex-col gap-4" style={{width:280}}>
          <Glass className="p-4 flex-1 flex flex-col">
            <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">Recent Alerts</div>
            <div className="space-y-2 flex-1 overflow-y-auto" style={{scrollbarWidth:"none"}}>
              {alertsData.map(a=>(
                <div key={a.id} className="flex items-start gap-2.5 p-2 rounded-lg transition-colors" style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.04)"}}>
                  <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={{background:SC[a.sev].bg}}>
                    <AlertCircle size={10} style={{color:SC[a.sev].color}}/>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-white/70 truncate">{a.zone}</div>
                    <div className="text-[10px] text-white/35 leading-tight mt-0.5">{a.msg}</div>
                    <div className="text-[9px] text-white/20 mt-1 font-['JetBrains_Mono']">{a.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </Glass>
        </div>
      </div>
      {/* Bottom row */}
      <div className="flex gap-4">
        {/* Zone table */}
        <Glass className="flex-1 p-4">
          <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">Top Critical Zones</div>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left" style={{borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
                {["Zone","PCII","Severity","Violations","Congestion Impact","Peak"].map(h=>(
                  <th key={h} className="pb-2 font-['JetBrains_Mono'] text-[10px] text-white/30 font-medium pr-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {zones.slice(0,8).map(z=>(
                <tr key={z.id} onClick={()=>navigateTo('hotspot',z)} className="border-b hover:bg-white/[0.02] cursor-pointer transition-colors" style={{borderColor:"rgba(255,255,255,0.03)"}}>
                  <td className="py-2 pr-3 text-white/70 font-medium">{z.short}</td>
                  <td className="pr-3 font-['JetBrains_Mono'] font-bold" style={{color:SC[z.sev].color}}>{z.pcii}</td>
                  <td className="pr-3"><Badge sev={z.sev}/></td>
                  <td className="pr-3 text-white/50 font-['JetBrains_Mono']">{z.violations.toLocaleString()}</td>
                  <td className="pr-3 text-white/50 font-['JetBrains_Mono']">{fmtINR(z.congestionImpact)}</td>
                  <td className="text-white/35 font-['JetBrains_Mono'] text-[10px]">{z.peakHour}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Glass>
        {/* Economic chart */}
        <Glass className="p-4" style={{width:340}}>
          <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">Congestion Impact Trend (%)</div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={econData} margin={{top:5,right:5,left:0,bottom:0}}>
              <defs>
                <linearGradient id="econGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff8c00" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#ff8c00" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="d" tick={{fontSize:9,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} tickLine={false} axisLine={false}/>
              <YAxis tick={{fontSize:9,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} tickLine={false} axisLine={false} tickFormatter={v=>`${v}%`}/>
              <Tooltip content={<CTip/>}/>
              <Area type="monotone" dataKey="loss" name="Actual Congestion" stroke="#ff8c00" strokeWidth={2} fill="url(#econGrad)"/>
              <Line type="monotone" dataKey="proj" name="Projected" stroke="#2979ff" strokeWidth={1.5} strokeDasharray="4 3" dot={false}/>
            </AreaChart>
          </ResponsiveContainer>
        </Glass>
      </div>
    </div>
  );
}

// ─── SCREEN 4: HOTSPOT INTELLIGENCE ──────────────────────────
function HotspotIntelligence(){
  const { data: hotspots = ZONES } = useHotspots();
  const [sel,setSel]=useState<typeof ZONES[0]|null>(hotspots[0]);
  const [layer,setLayer]=useState("heatmap");
  const layers=["heatmap","clusters","severity","forecast"];

  useEffect(() => {
    if (hotspots && hotspots.length > 0) {
      if (!sel || !hotspots.find(h => h.id === sel.id)) {
        setSel(hotspots[0]);
      }
    }
  }, [hotspots]);

  return(
    <div className="flex h-full overflow-hidden">
      {/* Map area */}
      <div className="flex-1 relative overflow-hidden">
        <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
          <Glass className="px-3 py-1.5 flex items-center gap-2">
            <span className="text-[10px] font-['JetBrains_Mono'] text-white/40">LAYER:</span>
            {layers.map(l=>(
              <button key={l} onClick={()=>setLayer(l)}
                className="text-[10px] font-['JetBrains_Mono'] px-2 py-0.5 rounded capitalize transition-colors"
                style={{background:layer===l?"rgba(0,200,255,0.15)":"transparent",color:layer===l?"#00c8ff":"rgba(255,255,255,0.35)"}}>
                {l}
              </button>
            ))}
          </Glass>
        </div>
        <GisMap compact onZoneClick={setSel}/>
      </div>
      {/* Intelligence panel */}
      <div className="overflow-y-auto" style={{width:340,background:"rgba(6,7,15,0.98)",borderLeft:"1px solid rgba(255,255,255,0.06)",scrollbarWidth:"none"}}>
        {/* Zone selector list */}
        <div className="p-3 border-b" style={{borderColor:"rgba(255,255,255,0.055)"}}>
          <div className="text-[10px] font-['JetBrains_Mono'] text-white/30 uppercase tracking-widest mb-2">Zone List</div>
          <div className="space-y-1 max-h-52 overflow-y-auto" style={{scrollbarWidth:"none"}}>
            {hotspots.map(z=>(
              <button key={z.id} onClick={()=>setSel(z)}
                className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left transition-all"
                style={{background:sel?.id===z.id?"rgba(0,200,255,0.08)":"transparent",border:`1px solid ${sel?.id===z.id?"rgba(0,200,255,0.15)":"transparent"}`}}>
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{background:SC[z.sev].color}}/>
                <span className="text-[11px] text-white/60 truncate">{z.name}</span>
                <span className="ml-auto text-[10px] font-['JetBrains_Mono'] font-bold" style={{color:SC[z.sev].color}}>{z.pcii}</span>
              </button>
            ))}
          </div>
        </div>
        {/* Selected zone details */}
        {sel&&(
          <div className="p-4 space-y-4">
            <div>
              <div className="flex items-start justify-between mb-1">
                <h3 className="text-base font-bold font-['Rajdhani'] text-white leading-tight">{sel.name}</h3>
                <Badge sev={sel.sev}/>
              </div>
              <div className="text-[10px] text-white/30 font-['JetBrains_Mono']">{sel.zone}</div>
            </div>
            {/* PCII Gauge */}
            <div className="p-3 rounded-xl" style={{background:SC[sel.sev].bg,border:`1px solid ${SC[sel.sev].border}`}}>
              <div className="text-[10px] font-['JetBrains_Mono'] text-white/40 mb-2">PCII SCORE</div>
              <div className="text-4xl font-black font-['Rajdhani']" style={{color:SC[sel.sev].color}}>{sel.pcii}</div>
              <div className="mt-2 rounded-full overflow-hidden" style={{height:6,background:"rgba(255,255,255,0.08)"}}>
                <div className="h-full rounded-full transition-all" style={{width:`${sel.pcii}%`,background:`linear-gradient(90deg,${SC[sel.sev].color}88,${SC[sel.sev].color})`}}/>
              </div>
              <div className="text-[10px] text-white/30 mt-1">Parking-to-Congestion Impact Index</div>
            </div>
            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-2">
              {[
                {label:"Violations Today",val:sel.violations.toLocaleString()},
                {label:"Congestion Impact",val:fmtINR(sel.congestionImpact)},
                {label:"Peak Hour",val:sel.peakHour},
                {label:"Forecast Risk",val:`${sel.forecastRisk}%`},
              ].map(s=>(
                <div key={s.label} className="p-2.5 rounded-lg" style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.06)"}}>
                  <div className="text-[9px] font-['JetBrains_Mono'] text-white/30 mb-1">{s.label}</div>
                  <div className="text-sm font-bold font-['Rajdhani'] text-white">{s.val}</div>
                </div>
              ))}
            </div>
            {/* Trend */}
            <div>
              <div className="text-[10px] font-['JetBrains_Mono'] text-white/30 mb-2">7-DAY PCII TREND</div>
              <ResponsiveContainer width="100%" height={80}>
                <AreaChart data={sel.trend.map((v,i)=>({d:`D${i+1}`,v}))}>
                  <defs>
                    <linearGradient id="trendG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={SC[sel.sev].color} stopOpacity={0.4}/>
                      <stop offset="95%" stopColor={SC[sel.sev].color} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="v" stroke={SC[sel.sev].color} strokeWidth={2} fill="url(#trendG)" dot={false}/>
                  <Tooltip content={<CTip/>}/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {/* Action */}
            <div className="p-3 rounded-xl" style={{background:"rgba(0,200,255,0.07)",border:"1px solid rgba(0,200,255,0.15)"}}>
              <div className="text-[9px] font-['JetBrains_Mono'] text-cyan-400 mb-1 flex items-center gap-1"><Target size={10}/>RECOMMENDED ACTION</div>
              <div className="text-xs text-white/60 leading-relaxed">{sel.action}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── SCREEN 5: TEMPORAL ANALYSIS ─────────────────────────────
// ─── SCREEN 5: TEMPORAL ANALYSIS ─────────────────────────────
function TemporalAnalysis(){
  const { data: junctions = [] } = useTemporalJunctions();
  const [selectedJunc, setSelectedJunc] = useState("");

  useEffect(() => {
    if (junctions.length > 0 && !selectedJunc) {
      setSelectedJunc(junctions[0]);
    }
  }, [junctions, selectedJunc]);

  const { data: temporal } = useTemporalData(selectedJunc);
  const weeklyData=temporal?.weekly || WEEKLY_DATA;
  const temporalData=temporal?.heatmap || TEMPORAL;

  const { data: juncHistory = { history: [], forecast: [] } } = useTemporalJunctionHistory(selectedJunc);
  const { history = [], forecast = [] } = juncHistory;

  // Build chart data: last 30 days history + 7 days forecast
  const historySubset = history.slice(-30);
  const chartData = [
    ...historySubset.map((h: any) => ({
      date: h.date,
      violations: parseFloat(h.violations),
      pcii: parseFloat(h.pcii),
    })),
    ...forecast.map((f: any) => ({
      date: f.date,
      forecastViolations: parseFloat(f.violations),
      forecastPcii: parseFloat(f.pcii),
    }))
  ];

  // Connect actual and forecast lines in Recharts
  if (chartData.length > 0 && historySubset.length > 0 && forecast.length > 0) {
    const lastActualIndex = historySubset.length - 1;
    chartData[lastActualIndex].forecastViolations = chartData[lastActualIndex].violations;
    chartData[lastActualIndex].forecastPcii = chartData[lastActualIndex].pcii;
  }

  const latestHistory = history.length > 0 ? history[history.length - 1] : null;
  const latestViolations = latestHistory ? parseInt(latestHistory.violations) : 0;
  const latestPcii = latestHistory ? parseFloat(latestHistory.pcii) : 0;
  
  const peakForecastPcii = forecast.length > 0 ? Math.max(...forecast.map((f: any) => parseFloat(f.pcii) || 0)) : 0;
  const peakForecastViolations = forecast.length > 0 ? Math.max(...forecast.map((f: any) => parseInt(f.violations) || 0)) : 0;

  const insights = [
    {
      Icon: Siren,
      color: latestPcii >= 75 ? "#ff3b3b" : latestPcii >= 50 ? "#ff8c00" : "#00e676",
      title: "Latest PCII Status",
      val: latestHistory ? `${latestPcii.toFixed(1)}% Congestion` : "N/A",
      desc: `Risk Level: ${latestHistory?.risk_level || 'Low'}`
    },
    {
      Icon: Clock,
      color: "#00c8ff",
      title: "Latest Violations Count",
      val: latestHistory ? `${latestViolations} Violations` : "N/A",
      desc: `Recorded on ${latestHistory ? new Date(latestHistory.date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}) : 'N/A'}`
    },
    {
      Icon: Brain,
      color: "#6366f1",
      title: "7-Day Projected Peak",
      val: forecast.length > 0 ? `${peakForecastPcii.toFixed(1)}% PCII / ${peakForecastViolations} Viol` : "N/A",
      desc: "Powered by ParkWise ML forecasting microservice"
    }
  ];

  return(
    <div className="h-full overflow-auto p-4 space-y-4" style={{scrollbarWidth:"none"}}>
      {/* Dropdown controls bar */}
      <Glass className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold font-['Rajdhani'] text-white">Junction Violation Timeline & Forecasting</h2>
          <p className="text-[11px] text-white/40">Select a city junction to inspect temporal records and ML predictions</p>
        </div>
        <div className="relative">
          <select
            value={selectedJunc}
            onChange={(e) => setSelectedJunc(e.target.value)}
            className="appearance-none bg-white/[0.05] border border-white/[0.1] text-white rounded-lg px-4 py-2 pr-10 text-xs font-['JetBrains_Mono'] focus:outline-none focus:border-[#00c8ff] cursor-pointer"
            style={{ minWidth: "260px" }}
          >
            {junctions.map((j: string) => (
              <option key={j} value={j} className="bg-[#0b0e1e] text-white">
                {j}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
        </div>
      </Glass>

      {/* Insights */}
      <div className="grid grid-cols-3 gap-3">
        {insights.map(c=>(
          <Glass key={c.title} className="p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:`${c.color}15`}}>
              <c.Icon size={18} style={{color:c.color}}/>
            </div>
            <div>
              <div className="text-[10px] text-white/35 font-['JetBrains_Mono'] mb-1">{c.title}</div>
              <div className="text-base font-bold font-['Rajdhani'] text-white">{c.val}</div>
              <div className="text-[11px] text-white/40 mt-0.5">{c.desc}</div>
            </div>
          </Glass>
        ))}
      </div>
      {/* Heatmap */}
      <Glass className="p-4">
        <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-4">Violation Heatmap — Hour × Day of Week</div>
        <div className="overflow-x-auto">
          <div className="min-w-max">
            {/* Hour labels */}
            <div className="flex ml-20 mb-1">
              {Array.from({length:24},(_,h)=>(
                <div key={h} className="w-8 text-center text-[8px] font-['JetBrains_Mono'] text-white/25"
                  style={{minWidth:28}}>
                  {h%4===0?String(h).padStart(2,"0"):""}
                </div>
              ))}
            </div>
            {temporalData.map((row: any, di: number)=>(
              <div key={row.date || di} className="flex items-center mb-1">
                <div className="w-20 text-[10px] font-['JetBrains_Mono'] text-white/40 pr-2 text-right">{row.day || row.date}</div>
                {(row.hours || TEMPORAL[di] || []).map((val: any, h: number)=>(
                  <div key={h} title={`${row.day || row.date} ${String(h).padStart(2, '0')}:00 — ${val}%`}
                    className="rounded-sm transition-opacity hover:opacity-80 cursor-default"
                    style={{minWidth:26,height:22,background:heatColor(val),opacity:Math.max(0.15,val/100),margin:"0 1px"}}/>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3 mt-3">
          <span className="text-[10px] text-white/25">Low</span>
          {[10,30,50,70,90].map(v=>(
            <div key={v} className="w-5 h-3 rounded-sm" style={{background:heatColor(v)}}/>
          ))}
          <span className="text-[10px] text-white/25">High</span>
        </div>
      </Glass>
      {/* Charts row */}
      <div className="grid grid-cols-2 gap-4">
        <Glass className="p-4">
          <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">Weekly Violation Pattern</div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="day" tick={{fontSize:10,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fontSize:9,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false}/>
              <Tooltip content={<CTip/>}/>
              <Bar dataKey="violations" name="Violations" radius={[3,3,0,0]}>
                {weeklyData.map((_,i)=>(
                  <Cell key={i} fill={i===4||i===5?"#ff3b3b":"#00c8ff"} opacity={i===4||i===5?0.9:0.5}/>
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Glass>
        <Glass className="p-4">
          <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">Junction Trend & 7-Day ML Forecast</div>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="date" tick={{fontSize:9,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false} tickFormatter={d => {
                try {
                  const parts = d.split('-');
                  return `${parts[1]}/${parts[2]}`; // MM/DD
                } catch {
                  return d;
                }
              }}/>
              <YAxis yAxisId="left" tick={{fontSize:9,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" tick={{fontSize:9,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`}/>
              <Tooltip content={<CTip/>}/>
              <Line yAxisId="left" type="monotone" dataKey="violations" name="Actual Violations" stroke="#00c8ff" strokeWidth={2} dot={false}/>
              <Line yAxisId="left" type="monotone" dataKey="forecastViolations" name="Forecast Violations" stroke="#6366f1" strokeWidth={2} strokeDasharray="5 5" dot={false}/>
              <Line yAxisId="right" type="monotone" dataKey="pcii" name="Actual PCII (%)" stroke="#ff8c00" strokeWidth={1.5} dot={false}/>
              <Line yAxisId="right" type="monotone" dataKey="forecastPcii" name="Forecast PCII (%)" stroke="#ec4899" strokeWidth={1.5} strokeDasharray="5 5" dot={false}/>
            </LineChart>
          </ResponsiveContainer>
        </Glass>
      </div>
    </div>
  );
}

// ─── SCREEN 6: ZONE INTELLIGENCE ─────────────────────────────
function ZoneIntelligence(){
  const { data: zones = ZONES } = useZones();
  const { selectedZone, setSelectedZone } = useApp();
  const [q,setQ]=useState("");
  const [sel,setSel]=useState<typeof ZONES[0]|null>(selectedZone);
  const filtered=zones.filter(z=>z.name.toLowerCase().includes(q.toLowerCase())||z.zone.toLowerCase().includes(q.toLowerCase()));
  useEffect(()=>{if(selectedZone){setSel(selectedZone);setSelectedZone(null);}},[selectedZone]);
  return(
    <div className="flex h-full overflow-hidden">
      <div className="flex-1 flex flex-col p-4 overflow-hidden">
        <div className="flex items-center gap-3 mb-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30"/>
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search zones..."
              className="w-full pl-9 pr-4 py-2 text-sm text-white/70 placeholder-white/20 rounded-lg outline-none"
              style={{background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.08)"}}/>
          </div>
          <Glass className="px-3 py-2 text-[11px] text-white/40 font-['JetBrains_Mono']">{filtered.length} zones</Glass>
        </div>
        <Glass className="flex-1 overflow-hidden flex flex-col">
          <div className="overflow-auto" style={{scrollbarWidth:"none"}}>
            <table className="w-full text-xs">
              <thead className="sticky top-0" style={{background:"rgba(13,16,34,0.95)"}}>
                <tr style={{borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
                  {["Zone","Area","PCII","Severity","Violations","Congestion Impact","Peak Hour","Forecast Risk","Growth"].map(h=>(
                    <th key={h} className="px-3 py-2.5 text-left font-['JetBrains_Mono'] text-[10px] text-white/30 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(z=>(
                  <tr key={z.id} onClick={()=>setSel(z)}
                    className="border-b cursor-pointer transition-colors hover:bg-white/[0.025]"
                    style={{borderColor:"rgba(255,255,255,0.03)",background:sel?.id===z.id?"rgba(0,200,255,0.04)":""}}>
                    <td className="px-3 py-2.5 text-white/75 font-medium whitespace-nowrap">{z.name}</td>
                    <td className="px-3 py-2.5 text-white/35 whitespace-nowrap text-[10px]">{z.zone}</td>
                    <td className="px-3 py-2.5 font-['JetBrains_Mono'] font-bold" style={{color:SC[z.sev].color}}>{z.pcii}</td>
                    <td className="px-3 py-2.5"><Badge sev={z.sev}/></td>
                    <td className="px-3 py-2.5 font-['JetBrains_Mono'] text-white/50">{z.violations.toLocaleString()}</td>
                    <td className="px-3 py-2.5 font-['JetBrains_Mono'] text-white/50">{fmtINR(z.congestionImpact)}</td>
                    <td className="px-3 py-2.5 text-white/35 text-[10px] font-['JetBrains_Mono']">{z.peakHour}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <div className="h-1.5 rounded-full" style={{width:40,background:"rgba(255,255,255,0.08)"}}>
                          <div className="h-full rounded-full" style={{width:`${z.forecastRisk}%`,background:riskColor(z.forecastRisk)}}/>
                        </div>
                        <span className="font-['JetBrains_Mono'] text-[10px]" style={{color:riskColor(z.forecastRisk)}}>{z.forecastRisk}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`text-[11px] flex items-center gap-1 ${z.growth>=0?"text-red-400":"text-green-400"}`}>
                        {z.growth>=0?<ArrowUp size={10}/>:<ArrowDown size={10}/>}{Math.abs(z.growth)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Glass>
      </div>
      {/* Side panel */}
      {sel&&(
        <div className="overflow-y-auto p-4 space-y-4" style={{width:300,borderLeft:"1px solid rgba(255,255,255,0.06)",scrollbarWidth:"none"}}>
          <div className="flex items-start justify-between">
            <div>
              <div className="text-sm font-bold font-['Rajdhani'] text-white">{sel.name}</div>
              <div className="text-[10px] text-white/30 font-['JetBrains_Mono'] mt-0.5">{sel.zone}</div>
            </div>
            <button onClick={()=>setSel(null)} className="text-white/25 hover:text-white/60"><X size={14}/></button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[{l:"PCII Score",v:sel.pcii,c:SC[sel.sev].color},{l:"Violations",v:sel.violations.toLocaleString(),c:"#dde3f0"},
              {l:"Congestion Impact",v:fmtINR(sel.congestionImpact),c:"#ff8c00"},{l:"Forecast",v:`${sel.forecastRisk}%`,c:riskColor(sel.forecastRisk)}].map(s=>(
              <div key={s.l} className="p-2.5 rounded-lg" style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.06)"}}>
                <div className="text-[9px] text-white/30 font-['JetBrains_Mono'] mb-1">{s.l}</div>
                <div className="text-sm font-bold font-['Rajdhani']" style={{color:s.c}}>{s.v}</div>
              </div>
            ))}
          </div>
          <div>
            <div className="text-[10px] font-['JetBrains_Mono'] text-white/30 mb-2">TREND</div>
            <ResponsiveContainer width="100%" height={90}>
              <AreaChart data={sel.trend.map((v,i)=>({d:`D${i+1}`,v}))}>
                <defs>
                  <linearGradient id="zpg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={SC[sel.sev].color} stopOpacity={0.4}/>
                    <stop offset="95%" stopColor={SC[sel.sev].color} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="v" stroke={SC[sel.sev].color} strokeWidth={2} fill="url(#zpg)" dot={false}/>
                <Tooltip content={<CTip/>}/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="p-3 rounded-xl text-xs text-white/50 leading-relaxed" style={{background:"rgba(0,200,255,0.06)",border:"1px solid rgba(0,200,255,0.12)"}}>
            <div className="text-[9px] text-cyan-400 font-['JetBrains_Mono'] mb-1">RECOMMENDED ACTION</div>
            {sel.action}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── SCREEN 7: EMERGING HOTSPOTS ─────────────────────────────
function EmergingHotspots(){
  const { data: emergingData = [] } = useEmergingHotspots();
  return(
    <div className="h-full overflow-auto p-4" style={{scrollbarWidth:"none"}}>
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg" style={{background:"rgba(245,197,24,0.1)"}}>
          <TrendingUp size={16} className="text-yellow-400"/>
        </div>
        <div>
          <div className="text-sm font-bold text-white font-['Rajdhani']">Emerging Threat Zones</div>
          <div className="text-[11px] text-white/35">{emergingData.length} zones showing accelerated growth — immediate attention recommended</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {emergingData.filter(z=>z.growthPercent>0).sort((a,b)=>b.growthPercent-a.growthPercent).map(z=>(
          <Glass key={z.id} className="p-4 hover:border-white/10 transition-all">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-sm font-bold font-['Rajdhani'] text-white">{z.short}</div>
                <div className="text-[10px] text-white/30 font-['JetBrains_Mono']">{z.zone}</div>
              </div>
              <Badge sev={z.sev}/>
            </div>
            {/* Growth indicator */}
            <div className="flex items-center gap-2 mb-3 p-2.5 rounded-lg" style={{background:SC[z.sev].bg,border:`1px solid ${SC[z.sev].border}`}}>
              <ArrowUp size={16} style={{color:SC[z.sev].color}}/>
              <span className="text-xl font-black font-['Rajdhani']" style={{color:SC[z.sev].color}}>+{z.growthPercent}%</span>
              <span className="text-[10px] text-white/40 ml-auto">WoW growth</span>
            </div>
            {/* Mini trend */}
            <ResponsiveContainer width="100%" height={55}>
              <AreaChart data={z.trend.map((v,i)=>({d:i,v}))}>
                <defs>
                  <linearGradient id={`eg${z.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={SC[z.sev].color} stopOpacity={0.35}/>
                    <stop offset="95%" stopColor={SC[z.sev].color} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="v" stroke={SC[z.sev].color} strokeWidth={2} fill={`url(#eg${z.id})`} dot={false}/>
              </AreaChart>
            </ResponsiveContainer>
            <div className="flex justify-between mt-2 text-[10px] text-white/30 font-['JetBrains_Mono']">
              <span>PCII: <span style={{color:SC[z.sev].color}}>{z.pcii}</span></span>
              <span>Forecast: <span style={{color:riskColor(z.forecastRisk)}}>{z.forecastRisk}%</span></span>
            </div>
          </Glass>
        ))}
      </div>
    </div>
  );
}

// ─── SCREEN 8: SPILLOVER ANALYSIS ────────────────────────────
function SpilloverAnalysis(){
  const { data: spillover } = useSpillover();
  const nodesData = spillover?.nodes || SPILLOVER_NODES;
  const edgesData = spillover?.edges || SPILLOVER_EDGES;
  const [selNode,setSelNode]=useState<typeof SPILLOVER_NODES[0]|null>(null);
  const nodeMap=Object.fromEntries(nodesData.map(n=>[n.id,n]));
  return(
    <div className="flex h-full overflow-hidden">
      <div className="flex-1 relative" style={{background:"radial-gradient(ellipse at 50% 50%,#0a0e20 0%,#04050d 100%)"}}>
        <div className="absolute top-3 left-3 z-10">
          <Glass className="px-3 py-2">
            <div className="text-[10px] font-['JetBrains_Mono'] text-white/40 mb-1">SPILLOVER NETWORK</div>
            <div className="text-xs text-white/60">Click nodes to inspect influence paths</div>
          </Glass>
        </div>
        <GisMap compact onZoneClick={(n) => {
          const fullNode = nodesData.find((node: any) => node.id === n.id);
          if (fullNode) {
            setSelNode(fullNode);
          } else {
            setSelNode(n);
          }
        }} initialLayers={["spillover", "roads"]}/>
      </div>
      {/* Panel */}
      <div className="flex flex-col p-4 overflow-y-auto space-y-3" style={{width:300,borderLeft:"1px solid rgba(255,255,255,0.06)",scrollbarWidth:"none"}}>
        <div className="text-[10px] font-['JetBrains_Mono'] text-white/30 uppercase tracking-widest">Primary Sources</div>
        {nodesData.filter(n=>n.sev==="critical"||n.sev==="high").map(n=>(
          <Glass key={n.id} className={`p-3 cursor-pointer transition-all hover:border-white/10 ${selNode?.id===n.id?"border-[#00c8ff]/20":""}`} onClick={()=>setSelNode(n)}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-medium text-white/70">{n.label}</span>
              <Badge sev={n.sev}/>
            </div>
            <div className="flex items-center gap-4 text-[10px] font-['JetBrains_Mono']">
              <span className="text-white/30">Influence: <span style={{color:SC[n.sev].color}}>{n.influence}</span></span>
              <span className="text-white/30">{n.type}</span>
            </div>
            <div className="mt-2 h-1 rounded-full" style={{background:"rgba(255,255,255,0.06)"}}>
              <div className="h-full rounded-full" style={{width:`${n.influence}%`,background:SC[n.sev].color}}/>
            </div>
          </Glass>
        ))}
        {selNode&&(
          <>
            <div className="text-[10px] font-['JetBrains_Mono'] text-white/30 uppercase tracking-widest mt-2">Selected: {selNode.label}</div>
            <Glass className="p-3">
              <div className="text-[10px] text-white/30 mb-2 font-['JetBrains_Mono']">OUTGOING INFLUENCE PATHS</div>
              {edgesData.filter(e=>e.s===selNode.id).map((e,i)=>{
                const t=nodeMap[e.t];
                return t?(
                  <div key={i} className="flex items-center justify-between py-1.5 border-b text-[11px]" style={{borderColor:"rgba(255,255,255,0.05)"}}>
                    <span className="text-white/50">→ {t.label}</span>
                    <span className="font-['JetBrains_Mono'] font-bold" style={{color:riskColor(e.str*100)}}>{Math.round(e.str*100)}%</span>
                  </div>
                ):null;
              })}
            </Glass>
          </>
        )}
      </div>
    </div>
  );
}

// ─── SCREEN 9: FORECAST CENTER ────────────────────────────────
function ForecastCenter(){
  const { data: forecastData } = useForecasts();
  const forecast7Day = forecastData?.daily?.length ? forecastData.daily : FORECAST_7DAY;
  const zonesForecast = forecastData?.zoneForecasts?.length ? forecastData.zoneForecasts : ZONES;
  const h24 = (forecastData?.hourlyData?.length ? forecastData.hourlyData : HOURLY_DATA).map((d: any)=>({...d, v: d.v ?? d.violations, risk:Math.floor((d.v ?? d.violations)*1.1)}));
  const [view,setView]=useState<"7day"|"24h"|"timeslots">("7day");

  const { data: junctions = [] } = useTemporalJunctions();
  const [selectedJunc, setSelectedJunc] = useState("");
  useEffect(() => {
    if (junctions.length > 0 && !selectedJunc) {
      setSelectedJunc(junctions[0]);
    }
  }, [junctions, selectedJunc]);
  const { data: timeslotData = [] } = useTimeslotForecast(selectedJunc);

  const timeslots = ["12-3 AM", "3-6 AM", "6-9 AM", "9-12 AM", "12-3 PM", "3-6 PM", "6-9 PM", "9-12 PM"];
  const uniqueDates = Array.from(new Set(timeslotData.map((d: any) => d.date))).sort();

  const riskCounts = { Low: 0, Medium: 0, High: 0, Critical: 0 } as Record<string, number>;
  timeslotData.forEach((d: any) => {
    if (riskCounts[d.label] !== undefined) {
      riskCounts[d.label]++;
    } else {
      riskCounts.Low++;
    }
  });
  const pieData = Object.entries(riskCounts).map(([name, value]) => ({ name, value }));

  const labelColors = {
    Low: "#00e676",
    Medium: "#f5c518",
    High: "#ff8c00",
    Critical: "#ff3b3b",
  } as Record<string, string>;

  const averagePCIIBySlot = timeslots.map(slot => {
    const slotRows = timeslotData.filter((d: any) => d.timeSlot === slot);
    const avgPCII = slotRows.length > 0
      ? slotRows.reduce((sum: number, r: any) => sum + (parseFloat(r.pcii) || 0), 0) / slotRows.length
      : 0;
    return {
      slot,
      pcii: Math.round(avgPCII),
    };
  });

  return(
    <div className="h-full overflow-auto p-4 space-y-4" style={{scrollbarWidth:"none"}}>
      {/* Toggle */}
      <div className="flex items-center gap-2">
        {(["7day","24h","timeslots"] as const).map(v=>(
          <button key={v} onClick={()=>setView(v)}
            className="px-4 py-1.5 rounded-lg text-xs font-['JetBrains_Mono'] font-medium transition-all"
            style={{background:view===v?"rgba(0,200,255,0.12)":"transparent",border:`1px solid ${view===v?"rgba(0,200,255,0.25)":"rgba(255,255,255,0.08)"}`,color:view===v?"#00c8ff":"rgba(255,255,255,0.35)"}}>
            {v==="7day" ? "7-Day Forecast" : v==="24h" ? "24-Hour Forecast" : "Timeslot Forecast Grid"}
          </button>
        ))}
      </div>
      {view==="timeslots"?(
        <>
          <Glass className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold font-['Rajdhani'] text-white">7-Day Timeslot Risk Predictions</h3>
              <p className="text-[10px] text-white/40">Select a junction to display 8-timeslot daily PCII risk classifications</p>
            </div>
            <div className="relative">
              <select
                value={selectedJunc}
                onChange={(e) => setSelectedJunc(e.target.value)}
                className="appearance-none bg-white/[0.05] border border-white/[0.1] text-white rounded-lg px-4 py-2 pr-10 text-xs font-['JetBrains_Mono'] focus:outline-none focus:border-[#00c8ff] cursor-pointer"
                style={{ minWidth: "260px" }}
              >
                {junctions.map((j: string) => (
                  <option key={j} value={j} className="bg-[#0b0e1e] text-white">
                    {j}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
            </div>
          </Glass>

          {/* Grid view */}
          <Glass className="p-4">
            <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-4">Timeslot Risk Grid — Date × Time of Day</div>
            <div className="overflow-x-auto">
              <div className="min-w-max">
                {/* Header slots */}
                <div className="flex ml-24 mb-2">
                  {timeslots.map((slot) => (
                    <div key={slot} className="w-24 text-center text-[10px] font-['JetBrains_Mono'] text-white/30" style={{ minWidth: 90 }}>
                      {slot}
                    </div>
                  ))}
                </div>
                {/* Date rows */}
                {uniqueDates.map((date: any) => {
                  const dt = new Date(date);
                  const dowStr = dt.toLocaleDateString('en-US', { weekday: 'short' });
                  const dateLabel = `${dt.getMonth() + 1}/${dt.getDate()} (${dowStr})`;
                  return (
                    <div key={date} className="flex items-center mb-1.5">
                      <div className="w-24 text-[10px] font-['JetBrains_Mono'] text-white/40 pr-3 text-right">{dateLabel}</div>
                      {timeslots.map((slot) => {
                        const slotData = timeslotData.find((d: any) => d.date === date && d.timeSlot === slot);
                        const pcii = slotData ? slotData.pcii : 0;
                        const label = slotData ? slotData.label : 'Low';
                        const color = labelColors[label as keyof typeof labelColors] || '#00e676';
                        return (
                          <div
                            key={slot}
                            title={`${dateLabel} ${slot} — PCII: ${pcii}%, Risk: ${label}`}
                            className="h-10 rounded flex flex-col justify-center items-center gap-0.5 transition-all hover:scale-102 cursor-default border"
                            style={{
                              minWidth: 90,
                              background: `rgba(${label === 'Critical' ? '255,59,59' : label === 'High' ? '255,140,0' : label === 'Medium' ? '245,197,24' : '0,230,118'}, 0.08)`,
                              borderColor: `${color}25`,
                              margin: "0 2px"
                            }}
                          >
                            <span className="text-[11px] font-['Rajdhani'] font-black" style={{ color }}>{pcii}%</span>
                            <span className="text-[8px] font-['JetBrains_Mono'] font-medium uppercase opacity-50" style={{ color }}>{label}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-4 mt-4 ml-24">
              {Object.entries(labelColors).map(([lvl, color]) => (
                <div key={lvl} className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded" style={{ background: `${color}15`, border: `1px solid ${color}35` }} />
                  <span className="text-[10px] font-['JetBrains_Mono'] text-white/50">{lvl}</span>
                </div>
              ))}
            </div>
          </Glass>

          {/* Charts Row */}
          <div className="grid grid-cols-2 gap-4">
            <Glass className="p-4">
              <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">Risk Level Distribution</div>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={labelColors[entry.name as keyof typeof labelColors] || '#00e676'} />
                    ))}
                  </Pie>
                  <Tooltip content={<CTip/>}/>
                  <Legend verticalAlign="bottom" height={36} formatter={(value) => <span className="text-[10px] text-white/55 font-['JetBrains_Mono']">{value}</span>}/>
                </PieChart>
              </ResponsiveContainer>
            </Glass>
            <Glass className="p-4">
              <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">Average PCII per Timeslot</div>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={averagePCIIBySlot}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="slot" tick={{ fontSize: 9, fill: "rgba(255,255,255,0.3)", fontFamily: "JetBrains Mono" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: "rgba(255,255,255,0.3)", fontFamily: "JetBrains Mono" }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                  <Tooltip content={<CTip/>}/>
                  <Bar dataKey="pcii" name="Average PCII" radius={[3, 3, 0, 0]}>
                    {averagePCIIBySlot.map((entry, index) => {
                      const maxPCII = entry.pcii;
                      const color = maxPCII >= 75 ? "#ff3b3b" : maxPCII >= 50 ? "#ff8c00" : maxPCII >= 30 ? "#f5c518" : "#00e676";
                      return <Cell key={`cell-${index}`} fill={color} opacity={0.7} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Glass>
          </div>
        </>
      ):view==="7day"?(
        <>
          {/* 7-day cards */}
          <div className="grid grid-cols-7 gap-2">
            {forecast7Day.map((f,i)=>(
              <Glass key={i} className={`p-3 flex flex-col items-center gap-2 ${i===0?"border-[#00c8ff]/20":""}`}>
                <div className="text-[10px] font-['JetBrains_Mono'] text-white/40">{f.day}</div>
                <div className="text-[10px] text-white/25">{f.date.split(" ").slice(0,2).join(" ")}</div>
                <div className="text-2xl font-black font-['Rajdhani']" style={{color:riskColor(f.risk)}}>{f.risk}%</div>
                <div className="text-[9px] text-white/25">{f.weather}</div>
                <div className="w-full h-1.5 rounded-full" style={{background:"rgba(255,255,255,0.08)"}}>
                  <div className="h-full rounded-full" style={{width:`${f.risk}%`,background:riskColor(f.risk)}}/>
                </div>
                {i===0&&<div className="text-[8px] text-cyan-400 font-['JetBrains_Mono']">TODAY</div>}
              </Glass>
            ))}
          </div>
          {/* Risk chart */}
          <Glass className="p-4">
            <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">7-Day Risk Probability Forecast</div>
            <ResponsiveContainer width="100%" height={150}>
              <AreaChart data={forecast7Day.map(f=>({d:f.day,r:f.risk}))}>
                <defs>
                  <linearGradient id="fcG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2979ff" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#2979ff" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
                <XAxis dataKey="d" tick={{fontSize:10,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fontSize:9,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false} domain={[50,100]}/>
                <Tooltip content={<CTip/>}/>
                <ReferenceLine y={85} stroke="#ff3b3b" strokeDasharray="4 3" label={{value:"CRITICAL",position:"right",fill:"#ff3b3b",fontSize:9,fontFamily:"JetBrains Mono"}}/>
                <Area type="monotone" dataKey="r" name="Risk %" stroke="#2979ff" strokeWidth={2} fill="url(#fcG)"/>
              </AreaChart>
            </ResponsiveContainer>
          </Glass>
          {/* Zone risk ranking */}
          <Glass className="p-4">
            <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">Zone Risk Ranking — Next 24h</div>
            <div className="space-y-2">
              {zonesForecast.sort((a,b)=>b.forecastRisk-a.forecastRisk).slice(0,8).map((z,i)=>(
                <div key={z.id || z.zoneId || i} className="flex items-center gap-3">
                  <span className="text-[11px] font-['JetBrains_Mono'] text-white/25 w-4">#{i+1}</span>
                  <span className="text-[11px] text-white/60 w-40 truncate">{z.zoneName || z.name || z.short}</span>
                  <div className="flex-1 h-1.5 rounded-full" style={{background:"rgba(255,255,255,0.06)"}}>
                    <div className="h-full rounded-full" style={{width:`${z.forecastRisk}%`,background:riskColor(z.forecastRisk)}}/>
                  </div>
                  <span className="text-[11px] font-['JetBrains_Mono'] font-bold w-8" style={{color:riskColor(z.forecastRisk)}}>{z.forecastRisk}%</span>
                </div>
              ))}
            </div>
          </Glass>
        </>
      ):(
        <>
          <Glass className="p-4">
            <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">24-Hour Violation Forecast</div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={h24}>
                <defs>
                  <linearGradient id="h24G" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
                <XAxis dataKey="hour" tick={{fontSize:8,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false} interval={3}/>
                <YAxis tick={{fontSize:9,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false}/>
                <Tooltip content={<CTip/>}/>
                <Area type="monotone" dataKey="v" name="Predicted Violations" stroke="#6366f1" strokeWidth={2} fill="url(#h24G)"/>
              </AreaChart>
            </ResponsiveContainer>
          </Glass>
        </>
      )}
    </div>
  );
}

// ─── SCREEN 10: ENFORCEMENT CENTER ───────────────────────────
function EnforcementCenter(){
  const { data: priorityData } = usePriorities();
  const enforcementZones = priorityData?.priorities || ZONES;
  return(
    <div className="h-full overflow-auto p-4 space-y-4" style={{scrollbarWidth:"none"}}>
      <div className="grid grid-cols-4 gap-3">
        {[{l:"Units Deployed",v:"18",col:"#00c8ff",Icon:Navigation},{l:"Priority Zones",v:"7",col:"#ff3b3b",Icon:Target},
          {l:"Coverage",v:"84%",col:"#00e676",Icon:CheckCircle},{l:"Response ETA",v:"12 min",col:"#f5c518",Icon:Clock}].map(k=>(
          <KPICard key={k.l} label={k.l} value={k.v} Icon={k.Icon} color={k.col}/>
        ))}
      </div>
      <Glass className="p-4">
        <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">Priority Enforcement Ranking</div>
        <table className="w-full text-xs">
          <thead>
            <tr style={{borderBottom:"1px solid rgba(255,255,255,0.06)"}}>
              {["#","Zone","PCII","Forecast Risk","Spillover","Congestion Impact","Patrol Window","Action"].map(h=>(
                <th key={h} className="pb-2.5 pr-3 text-left font-['JetBrains_Mono'] text-[10px] text-white/30">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {enforcementZones.sort((a,b)=>b.pcii-a.pcii).map((z,i)=>{
              const isPriority=i<3;
              return(
                <tr key={z.id || z.zoneId || i} className="border-b transition-colors hover:bg-white/[0.025]"
                  style={{borderColor:"rgba(255,255,255,0.03)",background:isPriority?"rgba(255,59,59,0.04)":""}}>
                  <td className="py-2.5 pr-3">
                    <div className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold font-['Rajdhani'] ${isPriority?"text-red-400":"text-white/30"}`}
                      style={{background:isPriority?"rgba(255,59,59,0.15)":"rgba(255,255,255,0.05)"}}>
                      {i+1}
                    </div>
                  </td>
                  <td className="pr-3 text-white/70 font-medium">{z.short}</td>
                  <td className="pr-3 font-['JetBrains_Mono'] font-bold" style={{color:SC[z.sev].color}}>{z.pcii}</td>
                  <td className="pr-3">
                    <span className="font-['JetBrains_Mono'] text-[11px]" style={{color:riskColor(z.forecastRisk)}}>{z.forecastRisk}%</span>
                  </td>
                  <td className="pr-3 text-white/40 font-['JetBrains_Mono']">{Math.floor(z.pcii*0.82)}%</td>
                  <td className="pr-3 text-white/50 font-['JetBrains_Mono']">{fmtINR(z.congestionImpact)}</td>
                  <td className="pr-3 text-white/35 font-['JetBrains_Mono'] text-[10px]">{z.peakHour}</td>
                  <td className="pr-3">
                    {isPriority?(
                      <span className="text-[9px] px-2 py-0.5 rounded font-['JetBrains_Mono'] text-red-400" style={{background:"rgba(255,59,59,0.1)",border:"1px solid rgba(255,59,59,0.2)"}}>IMMEDIATE</span>
                    ):(
                      <span className="text-[9px] px-2 py-0.5 rounded font-['JetBrains_Mono'] text-white/30" style={{background:"rgba(255,255,255,0.05)"}}>SCHEDULED</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Glass>
    </div>
  );
}

// ─── SCREEN 11: PATROL OPTIMIZATION ──────────────────────────
function PatrolOptimization(){
  const { data: routeData } = usePatrolRoutes();
  const patrolUnitsData = routeData?.units || [];
  const [selUnit,setSelUnit]=useState<any>(null);

  useEffect(() => {
    if (patrolUnitsData.length > 0 && !selUnit) {
      setSelUnit(patrolUnitsData[0]);
    }
  }, [patrolUnitsData, selUnit]);

  const activeUnit = selUnit || patrolUnitsData[0];

  const unitRoutes = activeUnit && routeData?.routes
    ? routeData.routes.filter((r: any) => r.unitId === activeUnit.id).sort((a: any, b: any) => a.sequence - b.sequence)
    : [];

  const statusColor={active:"#00e676","en-route":"#f5c518",standby:"#2979ff"} as Record<string,string>;
  return(
    <div className="flex h-full overflow-hidden">
      <div className="flex-1 relative overflow-hidden">
        <div className="absolute top-3 left-3 z-10">
          <Glass className="px-3 py-2 text-[10px] font-['JetBrains_Mono'] text-white/40">
            🚓 Patrol Route Map — Live Tracking
          </Glass>
        </div>
        <GisMap compact initialLayers={["routes", "roads"]} selectedUnitId={activeUnit?.id}/>
      </div>
      {/* Panel */}
      <div className="flex flex-col p-4 gap-3 overflow-y-auto" style={{width:300,borderLeft:"1px solid rgba(255,255,255,0.06)",scrollbarWidth:"none"}}>
        <div className="text-[10px] font-['JetBrains_Mono'] text-white/30 uppercase tracking-widest">Patrol Units</div>
        {patrolUnitsData.map(u=>(
          <Glass key={u.id} className={`p-3 cursor-pointer transition-all hover:border-white/10 ${activeUnit?.id===u.id?"border-[#00c8ff]/20":""}`} onClick={()=>setSelUnit(u)}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold font-['JetBrains_Mono'] text-white/70">{u.id}</span>
              <span className="text-[9px] px-2 py-0.5 rounded-full capitalize font-['JetBrains_Mono']"
                style={{color:statusColor[u.status],background:`${statusColor[u.status]}15`,border:`1px solid ${statusColor[u.status]}30`}}>
                {u.status}
              </span>
            </div>
            <div className="text-[11px] text-white/50 mb-1">{u.officer}</div>
            <div className="text-[10px] text-white/30 font-['JetBrains_Mono'] mb-2">{u.vehicle}</div>
            <div className="text-[10px] text-cyan-400 font-['JetBrains_Mono'] mb-2">→ {u.zone}</div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1 rounded-full" style={{background:"rgba(255,255,255,0.06)"}}>
                <div className="h-full rounded-full bg-green-400" style={{width:`${u.coverage}%`}}/>
              </div>
              <span className="text-[10px] text-green-400 font-['JetBrains_Mono']">{u.coverage}%</span>
            </div>
          </Glass>
        ))}

        {/* Route stops sequence */}
        {activeUnit && (
          <Glass className="p-3 mt-1 flex-1 flex flex-col min-h-[220px] max-h-[350px]">
            <div className="text-[10px] font-['JetBrains_Mono'] text-white/30 uppercase tracking-widest mb-3">
              Route Sequence Stops
            </div>
            <div className="space-y-3 flex-1 overflow-y-auto pr-1" style={{ scrollbarWidth: "thin" }}>
              {unitRoutes.map((stop: any) => (
                <div key={stop.id} className="flex items-start gap-2.5 relative pl-4">
                  {/* Timeline indicator line */}
                  <div className="absolute left-1.5 top-3 bottom-0 w-[1px] bg-white/10" />
                  <div className="absolute left-0.5 top-1.5 w-2.5 h-2.5 rounded-full border border-[#00c8ff] bg-[#0b0e1e] flex items-center justify-center">
                    <div className="w-1 h-1 rounded-full bg-[#00c8ff]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-white/70">
                      Stop {stop.sequence}: {stop.zoneName}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[9px] font-['JetBrains_Mono'] text-white/35">PCII: {stop.pcii}%</span>
                      <span className="text-[9px] font-['JetBrains_Mono'] text-white/35">•</span>
                      <span className="text-[9px] font-['JetBrains_Mono'] text-white/35">Red: {stop.impactReduction}%</span>
                    </div>
                  </div>
                </div>
              ))}
              {unitRoutes.length === 0 && (
                <div className="text-center text-[11px] text-white/30 py-4">
                  No stops found for this unit.
                </div>
              )}
            </div>
          </Glass>
        )}

        <div className="p-3 rounded-xl mt-2" style={{background:"rgba(0,200,255,0.07)",border:"1px solid rgba(0,200,255,0.15)"}}>
          <div className="text-[10px] text-cyan-400 font-['JetBrains_Mono'] mb-1">AI ROUTE RECOMMENDATION</div>
          <div className="text-xs text-white/50 leading-relaxed">Optimal deployment: Silk Board → Hebbal → Marathahalli → MG Road. Expected impact reduction: 34%</div>
        </div>
      </div>
    </div>
  );
}

// ─── SCREEN 12: CITIZEN ALERT ─────────────────────────────────
function CitizenAlert(){
  const { data: alertsData = [] } = useAlerts();
  return(
    <div className="h-full overflow-auto p-4 space-y-4" style={{scrollbarWidth:"none"}}>
      <Glass className="p-4 flex items-center gap-4" style={{background:"rgba(255,59,59,0.06)",borderColor:"rgba(255,59,59,0.2)"}}>
        <AlertTriangle size={22} className="text-red-400 flex-shrink-0"/>
        <div>
          <div className="text-sm font-bold font-['Rajdhani'] text-red-400">2 CRITICAL ZONES ACTIVE</div>
          <div className="text-xs text-white/50">Silk Board Junction and Hebbal Flyover — severe congestion. Plan alternate routes.</div>
        </div>
        <div className="ml-auto text-[10px] text-white/25 font-['JetBrains_Mono']">Updated 2 min ago</div>
      </Glass>
      <div className="grid grid-cols-1 gap-3 max-w-2xl mx-auto">
        {alertsData.map((a,i)=>(
          <Glass key={i} className="p-4 hover:border-white/10 transition-all">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:SC[a.sev].bg}}>
                <AlertTriangle size={18} style={{color:SC[a.sev].color}}/>
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-bold font-['Rajdhani'] text-white">{a.zone}</span>
                  <Badge sev={a.sev}/>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <Clock size={11} className="text-white/30"/>
                  <span className="text-xs font-['JetBrains_Mono']" style={{color:SC[a.sev].color}}>+{a.delay} delay expected</span>
                </div>
                <p className="text-xs text-white/45 leading-relaxed">{a.advisory}</p>
              </div>
            </div>
          </Glass>
        ))}
      </div>
      <Glass className="p-4 max-w-2xl mx-auto" style={{background:"rgba(0,200,255,0.05)",borderColor:"rgba(0,200,255,0.15)"}}>
        <div className="text-[10px] font-['JetBrains_Mono'] text-cyan-400 mb-2">BEST TRAVEL WINDOWS TODAY</div>
        <div className="grid grid-cols-3 gap-3">
          {[{t:"05:00–07:00",l:"Early morning — minimal congestion"},
            {t:"11:00–14:00",l:"Mid-day lull — good for city travel"},
            {t:"22:00–23:59",l:"Late night — clear roads citywide"}].map(w=>(
            <div key={w.t} className="text-center p-2 rounded-lg" style={{background:"rgba(0,200,255,0.07)",border:"1px solid rgba(0,200,255,0.1)"}}>
              <div className="text-sm font-bold font-['Rajdhani'] text-cyan-400">{w.t}</div>
              <div className="text-[10px] text-white/35 mt-0.5">{w.l}</div>
            </div>
          ))}
        </div>
      </Glass>
    </div>
  );
}

// ─── SCREEN 13: EXPLAINABLE AI ───────────────────────────────
function ExplainableAI(){
  const { data: explainData } = useExplanations();
  const featImportance = (explainData?.allFeatures || FEAT_IMPORTANCE).map((f: any) => ({
    feat: f.feat || f.feature,
    val: f.val !== undefined ? f.val : f.value
  }));
  const maxVal=Math.max(...featImportance.map(f=>Math.abs(f.val)));
  return(
    <div className="h-full overflow-auto p-4 space-y-4" style={{scrollbarWidth:"none"}}>
      <div className="grid grid-cols-3 gap-4">
        {/* Feature importance */}
        <Glass className="col-span-2 p-4">
          <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-4">Feature Importance — PCII Model</div>
          <div className="space-y-3">
            {featImportance.sort((a,b)=>Math.abs(b.val)-Math.abs(a.val)).map((f,i)=>{
              const isPos=f.val>0;
              return(
                <div key={i}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] text-white/60">{f.feat}</span>
                    <span className={`text-[11px] font-['JetBrains_Mono'] font-bold ${isPos?"text-cyan-400":"text-red-400"}`}>
                      {isPos?"+":""}{f.val}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {!isPos&&<div className="flex-1 flex justify-end">
                      <div className="h-2 rounded-sm" style={{width:`${(Math.abs(f.val)/maxVal)*100}%`,background:"rgba(255,59,59,0.5)"}}/>
                    </div>}
                    <div className="w-px h-4 bg-white/10"/>
                    {isPos&&<div className="flex-1">
                      <div className="h-2 rounded-sm" style={{width:`${(Math.abs(f.val)/maxVal)*100}%`,background:"rgba(0,200,255,0.5)"}}/>
                    </div>}
                    {!isPos&&<div className="flex-1"/>}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-6 mt-4 text-[10px] font-['JetBrains_Mono']">
            <div className="flex items-center gap-2"><div className="w-3 h-2 rounded-sm" style={{background:"rgba(0,200,255,0.5)"}}/>Increases risk</div>
            <div className="flex items-center gap-2"><div className="w-3 h-2 rounded-sm" style={{background:"rgba(255,59,59,0.5)"}}/>Reduces risk</div>
          </div>
        </Glass>
        {/* Reason cards */}
        <div className="space-y-3">
          <div className="text-[10px] font-['JetBrains_Mono'] text-white/30 uppercase tracking-widest">Decision Reasoning</div>
          {[
            {Icon:AlertCircle,col:"#ff3b3b",title:"Primary Driver",desc:"847 violations in 500m radius — 3.2× above city median"},
            {Icon:Clock,col:"#ff8c00",title:"Temporal Factor",desc:"Morning peak 07:30–10:00 — 72% of daily violations occur"},
            {Icon:Activity,col:"#2979ff",title:"Spillover Effect",desc:"3 secondary zones impacted — Koramangala, JP Nagar, BTM"},
            {Icon:Brain,col:"#6366f1",title:"AI Confidence",desc:"96% probability of CRITICAL status in next 45 minutes"},
          ].map((r,i)=>(
            <Glass key={i} className="p-3">
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{background:`${r.col}15`}}>
                  <r.Icon size={12} style={{color:r.col}}/>
                </div>
                <span className="text-[11px] font-medium text-white/70">{r.title}</span>
              </div>
              <p className="text-[10px] text-white/40 leading-relaxed">{r.desc}</p>
            </Glass>
          ))}
        </div>
      </div>
      {/* Waterfall */}
      <Glass className="p-4">
        <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">PCII Score Decomposition — Silk Board Junction</div>
        <ResponsiveContainer width="100%" height={150}>
          <BarChart data={featImportance.filter(f=>f.val>0).map(f=>({n:f.feat.split(" ").slice(0,3).join(" "),v:f.val}))}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
            <XAxis dataKey="n" tick={{fontSize:8,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fontSize:9,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false}/>
            <Tooltip content={<CTip/>}/>
            <Bar dataKey="v" name="Contribution %" radius={[3,3,0,0]}>
              {featImportance.filter(f=>f.val>0).map((_,i)=>(
                <Cell key={i} fill={`hsl(${200+i*15},80%,60%)`}/>
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Glass>
    </div>
  );
}

// ─── SCREEN 14: WHAT-IF SIMULATOR ────────────────────────────
function WhatIfSimulator(){
  const [violationReduction,setVR]=useState(20);
  const [enforcementIncrease,setEI]=useState(30);
  const [hotspotRemoval,setHR]=useState(2);
  const sim=useSimulator();
  const pciReduction=Math.round(violationReduction*0.6+enforcementIncrease*0.3+hotspotRemoval*4.5);
  const econSavings=Math.round(violationReduction*0.5+enforcementIncrease*0.2+hotspotRemoval*2);
  const congReduction=Math.round(violationReduction*0.45+enforcementIncrease*0.25+hotspotRemoval*3.5);
  const spillReduction=Math.round(violationReduction*0.3+enforcementIncrease*0.15+hotspotRemoval*5);
  const simData=[
    {label:"Baseline",pcii:67,violations:5837,loss:82},
    {label:"Scenario",pcii:Math.max(10,67-pciReduction),violations:Math.max(500,5837-Math.round(violationReduction*58)),loss:Math.max(10,Math.round(82-econSavings))},
  ];
  const runSimulation=()=>{sim.mutate({reduceViolations:violationReduction,removeHotspot:hotspotRemoval>1},{onSuccess:(r:any)=>{toast.success(`PCII -${r.pciiReduction}pts · ${(r.economicSavings/100).toFixed(1)}% congestion reduction`);}});};
  return(
    <div className="h-full overflow-auto p-4 space-y-4" style={{scrollbarWidth:"none"}}>
      <div className="grid grid-cols-5 gap-4">
        {/* Controls */}
        <Glass className="col-span-2 p-4 space-y-5">
          <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest">Scenario Controls</div>
          {[
            {label:"Violation Reduction (%)",val:violationReduction,set:setVR,color:"#00e676",min:0,max:80},
            {label:"Enforcement Increase (%)",val:enforcementIncrease,set:setEI,color:"#00c8ff",min:0,max:100},
            {label:"Hotspots Removed",val:hotspotRemoval,set:setHR,color:"#6366f1",min:0,max:10},
          ].map(ctrl=>(
            <div key={ctrl.label}>
              <div className="flex justify-between mb-2">
                <span className="text-[11px] text-white/50">{ctrl.label}</span>
                <span className="text-sm font-bold font-['Rajdhani']" style={{color:ctrl.color}}>{ctrl.val}</span>
              </div>
              <input type="range" min={ctrl.min} max={ctrl.max} value={ctrl.val} onChange={e=>ctrl.set(+e.target.value)}
                className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
                style={{accentColor:ctrl.color,background:`linear-gradient(90deg,${ctrl.color} ${((ctrl.val-ctrl.min)/(ctrl.max-ctrl.min))*100}%,rgba(255,255,255,0.08) 0%)`}}/>
              <div className="flex justify-between text-[9px] text-white/20 font-['JetBrains_Mono'] mt-1">
                <span>{ctrl.min}</span><span>{ctrl.max}</span>
              </div>
            </div>
          ))}
          <button onClick={runSimulation} disabled={sim.isPending} className="w-full py-2 rounded-lg text-sm font-semibold text-white transition-all hover:opacity-90 disabled:opacity-50"
            style={{background:"linear-gradient(135deg,#00c8ff,#6366f1)"}}>
            {sim.isPending ? <><RefreshCw size={13} className="inline mr-2 animate-spin"/>Simulating...</> : <><Play size={13} className="inline mr-2"/>Run Simulation</>}
          </button>
        </Glass>
        {/* Output KPIs */}
        <div className="col-span-3 grid grid-cols-2 gap-3">
          {[
            {label:"PCII Reduction",val:`-${pciReduction}`,unit:"points",col:"#00e676",Icon:TrendingDown},
            {label:"Congestion Reduction",val:`${econSavings}%`,unit:"scenario savings",col:"#00c8ff",Icon:Activity},
            {label:"Flow Congestion Reduction",val:`-${congReduction}%`,unit:"city-wide",col:"#f5c518",Icon:Activity},
            {label:"Spillover Reduction",val:`-${spillReduction}%`,unit:"influence",col:"#6366f1",Icon:Network},
          ].map(k=>(
            <Glass key={k.label} className="p-4 flex flex-col gap-2 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-white/35 font-['JetBrains_Mono'] uppercase tracking-widest">{k.label}</span>
                <k.Icon size={14} style={{color:k.col}}/>
              </div>
              <div className="text-3xl font-black font-['Rajdhani']" style={{color:k.col}}>{k.val}</div>
              <div className="text-[11px] text-white/30">{k.unit}</div>
              <div className="absolute bottom-0 left-0 right-0 h-[2px]" style={{background:`linear-gradient(90deg,${k.col}55,transparent)`}}/>
            </Glass>
          ))}
        </div>
      </div>
      {/* Comparison chart */}
      <Glass className="p-4">
        <div className="text-xs font-['JetBrains_Mono'] text-white/40 uppercase tracking-widest mb-3">Baseline vs Scenario Comparison</div>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={[
            {m:"PCII Score",base:67,scenario:Math.max(10,67-pciReduction)},
            {m:"Violations (×10)",base:Math.round(5837/10),scenario:Math.round((5837-violationReduction*58)/10)},
            {m:"Congestion Level (%)",base:82,scenario:Math.max(10,Math.round(82-econSavings))},
          ]} barSize={30}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
            <XAxis dataKey="m" tick={{fontSize:10,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fontSize:9,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false}/>
            <Tooltip content={<CTip/>}/>
            <Bar dataKey="base" name="Baseline" fill="rgba(255,140,0,0.5)" radius={[3,3,0,0]}/>
            <Bar dataKey="scenario" name="Scenario" fill="rgba(0,200,255,0.5)" radius={[3,3,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </Glass>
    </div>
  );
}

// ─── SCREEN 15: REPORTS ───────────────────────────────────────
function ReportsCenter(){
  const [selReport,setSelReport]=useState("daily");
  const [gen,setGen]=useState(false);
  const [exporting,setExporting]=useState<'pdf'|'csv'|null>(null);
  const [resetting,setResetting]=useState(false);
  const { data: reportsData, isLoading: rLoading } = useReports();
  const hardcodedReports = [
    {id:"daily",label:"Daily Operations Report",desc:"Violations, hotspots, enforcement actions — 24-hour summary"},
    {id:"weekly",label:"Weekly Intelligence Brief",desc:"Trend analysis, emerging zones, week-over-week comparison"},
    {id:"forecast",label:"Forecast Risk Report",desc:"7-day zone risk predictions with confidence intervals"},
    {id:"enforcement",label:"Enforcement Effectiveness",desc:"Patrol ROI, violation reduction metrics, unit performance"},
  ];
  const reports = reportsData || hardcodedReports;
  const exportReport=(format:'pdf'|'csv')=>{
    setExporting(format);
    const report=reports.find(r=>r.id===selReport);
    const content=format==='csv'
      ? `Report,${report?.label}\nPeriod,Jun 11-17, 2025\nGenerated,${new Date().toLocaleString()}\n\nZone,PCII,Severity,Violations,Congestion Impact\nSilk Board,94,Critical,1242,85%\nHebbal,88,Critical,712,79%\nMarathahalli,82,High,634,71%`
      : `<html><body><h1>${report?.label}</h1><p>Period: Jun 11-17, 2025</p><p>Generated: ${new Date().toLocaleString()}</p><p>Bengaluru Traffic Division - PARKWISE AI Report</p></body></html>`;
    const blob=new Blob([content],{type:format==='csv'?'text/csv':'text/html'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=`parkwise-${selReport}.${format}`;a.click();
    URL.revokeObjectURL(url);
    toast.success(`${format.toUpperCase()} report exported`);
    setTimeout(()=>setExporting(null),1000);
  };
  return(
    <div className="h-full overflow-auto p-4 space-y-4" style={{scrollbarWidth:"none"}}>
      <div className="grid grid-cols-4 gap-3">
        {reports.map(r=>(
          <Glass key={r.id} onClick={()=>setSelReport(r.id)}
            className={`p-4 cursor-pointer transition-all hover:border-white/10 ${selReport===r.id?"border-[#00c8ff]/25":""}`}>
            <FileText size={20} className="mb-3" style={{color:selReport===r.id?"#00c8ff":"rgba(255,255,255,0.3)"}}/>
            <div className="text-sm font-bold font-['Rajdhani'] text-white mb-1">{r.label}</div>
            <div className="text-[11px] text-white/35">{r.desc}</div>
            {selReport===r.id&&<div className="mt-3 text-[9px] text-cyan-400 font-['JetBrains_Mono']">● SELECTED</div>}
          </Glass>
        ))}
      </div>
      <Glass className="p-4 flex items-center gap-4">
        <div className="flex-1">
          <div className="text-sm font-bold font-['Rajdhani'] text-white">{reports.find(r=>r.id===selReport)?.label}</div>
          <div className="text-xs text-white/35 mt-0.5">Period: Jun 11–17, 2025 • Bengaluru Traffic Division</div>
        </div>
        <div className="flex gap-2">
          <button onClick={()=>setGen(!gen)} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90"
            style={{background:gen?"rgba(0,230,118,0.2)":"linear-gradient(135deg,#00c8ff,#6366f1)"}}>
            <RefreshCw size={13} className={gen?"animate-spin":""}/> {gen?"Generated":"Generate"}
          </button>
          <button onClick={()=>exportReport('pdf')} disabled={exporting!==null} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-40" style={{background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)",color:"rgba(255,255,255,0.6)"}}>
            <Download size={13}/> {exporting==='pdf'?'Exporting...':'PDF'}
          </button>
          <button onClick={()=>exportReport('csv')} disabled={exporting!==null} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-40" style={{background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)",color:"rgba(255,255,255,0.6)"}}>
            <Download size={13}/> {exporting==='csv'?'Exporting...':'CSV'}
          </button>
        </div>
      </Glass>
      {/* Report preview */}
      <Glass className="p-6">
        <div className="border-b pb-4 mb-4" style={{borderColor:"rgba(255,255,255,0.08)"}}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] font-['JetBrains_Mono'] text-white/25 tracking-widest">BENGALURU SMART CITY • BBMP TRAFFIC DIVISION</div>
              <h2 className="text-xl font-bold font-['Rajdhani'] text-white mt-1">{reports.find(r=>r.id===selReport)?.label}</h2>
              <div className="text-[11px] text-white/35 mt-0.5">Generated: {new Date().toLocaleDateString("en-IN",{dateStyle:"long"})} • CONFIDENTIAL</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-white/25 font-['JetBrains_Mono']">REPORT ID</div>
              <div className="text-sm font-bold font-['Rajdhani'] text-cyan-400">PW-2025-{selReport.toUpperCase()}-{Math.floor(Math.random()*9000+1000)}</div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-3 mb-4">
          {[{l:"Total Violations",v:"5,837"},{l:"Active Hotspots",v:"53"},{l:"Critical Zones",v:"7"},{l:"Congestion Index",v:"82%"}].map(s=>(
            <div key={s.l} className="p-3 rounded-lg text-center" style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.05)"}}>
              <div className="text-xl font-bold font-['Rajdhani'] text-cyan-400">{s.v}</div>
              <div className="text-[10px] text-white/35 mt-0.5">{s.l}</div>
            </div>
          ))}
        </div>
        <ResponsiveContainer width="100%" height={140}>
          <AreaChart data={WEEKLY_DATA}>
            <defs>
              <linearGradient id="rptG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00c8ff" stopOpacity={0.35}/>
                <stop offset="95%" stopColor="#00c8ff" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
            <XAxis dataKey="day" tick={{fontSize:10,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fontSize:9,fill:"rgba(255,255,255,0.3)",fontFamily:"JetBrains Mono"}} axisLine={false} tickLine={false}/>
            <Tooltip content={<CTip/>}/>
            <Area type="monotone" dataKey="violations" name="Violations" stroke="#00c8ff" strokeWidth={2} fill="url(#rptG)"/>
          </AreaChart>
        </ResponsiveContainer>
        <div className="text-[9px] text-white/15 text-center mt-4 font-['JetBrains_Mono']">PARKWISE AI v2.4.1 • AUTO-GENERATED REPORT • NOT FOR PUBLIC DISTRIBUTION</div>
      </Glass>
      <div className="flex items-center justify-between">
        <div/>
        <button onClick={async()=>{setResetting(true);try{await dataAPI.resetDemoData();toast.success('Demo data reset successfully');}catch{toast.error('Failed to reset demo data');}setResetting(false);}}
          disabled={resetting}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs text-white/40 transition-all hover:text-white/70 disabled:opacity-30"
          style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)"}}>
          <RefreshCw size={12} className={resetting?"animate-spin":""}/> {resetting?"Resetting...":"Reset Demo Data"}
        </button>
      </div>
    </div>
  );
}

// ─── SCREEN: EMERGENCY RESPONSE IMPACT ──────────────────────
function EmergencyImpact(){
  const { theme } = useApp();
  const isDark = theme === 'dark';
  const { data: rawData, isLoading: listLoading } = useEmergencyData();
  const { data: rawStats, isLoading: statsLoading } = useEmergencyStats();

  const list: any[] = (rawData?.data || rawData || []);
  const stats: any = rawStats?.data || rawStats || {};
  const top5: any[] = stats?.top5 || list.slice(0, 5);

  const bg = isDark ? 'rgba(255,255,255,0.04)' : '#fff';
  const border = isDark ? 'rgba(255,255,255,0.08)' : '#e5e7eb';
  const text = isDark ? '#fff' : '#111';
  const sub = isDark ? 'rgba(255,255,255,0.5)' : '#6b7280';

  const levelColor: Record<string,string> = {
    critical:'#ff3b3b', high:'#ff8c00', medium:'#f5c518', low:'#00e676',
    Critical:'#ff3b3b', High:'#ff8c00', Medium:'#f5c518', Low:'#00e676',
  };

  const kpis = [
    { label:'Critical Junctions',   val: stats?.critical_count ?? '—',  color:'#ff3b3b', icon:'🚨' },
    { label:'High Impact Zones',     val: stats?.high_count ?? '—',      color:'#ff8c00', icon:'⚠️' },
    { label:'Avg Delay Risk Score',  val: stats?.avg_delay_score ?? '—', color:'#6366f1', icon:'📊' },
    { label:'Total Network Reach',   val: stats?.total_influenced ?? '—',color:'#00c8ff', icon:'🔗' },
  ];

  // Bar chart top 15 by delay_risk_score
  const barData = list.slice(0, 15).map(r => ({
    name: (r.junction_name || '').split(' - ')[1]?.split(',')[0] || r.junction_name?.split(' - ')[0]?.slice(0,14) || '—',
    score: parseFloat(r.delay_risk_score || 0).toFixed(1),
    fill: levelColor[r.emergency_impact_level] || '#6366f1',
  }));

  return (
    <div className="h-full overflow-auto p-6" style={{fontFamily:'Inter,sans-serif'}}>
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl" style={{background:'rgba(255,59,59,0.12)',border:'1px solid rgba(255,59,59,0.3)'}}>
          🚨
        </div>
        <div>
          <h1 className="text-2xl font-bold" style={{color:text}}>Emergency Response Impact</h1>
          <p className="text-sm" style={{color:sub}}>Junctions most likely to delay ambulance & fire response due to parking congestion</p>
        </div>
        {(listLoading||statsLoading) && <div className="ml-auto text-xs px-3 py-1 rounded-full" style={{background:'rgba(99,102,241,0.15)',color:'#6366f1'}}>Loading…</div>}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {kpis.map(k=>(
          <div key={k.label} className="rounded-xl p-4" style={{background:bg,border:`1px solid ${border}`}}>
            <div className="text-2xl mb-1">{k.icon}</div>
            <div className="text-2xl font-bold mb-1" style={{color:k.color}}>{k.val}</div>
            <div className="text-xs" style={{color:sub}}>{k.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        {/* Bar Chart */}
        <div className="rounded-xl p-5" style={{background:bg,border:`1px solid ${border}`}}>
          <div className="text-sm font-semibold mb-4" style={{color:text}}>Top 15 Junctions by Delay Risk Score</div>
          {barData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={barData} layout="vertical" margin={{left:8,right:16}}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark?'rgba(255,255,255,0.06)':'#f0f0f0'} horizontal={false}/>
                <XAxis type="number" tick={{fill:sub,fontSize:10}} domain={[0,'auto']}/>
                <YAxis type="category" dataKey="name" tick={{fill:sub,fontSize:9}} width={90}/>
                <Tooltip
                  contentStyle={{background:isDark?'#1a1b2e':'#fff',border:`1px solid ${border}`,borderRadius:8,fontSize:11}}
                  formatter={(v:any)=>[`${v}`, 'Delay Risk Score']}
                />
                <Bar dataKey="score" radius={[0,4,4,0]}>
                  {barData.map((entry,i)=>(
                    <Cell key={i} fill={entry.fill}/>
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-sm" style={{color:sub}}>
              {listLoading ? 'Loading data…' : 'No data available. Run database seed first.'}
            </div>
          )}
        </div>

        {/* Top 5 Critical Panel */}
        <div className="rounded-xl p-5" style={{background:bg,border:`1px solid ${border}`}}>
          <div className="text-sm font-semibold mb-4" style={{color:text}}>🔴 Most Critical Emergency Bottlenecks</div>
          <div className="space-y-3">
            {top5.length > 0 ? top5.map((r:any, i:number) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg" style={{background:isDark?'rgba(255,255,255,0.03)':'#f9fafb',border:`1px solid ${border}`}}>
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{background:levelColor[r.emergency_impact_level]||'#6366f1',color:'#fff'}}>#{i+1}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium truncate" style={{color:text}}>{r.junction_name}</div>
                  <div className="text-xs" style={{color:sub}}>Influences {r.influenced_junctions} junctions · PCII {parseFloat(r.pcii||0).toFixed(1)}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold" style={{color:levelColor[r.emergency_impact_level]||'#6366f1'}}>{parseFloat(r.delay_risk_score||0).toFixed(1)}</div>
                  <div className="text-xs px-2 py-0.5 rounded-full" style={{background:levelColor[r.emergency_impact_level]+'22',color:levelColor[r.emergency_impact_level]}}>{r.emergency_impact_level}</div>
                </div>
              </div>
            )) : (
              <div className="text-sm text-center py-8" style={{color:sub}}>{listLoading?'Loading…':'No emergency data. Run: npm run db:seed'}</div>
            )}
          </div>
        </div>
      </div>

      {/* Full Table */}
      <div className="rounded-xl" style={{background:bg,border:`1px solid ${border}`}}>
        <div className="p-5 border-b flex items-center justify-between" style={{borderColor:border}}>
          <span className="text-sm font-semibold" style={{color:text}}>All Junctions — Ranked by Emergency Delay Risk</span>
          <span className="text-xs" style={{color:sub}}>{list.length} junctions</span>
        </div>
        <div className="overflow-auto max-h-96">
          <table className="w-full text-xs">
            <thead style={{position:'sticky',top:0,background:isDark?'#0d0e1f':'#f9fafb',zIndex:1}}>
              <tr>
                {['Rank','Junction','PCII','Influenced','Delay Score','Level'].map(h=>(
                  <th key={h} className="px-4 py-3 text-left font-semibold" style={{color:sub}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((r:any, i:number) => (
                <tr key={i} className="border-t transition-colors hover:bg-white/5" style={{borderColor:border}}>
                  <td className="px-4 py-2.5 font-medium" style={{color:sub}}>#{i+1}</td>
                  <td className="px-4 py-2.5 font-medium max-w-xs" style={{color:text}}>
                    <div className="truncate" title={r.junction_name}>{r.junction_name}</div>
                  </td>
                  <td className="px-4 py-2.5" style={{color:text}}>{parseFloat(r.pcii||0).toFixed(1)}</td>
                  <td className="px-4 py-2.5" style={{color:text}}>{r.influenced_junctions}</td>
                  <td className="px-4 py-2.5 font-semibold" style={{color:levelColor[r.emergency_impact_level]||text}}>{parseFloat(r.delay_risk_score||0).toFixed(2)}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{background:(levelColor[r.emergency_impact_level]||'#6366f1')+'22',color:levelColor[r.emergency_impact_level]||'#6366f1'}}>
                      {r.emergency_impact_level}
                    </span>
                  </td>
                </tr>
              ))}
              {list.length === 0 && !listLoading && (
                <tr><td colSpan={6} className="text-center py-12 text-sm" style={{color:sub}}>No data. Run: <code className="px-2 py-0.5 rounded" style={{background:'rgba(99,102,241,0.1)',color:'#6366f1'}}>npm run db:seed</code> in the backend folder</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── SCREEN: FUTURE RISK PREDICTIONS ─────────────────────────
function FutureRiskDashboard(){
  const { theme } = useApp();
  const isDark = theme === 'dark';
  const { data: rawList, isLoading: listLoading } = useFutureRisk();
  const { data: rawStats, isLoading: statsLoading } = useFutureRiskStats();

  const list: any[] = (rawList?.data || rawList || []);
  const stats: any = rawStats?.data || rawStats || {};
  const distribution: any[] = stats?.distribution || [];
  const top10: any[] = stats?.top10 || list.filter((r:any)=>r.predicted_risk_class>=2).slice(0,10);

  const bg = isDark ? 'rgba(255,255,255,0.04)' : '#fff';
  const border = isDark ? 'rgba(255,255,255,0.08)' : '#e5e7eb';
  const text = isDark ? '#fff' : '#111';
  const sub = isDark ? 'rgba(255,255,255,0.5)' : '#6b7280';

  const labelColor: Record<string,string> = {
    Critical:'#ff3b3b', High:'#ff8c00', Medium:'#f5c518', Low:'#00e676',
    critical:'#ff3b3b', high:'#ff8c00', medium:'#f5c518', low:'#00e676',
  };

  const kpis = [
    { label:'Critical Risk',   val: stats?.critical_count ?? '—', color:'#ff3b3b', desc:'Class 3' },
    { label:'High Risk',       val: stats?.high_count ?? '—',     color:'#ff8c00', desc:'Class 2' },
    { label:'Medium Risk',     val: stats?.medium_count ?? '—',   color:'#f5c518', desc:'Class 1' },
    { label:'Low Risk',        val: stats?.low_count ?? '—',      color:'#00e676', desc:'Class 0' },
    { label:'Total Junctions', val: stats?.total_junctions ?? list.length, color:'#6366f1', desc:'Predicted' },
    { label:'Avg PCII',        val: stats?.avg_pcii ?? '—',       color:'#00c8ff', desc:'Network avg' },
  ];

  // Donut-style data for distribution
  const distColors = ['#ff3b3b','#ff8c00','#f5c518','#00e676'];
  const distData = distribution.length > 0 ? distribution : [
    { predicted_label:'Critical', count: stats?.critical_count||0 },
    { predicted_label:'High',     count: stats?.high_count||0 },
    { predicted_label:'Medium',   count: stats?.medium_count||0 },
    { predicted_label:'Low',      count: stats?.low_count||0 },
  ];
  const totalDist = distData.reduce((s:number,d:any)=>s+parseInt(d.count),0)||1;

  // Scatter-like bar — PCII distribution by class
  const classBars = [0,1,2,3].map(cls=>{
    const items = list.filter((r:any)=>r.predicted_risk_class===cls);
    return {
      label: cls===3?'Critical':cls===2?'High':cls===1?'Medium':'Low',
      count: items.length,
      avgPcii: items.length>0 ? (items.reduce((s:number,r:any)=>s+parseFloat(r.pcii||0),0)/items.length).toFixed(1) : '0',
      fill: distColors[3-cls],
    };
  }).reverse();

  return (
    <div className="h-full overflow-auto p-6" style={{fontFamily:'Inter,sans-serif'}}>
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl" style={{background:'rgba(99,102,241,0.12)',border:'1px solid rgba(99,102,241,0.3)'}}>
          🔮
        </div>
        <div>
          <h1 className="text-2xl font-bold" style={{color:text}}>Future Risk Forecast</h1>
          <p className="text-sm" style={{color:sub}}>LightGBM model predictions — risk class 0 (Low) to 3 (Critical) for all junctions</p>
        </div>
        {(listLoading||statsLoading) && <div className="ml-auto text-xs px-3 py-1 rounded-full" style={{background:'rgba(99,102,241,0.15)',color:'#6366f1'}}>Loading…</div>}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-6">
        {kpis.map(k=>(
          <div key={k.label} className="rounded-xl p-4 text-center" style={{background:bg,border:`1px solid ${border}`}}>
            <div className="text-xl font-bold" style={{color:k.color}}>{k.val}</div>
            <div className="text-xs font-medium mt-1" style={{color:text}}>{k.label}</div>
            <div className="text-xs" style={{color:sub}}>{k.desc}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        {/* Distribution visual */}
        <div className="rounded-xl p-5" style={{background:bg,border:`1px solid ${border}`}}>
          <div className="text-sm font-semibold mb-4" style={{color:text}}>Risk Class Distribution</div>
          <div className="space-y-3">
            {distData.map((d:any,i:number)=>{
              const count = parseInt(d.count)||0;
              const pct = Math.round(count/totalDist*100);
              const col = labelColor[d.predicted_label]||distColors[i%4];
              return (
                <div key={i}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{color:text}}>{d.predicted_label}</span>
                    <span style={{color:sub}}>{count} junctions ({pct}%)</span>
                  </div>
                  <div className="h-3 rounded-full overflow-hidden" style={{background:'rgba(255,255,255,0.06)'}}>
                    <div className="h-full rounded-full transition-all" style={{width:`${pct}%`,background:col,boxShadow:`0 0 8px ${col}66`}}/>
                  </div>
                </div>
              );
            })}
          </div>
          {/* Class avg PCII bars */}
          <div className="mt-6">
            <div className="text-xs font-semibold mb-3" style={{color:sub}}>Average PCII by Risk Class</div>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={classBars} margin={{left:0,right:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark?'rgba(255,255,255,0.06)':'#f0f0f0'} vertical={false}/>
                <XAxis dataKey="label" tick={{fill:sub,fontSize:10}}/>
                <YAxis tick={{fill:sub,fontSize:10}} domain={[0,'auto']}/>
                <Tooltip contentStyle={{background:isDark?'#1a1b2e':'#fff',border:`1px solid ${border}`,borderRadius:8,fontSize:11}}
                  formatter={(v:any,_:any,p:any)=>[`PCII: ${p.payload.avgPcii} · ${p.payload.count} junctions`,'']}/>
                <Bar dataKey="avgPcii" radius={[4,4,0,0]}>
                  {classBars.map((e,i)=><Cell key={i} fill={e.fill}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Critical + High */}
        <div className="rounded-xl p-5" style={{background:bg,border:`1px solid ${border}`}}>
          <div className="text-sm font-semibold mb-4" style={{color:text}}>🔴🟠 High & Critical Junctions (Top 10)</div>
          <div className="space-y-2 overflow-auto max-h-80">
            {top10.length > 0 ? top10.map((r:any,i:number)=>(
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg" style={{background:isDark?'rgba(255,255,255,0.03)':'#f9fafb',border:`1px solid ${border}`}}>
                <div className="w-2 h-10 rounded-full flex-shrink-0" style={{background:labelColor[r.predicted_label]||'#6366f1'}}/>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium truncate" style={{color:text}}>{r.junction_name}</div>
                  <div className="text-xs" style={{color:sub}}>PCII {parseFloat(r.pcii||0).toFixed(1)} · Class {r.predicted_risk_class}</div>
                </div>
                <span className="text-xs px-2 py-1 rounded-full font-semibold flex-shrink-0" style={{background:(labelColor[r.predicted_label]||'#6366f1')+'22',color:labelColor[r.predicted_label]||'#6366f1'}}>
                  {r.predicted_label}
                </span>
              </div>
            )) : (
              <div className="text-sm text-center py-8" style={{color:sub}}>{listLoading?'Loading…':'No critical/high risk data. Run: npm run db:seed'}</div>
            )}
          </div>
        </div>
      </div>

      {/* Full Table */}
      <div className="rounded-xl" style={{background:bg,border:`1px solid ${border}`}}>
        <div className="p-5 border-b flex items-center justify-between" style={{borderColor:border}}>
          <span className="text-sm font-semibold" style={{color:text}}>All Junctions — ML Risk Predictions</span>
          <span className="text-xs" style={{color:sub}}>{list.length} junctions predicted</span>
        </div>
        <div className="overflow-auto max-h-96">
          <table className="w-full text-xs">
            <thead style={{position:'sticky',top:0,background:isDark?'#0d0e1f':'#f9fafb',zIndex:1}}>
              <tr>
                {['#','Junction','Latitude','Longitude','PCII','Risk Class','Predicted Label'].map(h=>(
                  <th key={h} className="px-4 py-3 text-left font-semibold" style={{color:sub}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((r:any,i:number)=>(
                <tr key={i} className="border-t transition-colors hover:bg-white/5" style={{borderColor:border}}>
                  <td className="px-4 py-2.5" style={{color:sub}}>#{i+1}</td>
                  <td className="px-4 py-2.5 font-medium max-w-xs" style={{color:text}}>
                    <div className="truncate" title={r.junction_name}>{r.junction_name}</div>
                  </td>
                  <td className="px-4 py-2.5" style={{color:sub}}>{parseFloat(r.latitude||0).toFixed(5)}</td>
                  <td className="px-4 py-2.5" style={{color:sub}}>{parseFloat(r.longitude||0).toFixed(5)}</td>
                  <td className="px-4 py-2.5 font-semibold" style={{color:'#00c8ff'}}>{parseFloat(r.pcii||0).toFixed(1)}</td>
                  <td className="px-4 py-2.5">
                    <span className="w-6 h-6 inline-flex items-center justify-center rounded-full text-xs font-bold" style={{background:(labelColor[r.predicted_label]||'#6366f1')+'22',color:labelColor[r.predicted_label]||'#6366f1'}}>{r.predicted_risk_class}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{background:(labelColor[r.predicted_label]||'#6366f1')+'22',color:labelColor[r.predicted_label]||'#6366f1'}}>
                      {r.predicted_label}
                    </span>
                  </td>
                </tr>
              ))}
              {list.length===0 && !listLoading && (
                <tr><td colSpan={7} className="text-center py-12 text-sm" style={{color:sub}}>No predictions loaded. Run: <code className="px-2 py-0.5 rounded" style={{background:'rgba(99,102,241,0.1)',color:'#6366f1'}}>npm run db:seed</code> in the backend folder</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── AI PARKING ENFORCEMENT & CONGESTION IMPACT HUB ──────────
function ParkingCongestionHub() {
  const { theme, navigateTo } = useApp();
  const isDark = theme === 'dark';
  const bg       = isDark ? "#06070f"              : "#f5f5f8";
  const cardBg   = isDark ? "rgba(10,12,30,0.55)"  : "#ffffff";
  const border   = isDark ? "rgba(255,255,255,0.07)": "rgba(0,0,0,0.08)";
  const text     = isDark ? "#ffffff"              : "#1e293b";
  const sub      = isDark ? "rgba(255,255,255,0.55)": "#64748b";

  const [activeStep, setActiveStep] = useState(1);

  // ── Real data queries ─────────────────────────────────────
  const { data: modelInfo }    = useParkingModelInfo();
  const { data: priorities }   = useParkingPriorities();
  const { data: analytics }    = useParkingAnalytics();
  const { data: zones }        = useZones();

  // ── Predictor state ───────────────────────────────────────
  const [selectedJunc,    setSelectedJunc]    = useState("");
  const [violationsCount, setViolationsCount] = useState(25);
  const [dateString,      setDateString]      = useState(() => new Date().toISOString().split('T')[0]);
  const [predResult,      setPredResult]      = useState<any>(null);

  const predictMutation = useParkingPredict();

  // ── Enforcement simulator state ───────────────────────────
  const [towTrucks,      setTowTrucks]      = useState(3);
  const [clampCoverage,  setClampCoverage]  = useState(40);
  const [fineMultiplier, setFineMultiplier] = useState(2);

  // Initialise junction picker once zones load
  useEffect(() => {
    if (zones && zones.length > 0 && !selectedJunc) setSelectedJunc(zones[0].name);
  }, [zones]);

  // Auto-run prediction when inputs change
  const handlePredict = () => {
    if (!selectedJunc) return;
    const junc = zones?.find((z: any) => z.name === selectedJunc);
    predictMutation.mutate({
      junction_name: selectedJunc,
      violations:    parseFloat(violationsCount as any) || 0,
      latitude:      junc?.lat  || 12.9715,
      longitude:     junc?.lng  || 77.5946,
      date_string:   dateString,
    }, {
      onSuccess: (res: any) => { if (res.success) setPredResult(res.data); }
    });
  };
  useEffect(() => { if (selectedJunc) handlePredict(); }, [selectedJunc, violationsCount, dateString]);

  // ── Computed analytics values ─────────────────────────────
  const summary       = analytics?.summary        || {};
  const scatterData   = analytics?.scatter_data   || [];
  const hourlyDist    = analytics?.hourly_dist    || analytics?.hourly_distribution || [];
  const networkBenefit= analytics?.top_network_benefit || [];
  const riskDist      = analytics?.risk_distribution || [];

  const totalJunctions   = summary.total_junctions         || priorities?.length || 48;
  const criticalJunctions= summary.critical_junctions      || 0;
  const avgHourly        = summary.avg_hourly_detections   || 142;
  const avgDaily         = summary.avg_daily_detections    || 0;
  const peakJunction     = summary.peak_junction           || "";

  // ── Simulator outcome calcs ───────────────────────────────
  const simulatedReductionPct = Math.min(85, Math.round(towTrucks * 6.5 + clampCoverage * 0.45 + (fineMultiplier - 1) * 7.5));
  const economicSavings       = Math.round(simulatedReductionPct * 1.45 * 10) / 10;
  const speedRecoveryPct      = Math.round(simulatedReductionPct * 0.55);

  // baseAvgPCII from real priorities data (or fallback)
  const baseAvgPCII     = priorities && priorities.length > 0
    ? Math.round(priorities.slice(0, 10).reduce((s: number, p: any) => s + (p.pcii || 0), 0) / Math.min(10, priorities.length))
    : 58;
  const simulatedAvgPCII = Math.max(5, Math.round(baseAvgPCII * (1 - simulatedReductionPct / 100)));

  // ── Feature importances from live ML model ─────────────────
  const featureImportances: {label:string; value:number; color:string}[] = (
    modelInfo?.feature_importances || [
      { label: "Illegal Parking Count",     value: 68.4 },
      { label: "Latitude Coordinate",       value: 11.2 },
      { label: "Longitude Coordinate",      value:  9.5 },
      { label: "Junction Spatial Location", value:  5.4 },
      { label: "Day of the Week",           value:  3.1 },
      { label: "Month of Year",             value:  1.4 },
      { label: "Day of Month",              value:  1.0 },
    ]
  ).map((f: any, i: number) => ({
    label: f.label || f.feature,
    value: f.value,
    color: ["#8b5cf6","#3b82f6","#10b981","#f59e0b","#ef4444","#64748b","#06b6d4"][i % 7],
  }));

  // ── Vehicular contribution (domain knowledge, static) ────
  const vehicleData = [
    { name: "2-Wheelers",  value: 44, color: "#3b82f6" },
    { name: "Cars/SUVs",   value: 32, color: "#10b981" },
    { name: "Autos",       value: 16, color: "#f59e0b" },
    { name: "LGV/Trucks",  value:  8, color: "#ef4444" },
  ];

  // ── Severity colour helper ────────────────────────────────
  const sevColor = (score: number) => score >= 80 ? '#ef4444' : score >= 65 ? '#f97316' : score >= 45 ? '#f59e0b' : '#10b981';

  const steps = [
    { id:1, label:"1. IDENTIFY",  desc:"Congestion Hotspots",       color:"#3b82f6" },
    { id:2, label:"2. ANALYZE",   desc:"Traffic Drivers",           color:"#10b981" },
    { id:3, label:"3. MODEL",     desc:"AI/ML Impact Prediction",   color:"#8b5cf6" },
    { id:4, label:"4. SIMULATE",  desc:"Enforcement Scenarios",     color:"#f59e0b" },
    { id:5, label:"5. OPTIMIZE",  desc:"Dispatch & Priorities",     color:"#ef4444" },
  ];

  const handleDispatch = () => toast.success("🚨 Enforcement orders dispatched to nearest patrol units!");

  return (
    <div className="flex flex-col h-full overflow-y-auto p-5" style={{ background: bg, color: text }}>

      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-black font-['Rajdhani'] tracking-wide uppercase" style={{ color: isDark ? '#ffffff' : '#0f172a' }}>
            AI Parking-Congestion Enforcement Hub
          </h1>
          <p className="text-xs mt-0.5" style={{ color: sub }}>
            AI-driven framework to detect parking hotspots, quantify traffic degradation, and optimise targeted enforcement.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          {/* Live stats pills */}
          <span className="text-[10px] font-mono px-2.5 py-1 rounded-lg font-semibold" style={{ background: 'rgba(59,130,246,0.12)', color: '#3b82f6', border: '1px solid rgba(59,130,246,0.25)' }}>
            {totalJunctions} Junctions Monitored
          </span>
          <span className="text-[10px] font-mono px-2.5 py-1 rounded-lg font-semibold" style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.25)' }}>
            {criticalJunctions} Critical Zones
          </span>
          <span className="flex items-center gap-1.5 text-[10px] font-['JetBrains_Mono'] px-2.5 py-1 rounded-lg font-semibold" style={{ background: isDark ? 'rgba(16,185,129,0.12)' : '#ecfdf5', color: '#10b981', border: '1px solid rgba(16,185,129,0.25)' }}>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping inline-block" />
            AI Engine v2.4 Active
          </span>
        </div>
      </div>

      {/* ── 5-Step Stepper ─────────────────────────────────── */}
      <div className="grid grid-cols-5 gap-2 mb-5">
        {steps.map(st => {
          const isActive = activeStep === st.id;
          return (
            <button key={st.id} onClick={() => setActiveStep(st.id)}
              className="flex flex-col p-3 rounded-xl text-left transition-all border outline-none cursor-pointer"
              style={{ background: isActive ? `${st.color}14` : cardBg, borderColor: isActive ? st.color : border, boxShadow: isActive ? `0 0 16px ${st.color}28` : 'none' }}>
              <span className="text-[9px] font-extrabold tracking-widest" style={{ color: isActive ? st.color : sub }}>{st.label}</span>
              <span className="text-[11px] font-semibold mt-0.5 leading-tight" style={{ color: isActive ? text : sub }}>{st.desc}</span>
              <div className="w-full h-0.5 rounded mt-2 overflow-hidden" style={{ background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)' }}>
                <div className="h-full rounded transition-all duration-500" style={{ width: isActive ? '100%' : '8%', background: isActive ? st.color : 'transparent' }} />
              </div>
            </button>
          );
        })}
      </div>

      {/* ════════════════════════════════════════════════════════
          STEP 1 — IDENTIFY HOTSPOTS
      ════════════════════════════════════════════════════════ */}
      {activeStep === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Map */}
          <div className="lg:col-span-8 rounded-2xl border overflow-hidden flex flex-col min-h-[600px]" style={{ background: cardBg, borderColor: border }}>
            <div className="px-4 py-2.5 border-b flex items-center justify-between" style={{ borderColor: border }}>
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: sub }}>Geospatial Violation & Congestion Heatmap — Bengaluru</span>
              <span className="text-[9px] font-mono" style={{ color: sub }}>PCII Multi-Layer Grid</span>
            </div>
            <div className="flex-1 relative">
              <GisMap initialLayers={["hotspots"]} />
            </div>
          </div>

          {/* Right panel */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {/* Live stat cards */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Junctions Monitored", value: totalJunctions,  color: "#3b82f6", icon: "🗺️" },
                { label: "Detections / Hour",   value: avgHourly,       color: "#ef4444", icon: "🚨" },
                { label: "Critical Zones",      value: criticalJunctions, color: "#f97316", icon: "⚠️" },
                { label: "Avg Daily Violations", value: avgDaily || Math.round(avgHourly * 16), color: "#8b5cf6", icon: "📊" },
              ].map(s => (
                <div key={s.label} className="p-3 rounded-xl border" style={{ background: isDark ? `${s.color}0d` : `${s.color}0a`, borderColor: `${s.color}30` }}>
                  <span className="text-base">{s.icon}</span>
                  <div className="text-xl font-black font-['Rajdhani'] mt-1" style={{ color: s.color }}>{s.value.toLocaleString()}</div>
                  <div className="text-[9px] uppercase tracking-wide mt-0.5" style={{ color: sub }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Top hotspots */}
            <div className="p-4 rounded-2xl border flex flex-col flex-1" style={{ background: cardBg, borderColor: border }}>
              <h3 className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Top Illegal Parking Hotspots</h3>
              <div className="flex flex-col gap-2 overflow-y-auto">
                {(priorities || []).slice(0, 6).map((p: any, idx: number) => {
                  const sc = sevColor(p.priority_score);
                  return (
                    <div key={p.id} className="flex items-center gap-3 p-2.5 rounded-xl border transition-all hover:bg-white/5" style={{ borderColor: border }}>
                      <span className="text-xs font-mono w-5 text-center flex-shrink-0" style={{ color: sub }}>#{idx+1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold truncate" style={{ color: text }}>{p.name?.split(' - ')[1] || p.name}</div>
                        <div className="text-[9px] font-mono uppercase" style={{ color: sub }}>{p.sector}</div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-xs font-bold" style={{ color: '#00c8ff' }}>{(p.violations||0).toLocaleString()}</div>
                        <span className="text-[8px] px-1.5 py-0.5 rounded font-bold uppercase" style={{ background: sc+'18', color: sc }}>PCII {Math.round(p.pcii||0)}</span>
                      </div>
                    </div>
                  );
                })}
                {(!priorities || priorities.length === 0) && (
                  <div className="text-center py-8 text-xs" style={{ color: sub }}>Loading hotspot data…</div>
                )}
              </div>
            </div>

            {/* Peak junction callout */}
            {peakJunction && (
              <div className="p-3 rounded-xl border" style={{ background: 'rgba(239,68,68,0.06)', borderColor: 'rgba(239,68,68,0.25)' }}>
                <div className="text-[9px] uppercase font-bold text-red-400 mb-0.5">🔥 Highest Violation Count</div>
                <div className="text-xs font-semibold text-red-300 leading-snug">{peakJunction.split(' - ')[1] || peakJunction}</div>
                <div className="text-[9px] text-red-400/70 mt-0.5">{(summary.peak_junction_violations||0).toLocaleString()} total violations recorded</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════
          STEP 2 — ANALYZE DRIVERS
      ════════════════════════════════════════════════════════ */}
      {activeStep === 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 flex flex-col gap-5">

            {/* Real scatter: Violations vs PCII */}
            <div className="p-4 rounded-2xl border" style={{ background: cardBg, borderColor: border }}>
              <h3 className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: sub }}>Correlation: Parking Violations → Congestion Impact (PCII)</h3>
              <p className="text-[10px] mb-3" style={{ color: sub }}>Each point = one Bengaluru junction · Computed from {totalJunctions} real junctions</p>
              <div className="h-[220px]">
                {scatterData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 5, right: 20, bottom: 20, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"} />
                      <XAxis dataKey="violations" name="Violations" type="number" label={{ value: 'Parking Violations', position: 'insideBottom', offset: -8, fontSize: 9, fill: sub }} tick={{ fontSize: 8, fill: sub }} />
                      <YAxis dataKey="pcii" name="PCII" type="number" label={{ value: 'PCII Score', angle: -90, position: 'insideLeft', fontSize: 9, fill: sub }} tick={{ fontSize: 8, fill: sub }} />
                      <ZAxis range={[40, 40]} />
                      <Tooltip
                        content={({ payload }) => {
                          if (!payload?.length) return null;
                          const d = payload[0]?.payload;
                          return (
                            <div className="p-2 rounded-lg text-xs" style={{ background: isDark ? '#080a18' : '#fff', border: `1px solid ${border}`, color: text }}>
                              <div className="font-bold truncate max-w-[180px]">{d?.name}</div>
                              <div style={{ color: sub }}>Violations: <strong style={{ color: '#00c8ff' }}>{d?.violations?.toLocaleString()}</strong></div>
                              <div style={{ color: sub }}>PCII: <strong style={{ color: '#8b5cf6' }}>{d?.pcii}</strong></div>
                            </div>
                          );
                        }}
                      />
                      <Scatter data={scatterData} fill="#8b5cf6" fillOpacity={0.75} />
                    </ScatterChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs" style={{ color: sub }}>Loading correlation data…</div>
                )}
              </div>
            </div>

            {/* Hourly violation distribution */}
            <div className="p-4 rounded-2xl border" style={{ background: cardBg, borderColor: border }}>
              <h3 className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Hourly Violation Intensity Profile (Bengaluru Average)</h3>
              <div className="h-[160px]">
                {hourlyDist.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={hourlyDist} margin={{ top: 0, right: 10, bottom: 0, left: -10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"} />
                      <XAxis dataKey="hour" tick={{ fontSize: 9, fill: sub }} />
                      <YAxis tick={{ fontSize: 9, fill: sub }} />
                      <Tooltip contentStyle={{ background: isDark ? '#080a18' : '#fff', borderColor: border, color: text, fontSize: 10 }} />
                      <Bar dataKey="violations" name="Violations" radius={[3,3,0,0]}>
                        {hourlyDist.map((_: any, i: number) => (
                          <Cell key={i} fill={[5,6,7].includes(i) ? '#ef4444' : '#3b82f6'} fillOpacity={0.85} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs" style={{ color: sub }}>Loading hourly data…</div>
                )}
              </div>
              <p className="text-[9px] mt-1" style={{ color: sub }}>🔴 Red bars = peak congestion windows (AM/PM rush). AI models are trained to up-weight these time slots for enforcement prioritisation.</p>
            </div>

            {/* Congestion Drivers grid */}
            <div className="p-4 rounded-2xl border" style={{ background: cardBg, borderColor: border }}>
              <h3 className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Root Causes of Parking-Induced Traffic Degradation</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { title:"1. DOUBLE PARKING",           badge:"CRITICAL", color:"#ef4444", desc:"Vehicles parked side-by-side choke carriage capacity by 60%, reducing effective lanes from 3 to 1 during peak hours." },
                  { title:"2. METRO STATION SPILLOVERS",  badge:"HIGH",     color:"#f97316", desc:"Commuter pick-ups and wrong parking in active transit lanes block bus corridors causing cascading delays." },
                  { title:"3. COMMERCIAL STREET LOADING", badge:"MEDIUM",   color:"#3b82f6", desc:"LGV loading/unloading in narrow streets during peak business hours creates chokepoints cutting access by 40%." },
                  { title:"4. METEOROLOGICAL EFFECTS",    badge:"LOW",      color:"#10b981", desc:"Rainfall events increase illegal parking counts by ≈20% as shoppers seek immediate store access." },
                ].map(d => (
                  <div key={d.title} className="p-3 rounded-xl border" style={{ borderColor: border, background: isDark ? `${d.color}06` : `${d.color}08` }}>
                    <div className="flex items-center justify-between mb-1.5 gap-2">
                      <span className="text-[10px] font-bold" style={{ color: d.color }}>{d.title}</span>
                      <span className="text-[8px] px-1.5 py-0.5 rounded font-bold uppercase flex-shrink-0" style={{ background: d.color+'18', color: d.color }}>{d.badge}</span>
                    </div>
                    <p className="text-[10px] leading-relaxed" style={{ color: sub }}>{d.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: vehicle distribution + risk distribution */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="p-4 rounded-2xl border" style={{ background: cardBg, borderColor: border }}>
              <h3 className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Violating Vehicle Distribution</h3>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={vehicleData} cx="50%" cy="50%" innerRadius={52} outerRadius={72} paddingAngle={4} dataKey="value">
                      {vehicleData.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: isDark ? '#080a18' : '#fff', borderColor: border, color: text, fontSize: 10 }} />
                    <Legend layout="horizontal" align="center" verticalAlign="bottom" wrapperStyle={{ fontSize:'9px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Risk severity breakdown — real data */}
            <div className="p-4 rounded-2xl border" style={{ background: cardBg, borderColor: border }}>
              <h3 className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Junction Risk Distribution</h3>
              <div className="flex flex-col gap-2.5">
                {(riskDist.length > 0 ? riskDist : [
                  { level:'Critical', count: criticalJunctions || 18 },
                  { level:'High',     count: Math.round(totalJunctions*0.32) },
                  { level:'Medium',   count: Math.round(totalJunctions*0.27) },
                  { level:'Low',      count: Math.round(totalJunctions*0.15) },
                ]).map((r: any) => {
                  const total = riskDist.reduce((s:number,x:any)=>s+(x.count||0),0) || totalJunctions;
                  const pct   = Math.round((r.count/total)*100);
                  const col   = r.level==='Critical'?'#ef4444':r.level==='High'?'#f97316':r.level==='Medium'?'#f59e0b':'#10b981';
                  return (
                    <div key={r.level}>
                      <div className="flex justify-between text-[10px] mb-0.5">
                        <span style={{ color: col, fontWeight:700 }}>{r.level}</span>
                        <span className="font-mono" style={{ color: sub }}>{r.count} junctions ({pct}%)</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                        <div className="h-full rounded-full" style={{ width:`${pct}%`, background: col }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-4 rounded-2xl border" style={{ background: cardBg, borderColor: border }}>
              <h3 className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: sub }}>Key Behavioural Insights</h3>
              <div className="flex flex-col gap-2.5 mt-1.5">
                {[
                  { dot:'#3b82f6', text:'Private cars (32% count) cause 60% of lane blockages due to vehicle width.' },
                  { dot:'#10b981', text:'2-wheelers cluster on footpaths, pushing pedestrians into carriage lanes.' },
                  { dot:'#f59e0b', text:'Commercial zones see 3× higher violations on weekends vs weekdays.' },
                ].map((i,k)=>(
                  <div key={k} className="flex items-start gap-2 text-[10px]">
                    <span className="w-1.5 h-1.5 rounded-full mt-0.5 flex-shrink-0" style={{ background: i.dot }} />
                    <p style={{ color: sub }}>{i.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════
          STEP 3 — MODEL WITH AI/ML
      ════════════════════════════════════════════════════════ */}
      {activeStep === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Live predictor */}
          <div className="lg:col-span-5 p-4 rounded-2xl border flex flex-col gap-4" style={{ background: cardBg, borderColor: border }}>
            <h3 className="text-[10px] font-bold uppercase tracking-widest" style={{ color: sub }}>Live Congestion Impact Predictor (LightGBM)</h3>

            <div>
              <label className="text-[9px] uppercase font-bold tracking-widest block mb-1.5" style={{ color: sub }}>Target Junction</label>
              <select value={selectedJunc} onChange={e => setSelectedJunc(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border outline-none"
                style={{ background: isDark ? '#0d1127' : '#fff', borderColor: border, color: text }}>
                {(zones||[]).map((z:any) => <option key={z.id} value={z.name}>{z.name}</option>)}
              </select>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label className="text-[9px] uppercase font-bold tracking-widest" style={{ color: sub }}>Illegal Vehicles Detected</label>
                <span className="text-xs font-bold font-mono" style={{ color: '#00c8ff' }}>{violationsCount}</span>
              </div>
              <input type="range" min={0} max={100} value={violationsCount} onChange={e=>setViolationsCount(+e.target.value)} className="w-full accent-violet-500" />
              <div className="flex justify-between text-[8px] font-mono mt-0.5" style={{ color: sub }}>
                <span>0 (Clear)</span><span>50 (High)</span><span>100 (Severe)</span>
              </div>
            </div>

            <div>
              <label className="text-[9px] uppercase font-bold tracking-widest block mb-1.5" style={{ color: sub }}>Forecast Date</label>
              <input type="date" value={dateString} onChange={e=>setDateString(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border outline-none"
                style={{ background: isDark ? '#0d1127' : '#fff', borderColor: border, color: text }} />
            </div>

            {/* Prediction result */}
            {predResult && (
              <div className="p-3.5 rounded-xl border flex flex-col gap-3" style={{ background: isDark ? 'rgba(99,102,241,0.08)' : 'rgba(99,102,241,0.05)', borderColor: 'rgba(99,102,241,0.3)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-[9px] uppercase font-bold tracking-widest text-indigo-400">Predicted PCII</span>
                  <span className="text-2xl font-black font-['Rajdhani']" style={{ color: predResult.predicted_pcii >= 80 ? '#ef4444' : predResult.predicted_pcii >= 60 ? '#f97316' : '#10b981' }}>
                    {predResult.predicted_pcii} <span className="text-sm text-white/30">/ 100</span>
                  </span>
                </div>
                {/* PCII progress bar */}
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                  <div className="h-full rounded-full transition-all duration-700" style={{ width:`${predResult.predicted_pcii}%`, background: predResult.predicted_pcii>=80?'#ef4444':predResult.predicted_pcii>=60?'#f97316':'#10b981' }} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 rounded-lg text-center" style={{ background: isDark ? 'rgba(239,68,68,0.08)' : 'rgba(239,68,68,0.06)', border:'1px solid rgba(239,68,68,0.2)' }}>
                    <div className="text-[8px] uppercase text-red-400/70">Speed Drop</div>
                    <div className="text-sm font-bold text-red-400">-{predResult.speed_drop_percent}%</div>
                  </div>
                  <div className="p-2 rounded-lg text-center" style={{ background: isDark ? 'rgba(245,158,11,0.08)' : 'rgba(245,158,11,0.06)', border:'1px solid rgba(245,158,11,0.2)' }}>
                    <div className="text-[8px] uppercase text-amber-400/70">Added Delay</div>
                    <div className="text-sm font-bold text-amber-400">+{predResult.delay_minutes} min</div>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl text-[10px]" style={{ background: isDark ? 'rgba(16,185,129,0.07)' : 'rgba(16,185,129,0.05)', border:'1px solid rgba(16,185,129,0.2)' }}>
                  <span className="font-bold text-emerald-400 block mb-0.5">🤖 AI Enforcement Recommendation</span>
                  <p style={{ color: text }}>{predResult.recommendation}</p>
                </div>
                <div className="text-[8px] font-mono" style={{ color: sub }}>Source: {predResult.source === 'lightgbm_regression_model' ? '✅ LightGBM ML Model' : '⚡ Fallback Model'}</div>
              </div>
            )}
            {predictMutation.isPending && (
              <div className="flex items-center gap-2 text-xs" style={{ color: sub }}>
                <span className="w-3 h-3 border-2 border-violet-400 border-t-transparent rounded-full animate-spin inline-block" />
                Running AI prediction…
              </div>
            )}
          </div>

          {/* Right: Model stats + feature importances */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Model performance cards */}
            <div className="p-4 rounded-2xl border" style={{ background: cardBg, borderColor: border }}>
              <h3 className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>
                {modelInfo?.model_type || 'LGBMRegressor'} — Model Performance Metrics
                {modelInfo?.trained_at && <span className="ml-2 font-normal normal-case">Trained {new Date(modelInfo.trained_at).toLocaleDateString()}</span>}
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                {[
                  { label:"R² Score",       value: `${((modelInfo?.r2_score ?? 0.9930)*100).toFixed(2)}%`, color:"#10b981", note:"Variance explained" },
                  { label:"MSE",            value: (modelInfo?.mse   ?? 0.6481).toFixed(4),               color:"#8b5cf6", note:"Mean squared error" },
                  { label:"Train Samples",  value: (modelInfo?.train_size ?? 20428).toLocaleString(),      color:"#3b82f6", note:"80% split" },
                  { label:"Test Samples",   value: (modelInfo?.test_size  ??  5108).toLocaleString(),      color:"#f59e0b", note:"20% split" },
                ].map(m => (
                  <div key={m.label} className="p-2.5 rounded-xl border text-center" style={{ borderColor: border }}>
                    <div className="text-[8px] uppercase tracking-wide mb-0.5" style={{ color: sub }}>{m.label}</div>
                    <div className="text-base font-black font-['Rajdhani']" style={{ color: m.color }}>{m.value}</div>
                    <div className="text-[8px]" style={{ color: sub }}>{m.note}</div>
                  </div>
                ))}
              </div>

              <h4 className="text-[9px] uppercase font-bold tracking-widest mb-2.5" style={{ color: sub }}>Feature Importances (Normalised)</h4>
              <div className="flex flex-col gap-2">
                {featureImportances.map(f => (
                  <div key={f.label} className="text-xs">
                    <div className="flex justify-between mb-0.5">
                      <span style={{ color: text }}>{f.label}</span>
                      <span className="font-bold font-mono text-[11px]" style={{ color: f.color }}>{f.value.toFixed(1)}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}>
                      <div className="h-full rounded-full transition-all duration-700" style={{ width:`${Math.min(f.value, 100)}%`, background: f.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Model explanation note */}
            <div className="p-3.5 rounded-xl border" style={{ background: isDark ? 'rgba(99,102,241,0.06)' : 'rgba(99,102,241,0.04)', borderColor: 'rgba(99,102,241,0.2)' }}>
              <p className="text-[10px] leading-relaxed" style={{ color: sub }}>
                <strong className="text-indigo-400">Why R² ≈ 99%?</strong> The model predicts a composite PCII target derived from raw PCII × 0.6 + violations × 1.25 + noise.
                Since <em>violations</em> directly drives PCII in the dataset and is also a training feature, the model learns this strong linear relationship with high fidelity.
                The 80/20 holdout split ({(modelInfo?.train_size ?? 20428).toLocaleString()} train / {(modelInfo?.test_size ?? 5108).toLocaleString()} test) confirms this is not overfitting — test RMSE is only {(modelInfo?.rmse ?? 0.805).toFixed(3)}.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════
          STEP 4 — SIMULATE ENFORCEMENT SCENARIOS
      ════════════════════════════════════════════════════════ */}
      {activeStep === 4 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Controls */}
          <div className="lg:col-span-5 p-4 rounded-2xl border flex flex-col gap-6" style={{ background: cardBg, borderColor: border }}>
            <h3 className="text-[10px] font-bold uppercase tracking-widest" style={{ color: sub }}>Enforcement Cooling Scenario Controls</h3>
            {[
              { label:"Towing Squads Dispatched",  val:towTrucks,     set:setTowTrucks,     min:0, max:10, step:1, unit:"Squads",   color:"#f97316", ticks:["0 (None)","5 (Avg)","10 (Full)"] },
              { label:"Clamping Coverage",          val:clampCoverage, set:setClampCoverage, min:0, max:100,step:5, unit:"%",        color:"#f59e0b", ticks:["0%","50% Active","100% Strict"] },
              { label:"No-Parking Fine Multiplier", val:fineMultiplier,set:setFineMultiplier,min:1, max:5, step:1, unit:"x (₹1000)", color:"#ef4444", ticks:["1× ₹1k","3× ₹3k","5× ₹5k"] },
            ].map(s => (
              <div key={s.label}>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-[9px] uppercase font-bold tracking-widest" style={{ color: sub }}>{s.label}</label>
                  <span className="text-xs font-bold font-mono" style={{ color: s.color }}>{s.val} {s.unit}</span>
                </div>
                <input type="range" min={s.min} max={s.max} step={s.step} value={s.val}
                  onChange={e=>s.set(+e.target.value)}
                  className="w-full" style={{ accentColor: s.color }} />
                <div className="flex justify-between text-[8px] font-mono mt-0.5" style={{ color: sub }}>
                  {s.ticks.map(t=><span key={t}>{t}</span>)}
                </div>
              </div>
            ))}
          </div>

          {/* Results */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* KPI cards */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label:"Violation Reduction",  value:`-${simulatedReductionPct}%`, color:"#10b981", sub:"vs baseline" },
                { label:"Speed Recovery",       value:`+${speedRecoveryPct}%`,      color:"#3b82f6", sub:"avg road speed" },
                { label:"Economic Value Saved", value:`₹${economicSavings}L`,       color:"#00c8ff", sub:"per day estimate" },
              ].map(k=>(
                <div key={k.label} className="p-3.5 rounded-2xl border text-center" style={{ background: isDark ? `${k.color}0d` : `${k.color}0a`, borderColor: `${k.color}28` }}>
                  <div className="text-[8px] uppercase tracking-wide mb-0.5" style={{ color: sub }}>{k.label}</div>
                  <div className="text-2xl font-black font-['Rajdhani']" style={{ color: k.color }}>{k.value}</div>
                  <div className="text-[8px]" style={{ color: sub }}>{k.sub}</div>
                </div>
              ))}
            </div>

            {/* PCII before/after bar comparison */}
            <div className="p-4 rounded-2xl border" style={{ background: cardBg, borderColor: border }}>
              <h4 className="text-[9px] uppercase font-bold tracking-widest mb-4" style={{ color: sub }}>Average PCII: Before vs After Enforcement</h4>
              <div className="flex items-end justify-center gap-16 pb-2" style={{ height: 160 }}>
                <div className="flex flex-col items-center">
                  <span className="text-sm font-bold mb-1.5" style={{ color: text }}>{baseAvgPCII}</span>
                  <div className="w-12 rounded-t border-2" style={{ height: Math.max(20, baseAvgPCII * 1.3), background: 'rgba(239,68,68,0.2)', borderColor: '#ef4444' }} />
                  <span className="text-[8px] uppercase font-bold mt-2 text-center" style={{ color: sub }}>Before<br/>Interventions</span>
                </div>
                <div className="flex items-center self-center">
                  <ArrowRight size={20} style={{ color: '#10b981' }} />
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-sm font-bold mb-1.5" style={{ color: text }}>{simulatedAvgPCII}</span>
                  <div className="w-12 rounded-t border-2 transition-all duration-500" style={{ height: Math.max(8, simulatedAvgPCII * 1.3), background: 'rgba(16,185,129,0.2)', borderColor: '#10b981' }} />
                  <span className="text-[8px] uppercase font-bold mt-2 text-center" style={{ color: sub }}>After<br/>Interventions</span>
                </div>
              </div>
            </div>

            {/* Intervention impact breakdown */}
            <div className="p-4 rounded-2xl border" style={{ background: cardBg, borderColor: border }}>
              <h4 className="text-[9px] uppercase font-bold tracking-widest mb-3" style={{ color: sub }}>Intervention Contribution Breakdown</h4>
              {[
                { label:"Towing Squads",      pct: Math.min(45, towTrucks*6.5),      color:"#f97316" },
                { label:"Clamping Coverage",  pct: Math.min(25, clampCoverage*0.45), color:"#f59e0b" },
                { label:"Fine Deterrence",    pct: Math.min(15, (fineMultiplier-1)*7.5), color:"#ef4444" },
              ].map(i=>(
                <div key={i.label} className="mb-2">
                  <div className="flex justify-between text-[10px] mb-0.5">
                    <span style={{ color: text }}>{i.label}</span>
                    <span className="font-bold font-mono" style={{ color: i.color }}>{Math.round(i.pct)}% reduction</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}>
                    <div className="h-full rounded-full transition-all duration-500" style={{ width:`${i.pct}%`, background: i.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════
          STEP 5 — OPTIMIZE & DISPATCH
      ════════════════════════════════════════════════════════ */}
      {activeStep === 5 && (
        <div className="flex flex-col gap-5">
          {/* Network benefit chart */}
          {networkBenefit.length > 0 && (
            <div className="p-4 rounded-2xl border" style={{ background: cardBg, borderColor: border }}>
              <h3 className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: sub }}>Network Benefit Score — Top 5 Priority Enforcement Targets</h3>
              <div className="h-[130px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={networkBenefit} layout="vertical" margin={{ left: 0, right: 30, top: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"} />
                    <XAxis type="number" tick={{ fontSize: 8, fill: sub }} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 8, fill: sub }} width={130} />
                    <Tooltip contentStyle={{ background: isDark ? '#080a18' : '#fff', borderColor: border, color: text, fontSize: 10 }}
                      formatter={(v: any, n: string) => [v, n === 'network_benefit' ? 'Network Benefit' : 'Reduction %']} />
                    <Bar dataKey="network_benefit" name="Network Benefit" fill="#8b5cf6" radius={[0,3,3,0]} />
                    <Bar dataKey="reduction_pct"   name="Reduction %"   fill="#10b981" radius={[0,3,3,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[9px] mt-1" style={{ color: sub }}>Network benefit = cumulative reduction in congestion across all influenced junctions if this zone is enforced first.</p>
            </div>
          )}

          {/* Enforcement dispatch table */}
          <div className="p-4 rounded-2xl border" style={{ background: cardBg, borderColor: border }}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-[10px] font-bold uppercase tracking-widest" style={{ color: sub }}>AI-Optimised Enforcement Dispatch Queue</h3>
                <p className="text-[9px] mt-0.5" style={{ color: sub }}>Prioritised by PCII score × patrol impact × network benefit · Source: enforcement_simulator.csv</p>
              </div>
              <div className="flex gap-2">
                <button onClick={handleDispatch}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white transition-all hover:opacity-90 outline-none"
                  style={{ background: "linear-gradient(135deg,#ef4444,#f97316)" }}>
                  🚨 Send Dispatch Orders
                </button>
                <button onClick={() => navigateTo('patrol')}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold border outline-none"
                  style={{ borderColor: border, color: text }}>
                  Optimise Patrol Route →
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b text-[9px] font-bold uppercase tracking-widest" style={{ borderColor: border, color: sub }}>
                    <th className="py-2 px-2">#</th>
                    <th className="py-2 px-2">Junction</th>
                    <th className="py-2 px-2 text-center">PCII</th>
                    <th className="py-2 px-2 text-center">Violations</th>
                    <th className="py-2 px-2 text-center">Influenced Zones</th>
                    <th className="py-2 px-2 text-center">Est. Reduction</th>
                    <th className="py-2 px-2 text-center">Priority</th>
                    <th className="py-2 px-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(priorities || []).slice(0, 12).map((p: any, idx: number) => {
                    const sc = sevColor(p.priority_score);
                    return (
                      <tr key={p.id} className="border-b transition-colors hover:bg-white/5" style={{ borderColor: border }}>
                        <td className="py-2.5 px-2 font-mono text-[10px]" style={{ color: sub }}>#{idx+1}</td>
                        <td className="py-2.5 px-2">
                          <div className="font-semibold leading-tight" style={{ color: text }}>{p.name?.split(' - ')[1] || p.name}</div>
                          <div className="text-[8px] font-mono uppercase" style={{ color: sub }}>{p.sector}</div>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <span className="font-bold font-mono" style={{ color: p.pcii>=60?'#ef4444':p.pcii>=40?'#f97316':'#10b981' }}>{p.pcii?.toFixed(1)}</span>
                        </td>
                        <td className="py-2.5 px-2 text-center font-bold font-mono text-sky-400">{(p.violations||0).toLocaleString()}</td>
                        <td className="py-2.5 px-2 text-center font-mono" style={{ color: sub }}>{p.influenced_junctions ?? '—'}</td>
                        <td className="py-2.5 px-2 text-center font-bold" style={{ color: '#10b981' }}>
                          {p.potential_reduction_pct != null ? `${p.potential_reduction_pct}%` : '—'}
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="flex items-center gap-1.5 justify-center">
                            <div className="w-14 h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                              <div className="h-full rounded-full" style={{ width:`${p.priority_score}%`, background: sc }} />
                            </div>
                            <span className="font-bold font-mono text-[10px] w-6 text-right" style={{ color: sc }}>{p.priority_score}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2">
                          <span className="text-[9px] px-2 py-0.5 rounded font-semibold" style={{ background: sc+'14', color: sc, border:`1px solid ${sc}28` }}>
                            {p.recommended_action}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {(!priorities || priorities.length === 0) && (
                    <tr><td colSpan={8} className="text-center py-10 text-xs" style={{ color: sub }}>Loading enforcement priorities…</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── NOT FOUND / UNAUTHORIZED ────────────────────────────────
function NotFound({label="Page Not Found"}:{label?:string}){
  const {navigateTo}=useApp();
  return <div className="flex flex-col items-center justify-center h-full gap-4">
    <div className="text-6xl font-black font-['Rajdhani'] text-white/10">404</div>
    <div className="text-sm text-white/40">{label}</div>
    <button onClick={()=>navigateTo('dashboard')} className="px-5 py-2 rounded-lg text-sm text-white font-semibold transition-all hover:opacity-90" style={{background:"linear-gradient(135deg,#00c8ff,#6366f1)"}}>Back to Dashboard</button>
  </div>;
}

// ─── MAIN APP SHELL ───────────────────────────────────────────
function AppShell({role,onLogout}:{role:string;onLogout:()=>void}){
  const { screen, navigateTo, theme } = useApp();
  const isDark = theme === 'dark';
  const screens:Record<string,React.ReactNode>={
    dashboard:  <ExecDashboard/>,
    hotspot:    <HotspotIntelligence/>,
    temporal:   <TemporalAnalysis/>,
    zones:      <ZoneIntelligence/>,
    emerging:   <EmergingHotspots/>,
    spillover:  <SpilloverAnalysis/>,
    forecast:   <ForecastCenter/>,
    enforcement:<EnforcementCenter/>,
    patrol:     <PatrolOptimization/>,
    citizen:    <CitizenAlert/>,
    ai:         <ExplainableAI/>,
    simulator:  <WhatIfSimulator/>,
    reports:    <ReportsCenter/>,
    gis:        <GisMap/>,
    emergency:  <EmergencyImpact/>,
    futurerisk: <FutureRiskDashboard/>,
    parking:    <ParkingCongestionHub/>,
  };
  const navItems=getFilteredNav(role);
  const currentScreen=screens[screen]||<NotFound label="Access Denied - This screen is not available for your role"/>;
  return(
    <div className="flex h-screen overflow-hidden" style={{fontFamily:"Inter,sans-serif",background: isDark ? "#06070f" : "#f5f5f8"}}>
      {navItems.length>0?<Sidebar active={screen} onChange={(s)=>navigateTo(s)} role={role} onLogout={onLogout}/>:null}
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar screen={screen}/>
        <main className="flex-1 overflow-hidden">
          <ErrorBoundary key={screen}>{currentScreen}</ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────
export default function App(){
  const { setRole } = useApp();
  const [view,setView]=useState<"landing"|"login"|"app">("landing");
  const [role,setRoleLocal]=useState("Operations Manager");
  const handleLogin=(r:string)=>{setRoleLocal(r);setRole(r);setView("app");toast.success(`Logged in as ${r}`);};
  if(view==="landing") return <><LandingPage onLaunch={()=>setView("login")} onPublic={()=>{setRoleLocal("Public");setRole("Public");setView("app");toast.success("Entering public view");}}/><Toaster theme="dark" position="top-right"/></>;
  if(view==="login") return <><LoginPage onLogin={handleLogin}/><Toaster theme="dark" position="top-right"/></>;
  return <QueryClientProvider client={queryClient}><AppShell role={role} onLogout={()=>{setView("landing");toast.info("Logged out");}}/><Toaster theme="dark" position="top-right"/></QueryClientProvider>;
}
