export function validateBody(requiredFields) {
    return (req, res, next) => {
        const missing = requiredFields.filter(f => req.body[f] === undefined || req.body[f] === null);
        if (missing.length > 0) {
            return res.status(400).json({
                error: `Missing required fields: ${missing.join(', ')}`,
            });
        }
        next();
    };
}
export function validateQuery(requiredParams) {
    return (req, res, next) => {
        const missing = requiredParams.filter(p => !req.query[p]);
        if (missing.length > 0) {
            return res.status(400).json({
                error: `Missing required query params: ${missing.join(', ')}`,
            });
        }
        next();
    };
}
//# sourceMappingURL=validate.middleware.js.map