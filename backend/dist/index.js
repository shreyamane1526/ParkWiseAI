import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import { initDatabase } from './models/schema.js';
import authRoutes from './routes/auth.routes.js';
import apiRoutes from './routes/api.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
const app = express();
const PORT = config.port;
app.use(cors());
app.use(express.json());
// Health check
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '2.0.0' });
});
// Routes
app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);
// Error handling
app.use(notFoundHandler);
app.use(errorHandler);
async function start() {
    try {
        await initDatabase();
        app.listen(PORT, () => {
            console.log(`PARKWISE AI Backend v2 running on port ${PORT}`);
            console.log(`ML Service: ${config.ml.useMockML ? 'Mock mode' : config.ml.fastapiUrl}`);
        });
    }
    catch (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
    }
}
start();
//# sourceMappingURL=index.js.map