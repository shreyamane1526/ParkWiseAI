import 'dotenv/config';
export const config = {
    port: parseInt(process.env.PORT || '3001'),
    db: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432'),
        database: process.env.DB_NAME || 'parkwise',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
    },
    jwt: {
        secret: process.env.JWT_SECRET || 'parkwise-default-secret',
        expiresIn: '24h',
    },
    ml: {
        fastapiUrl: process.env.FASTAPI_URL || 'http://localhost:8000',
        useMockML: process.env.USE_MOCK_ML !== 'false',
        requestTimeout: 10000,
    },
};
//# sourceMappingURL=index.js.map