export function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}
export function randomPick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}
export function randomFloat(min, max, decimals = 1) {
    return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}
export function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}
export function severityFromPCII(pcii) {
    if (pcii >= 80)
        return 'critical';
    if (pcii >= 60)
        return 'high';
    if (pcii >= 40)
        return 'medium';
    return 'low';
}
export function trendFromGrowth(growth) {
    if (growth > 5)
        return 'up';
    if (growth < -2)
        return 'down';
    return 'stable';
}
export function formatINR(amount) {
    return `₹${(amount / 100000).toFixed(1)}L`;
}
export function formatINRCr(amount) {
    return `₹${(amount / 10000000).toFixed(2)}Cr`;
}
export function generateId() {
    return Math.random().toString(36).substring(2, 10);
}
export function daysAgo(days) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d;
}
export function hoursAgo(hours) {
    const d = new Date();
    d.setHours(d.getHours() - hours);
    return d;
}
//# sourceMappingURL=helpers.js.map