import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

export type Screen = 'dashboard' | 'hotspot' | 'temporal' | 'zones' | 'emerging' | 'spillover' |
  'forecast' | 'enforcement' | 'patrol' | 'citizen' | 'ai' | 'simulator' | 'reports' | 'gis';

interface AppState {
  role: string;
  screen: Screen;
  selectedZone: any | null;
  theme: 'dark' | 'light';
  history: Screen[];
  setRole: (r: string) => void;
  setScreen: (s: Screen) => void;
  setSelectedZone: (z: any | null) => void;
  setTheme: (t: 'dark' | 'light') => void;
  navigateTo: (screen: Screen, zone?: any) => void;
  goBack: () => void;
}

const AppCtx = createContext<AppState>({} as AppState);

export function AppProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState('Operations Manager');
  const [screen, setScreen] = useState<Screen>('dashboard');
  const [selectedZone, setSelectedZone] = useState<any | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [history, setHistory] = useState<Screen[]>([]);

  const navigateTo = useCallback((s: Screen, zone?: any) => {
    setHistory(prev => [...prev, screen]);
    if (zone) setSelectedZone(zone);
    setScreen(s);
  }, [screen]);

  const goBack = useCallback(() => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    setScreen(prev);
  }, [history]);

  return (
    <AppCtx.Provider value={{
      role, screen, selectedZone, theme, history,
      setRole, setScreen, setSelectedZone, setTheme, navigateTo, goBack
    }}>
      {children}
    </AppCtx.Provider>
  );
}

export const useApp = () => useContext(AppCtx);
