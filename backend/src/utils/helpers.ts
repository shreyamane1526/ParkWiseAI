export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomFloat(min: number, max: number, decimals = 1): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function severityFromPCII(pcii: number): 'critical' | 'high' | 'medium' | 'low' {
  if (pcii >= 80) return 'critical';
  if (pcii >= 60) return 'high';
  if (pcii >= 40) return 'medium';
  return 'low';
}

export function trendFromGrowth(growth: number): 'up' | 'down' | 'stable' {
  if (growth > 5) return 'up';
  if (growth < -2) return 'down';
  return 'stable';
}

export function formatINR(amount: number): string {
  return `₹${(amount / 100000).toFixed(1)}L`;
}

export function formatINRCr(amount: number): string {
  return `₹${(amount / 10000000).toFixed(2)}Cr`;
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 10);
}

export function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

export function hoursAgo(hours: number): Date {
  const d = new Date();
  d.setHours(d.getHours() - hours);
  return d;
}
