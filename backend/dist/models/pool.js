import 'dotenv/config';
import pg from 'pg';
import { config } from '../config/index.js';
const pool = new pg.Pool(config.db);
pool.on('error', (err) => {
    console.error('Unexpected error on idle client', err);
});
export default pool;
//# sourceMappingURL=pool.js.map