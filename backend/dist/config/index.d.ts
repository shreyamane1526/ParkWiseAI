import 'dotenv/config';
export declare const config: {
    port: number;
    db: {
        host: string;
        port: number;
        database: string;
        user: string;
        password: string;
        max: number;
        idleTimeoutMillis: number;
        connectionTimeoutMillis: number;
    };
    jwt: {
        secret: string;
        expiresIn: string;
    };
    ml: {
        fastapiUrl: string;
        useMockML: boolean;
        requestTimeout: number;
    };
};
//# sourceMappingURL=index.d.ts.map