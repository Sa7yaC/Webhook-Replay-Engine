import { validateSession } from '../services/session.service.js';

export const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'hookpal_session';

/**
 * Middleware ensuring incoming request has a valid, active user session.
 */
export const requireAuth = async (req, res, next) => {
    try {
        const rawToken = req.cookies?.[SESSION_COOKIE_NAME];

        if (!rawToken) {
            return res.status(401).json({
                success: false,
                authenticated: false,
                message: 'Authentication required. No session found.',
            });
        }

        const sessionResult = await validateSession(rawToken);

        if (!sessionResult) {
            // Clear invalid or expired cookie
            const isProduction = process.env.NODE_ENV === 'production';
            res.clearCookie(SESSION_COOKIE_NAME, {
                httpOnly: true,
                secure: isProduction,
                sameSite: isProduction ? 'lax' : 'lax',
                path: '/',
            });

            return res.status(401).json({
                success: false,
                authenticated: false,
                message: 'Session has expired or is invalid. Please log in again.',
            });
        }

        // Attach user and session to request
        req.user = sessionResult.user;
        req.session = sessionResult.session;

        return next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            authenticated: false,
            message: 'Authentication check failed',
        });
    }
};

/**
 * CSRF origin validation middleware for state-changing browser requests.
 * Prevents Cross-Site Request Forgery via authenticated session cookies.
 */
export const validateCsrfOrigin = (req, res, next) => {
    // Only check state-changing methods
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        return next();
    }

    // Determine allowed origins
    const allowed = process.env.CORS_ORIGIN
        ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim().toLowerCase())
        : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'];

    const origin = req.headers['origin'] || req.headers['referer'];

    // If request has origin header, verify it
    if (origin) {
        try {
            const parsed = new URL(origin);
            const originHost = `${parsed.protocol}//${parsed.host}`.toLowerCase();

            const isAllowed = allowed.some((allowedOrigin) => {
                if (allowedOrigin === '*') return true;
                return originHost === allowedOrigin;
            }) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(originHost);

            if (!isAllowed) {
                return res.status(403).json({
                    success: false,
                    message: 'Forbidden: Request origin is not allowed.',
                });
            }
        } catch {
            return res.status(403).json({
                success: false,
                message: 'Forbidden: Invalid origin header.',
            });
        }
    }

    return next();
};
