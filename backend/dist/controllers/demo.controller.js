import { seed } from '../models/seed.js';
export async function resetDemoData(req, res, next) {
    try {
        await seed();
        res.json({ success: true, message: 'Demo data reset successfully' });
    }
    catch (err) {
        next(err);
    }
}
//# sourceMappingURL=demo.controller.js.map