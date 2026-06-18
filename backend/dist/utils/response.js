export function success(res, data, status = 200) {
    return res.status(status).json(data);
}
export function error(res, message, status = 500) {
    return res.status(status).json({ error: message });
}
export function notFound(res, message = 'Resource not found') {
    return res.status(404).json({ error: message });
}
export function unauthorized(res, message = 'Unauthorized') {
    return res.status(401).json({ error: message });
}
export function forbidden(res, message = 'Forbidden') {
    return res.status(403).json({ error: message });
}
export function paginated(res, rows, total, page, limit) {
    return res.json({
        data: rows,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
}
//# sourceMappingURL=response.js.map