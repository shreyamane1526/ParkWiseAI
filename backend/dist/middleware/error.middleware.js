export class AppError extends Error {
    statusCode;
    message;
    details;
    constructor(statusCode, message, details) {
        super(message);
        this.statusCode = statusCode;
        this.message = message;
        this.details = details;
        this.name = 'AppError';
    }
}
export function errorHandler(err, _req, res, _next) {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            error: err.message,
            details: err.details,
        });
    }
    console.error('Unhandled error:', err);
    return res.status(500).json({ error: 'Internal server error' });
}
export function notFoundHandler(_req, res) {
    return res.status(404).json({ error: 'Route not found' });
}
//# sourceMappingURL=error.middleware.js.map