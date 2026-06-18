import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
export function generateToken(user) {
    return jwt.sign(user, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
}
export function authenticate(req, res, next) {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'No token provided' });
    }
    try {
        const token = header.split(' ')[1];
        req.user = jwt.verify(token, config.jwt.secret);
        next();
    }
    catch {
        return res.status(401).json({ error: 'Invalid token' });
    }
}
export function authorize(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }
        next();
    };
}
export function optionalAuth(req, _res, next) {
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
        try {
            req.user = jwt.verify(header.split(' ')[1], config.jwt.secret);
        }
        catch { /* ignore invalid tokens */ }
    }
    next();
}
//# sourceMappingURL=auth.middleware.js.map