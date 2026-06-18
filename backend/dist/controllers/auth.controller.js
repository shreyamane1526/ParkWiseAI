import bcrypt from 'bcryptjs';
import pool from '../models/pool.js';
import { generateToken } from '../middleware/auth.middleware.js';
import { success, error } from '../utils/response.js';
export class AuthController {
    async login(req, res) {
        try {
            const { email, password } = req.body;
            if (!email || !password)
                return error(res, 'Email and password required', 400);
            const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
            if (result.rows.length === 0)
                return error(res, 'Invalid credentials', 401);
            const user = result.rows[0];
            const valid = await bcrypt.compare(password, user.password);
            if (!valid)
                return error(res, 'Invalid credentials', 401);
            const token = generateToken({ id: user.id, email: user.email, role: user.role, name: user.name });
            return success(res, { token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
        }
        catch (err) {
            console.error('Login error:', err);
            return error(res, 'Server error');
        }
    }
    async signup(req, res) {
        try {
            const { email, password, name, role } = req.body;
            if (!email || !password || !name)
                return error(res, 'Name, email and password required', 400);
            const validRoles = ['officer', 'manager', 'commissioner', 'citizen'];
            const userRole = validRoles.includes(role) ? role : 'citizen';
            const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
            if (existing.rows.length > 0)
                return error(res, 'Email already registered', 409);
            const hashed = await bcrypt.hash(password, 10);
            const result = await pool.query(`INSERT INTO users (email, password, name, role) VALUES ($1,$2,$3,$4) RETURNING id, email, name, role`, [email, hashed, name, userRole]);
            const user = result.rows[0];
            const token = generateToken({ id: user.id, email: user.email, role: user.role, name: user.name });
            return success(res, { token, user: { id: user.id, email: user.email, name: user.name, role: user.role } }, 201);
        }
        catch (err) {
            console.error('Signup error:', err);
            return error(res, 'Server error');
        }
    }
    async profile(req, res) {
        try {
            const result = await pool.query('SELECT id, email, name, role, created_at FROM users WHERE id = $1', [req.user?.id]);
            if (result.rows.length === 0)
                return error(res, 'User not found', 404);
            return success(res, result.rows[0]);
        }
        catch (err) {
            console.error('Profile error:', err);
            return error(res, 'Server error');
        }
    }
    async refreshToken(req, res) {
        try {
            if (!req.user)
                return error(res, 'Unauthorized', 401);
            const token = generateToken(req.user);
            return success(res, { token });
        }
        catch (err) {
            return error(res, 'Server error');
        }
    }
}
//# sourceMappingURL=auth.controller.js.map