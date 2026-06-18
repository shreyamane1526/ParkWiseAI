export declare function randomInt(min: number, max: number): number;
export declare function randomPick<T>(arr: T[]): T;
export declare function randomFloat(min: number, max: number, decimals?: number): number;
export declare function clamp(value: number, min: number, max: number): number;
export declare function severityFromPCII(pcii: number): 'critical' | 'high' | 'medium' | 'low';
export declare function trendFromGrowth(growth: number): 'up' | 'down' | 'stable';
export declare function formatINR(amount: number): string;
export declare function formatINRCr(amount: number): string;
export declare function generateId(): string;
export declare function daysAgo(days: number): Date;
export declare function hoursAgo(hours: number): Date;
//# sourceMappingURL=helpers.d.ts.map