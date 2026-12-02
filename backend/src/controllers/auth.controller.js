import {
    registerUser,
    verifyEmailWithToken,
    resendVerificationEmail,
    loginUser,
    requestPasswordReset,
    resetPasswordWithToken,
} from '../services/auth.service.js';
import { destroySession, validateSession } from '../services/session.service.js';
import { SESSION_COOKIE_NAME } from '../middleware/auth.middleware.js';

const isProduction = process.env.NODE_ENV === 'production';
const SESSION_MAX_AGE_DAYS = Number(process.env.SESSION_MAX_AGE_DAYS || 7);

const getSessionCookieOptions = () => ({
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'lax' : 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_DAYS * 24 * 60 * 60 * 1000,
});

/**
 * Handle new user registration.
 * Sends verification email and requires email confirmation before granting a session.
 */
export const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const result = await registerUser({
            name,
            email,
            password,
        });

        return res.status(201).json({
            success: true,
            requiresVerification: result.requiresVerification,
            email: result.user.email,
            message: result.message,
            user: result.user,
        });
    } catch (error) {
        const status = error.statusCode || 500;
        const message = status === 500 ? 'An unexpected error occurred during registration' : error.message;

        return res.status(status).json({
            success: false,
            message,
        });
    }
};

/**
 * Verify email token and sign the user in.
 */
export const verifyEmail = async (req, res) => {
    try {
        const { token } = req.body;
        const ipAddress = req.ip || req.headers['x-forwarded-for'];
        const userAgent = req.headers['user-agent'];

        const { user, rawSessionToken } = await verifyEmailWithToken({
            token,
            ipAddress,
            userAgent,
        });

        res.cookie(SESSION_COOKIE_NAME, rawSessionToken, getSessionCookieOptions());

        return res.status(200).json({
            success: true,
            user,
            message: 'Email verified successfully.',
        });
    } catch (error) {
        const status = error.statusCode || 500;
        const message = status === 500 ? 'Failed to verify email address' : error.message;

        return res.status(status).json({
            success: false,
            message,
        });
    }
};

/**
 * Resend email verification link.
 */
export const resendVerification = async (req, res) => {
    try {
        const { email } = req.body;
        const result = await resendVerificationEmail(email);

        return res.status(200).json({
            success: true,
            message: result.message,
        });
    } catch (error) {
        const status = error.statusCode || 500;
        const message = status === 500 ? 'Failed to send verification email' : error.message;

        return res.status(status).json({
            success: false,
            message,
        });
    }
};

/**
 * Handle user login with email & password.
 */
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const ipAddress = req.ip || req.headers['x-forwarded-for'];
        const userAgent = req.headers['user-agent'];

        const { user, rawSessionToken } = await loginUser({
            email,
            password,
            ipAddress,
            userAgent,
        });

        // Set secure HTTP-only session cookie
        res.cookie(SESSION_COOKIE_NAME, rawSessionToken, getSessionCookieOptions());

        return res.status(200).json({
            success: true,
            user,
        });
    } catch (error) {
        const status = error.statusCode || 500;
        const message = status === 500 ? 'An unexpected error occurred during login' : error.message;

        return res.status(status).json({
            success: false,
            ...(error.code ? { code: error.code } : {}),
            message,
        });
    }
};

/**
 * Handle current user verification / identity check.
 */
export const me = async (req, res) => {
    try {
        const rawToken = req.cookies?.[SESSION_COOKIE_NAME];

        if (!rawToken) {
            return res.status(401).json({
                authenticated: false,
                message: 'No active session',
            });
        }

        const sessionResult = await validateSession(rawToken);

        if (!sessionResult) {
            // Clear invalid cookie
            res.clearCookie(SESSION_COOKIE_NAME, {
                httpOnly: true,
                secure: isProduction,
                sameSite: 'lax',
                path: '/',
            });

            return res.status(401).json({
                authenticated: false,
                message: 'Session invalid or expired',
            });
        }

        return res.status(200).json({
            authenticated: true,
            user: {
                id: sessionResult.user.id,
                name: sessionResult.user.name,
                email: sessionResult.user.email,
                emailVerifiedAt: sessionResult.user.emailVerifiedAt,
                createdAt: sessionResult.user.createdAt,
            },
        });
    } catch (error) {
        return res.status(500).json({
            authenticated: false,
            message: 'Failed to verify session',
        });
    }
};

/**
 * Handle user logout.
 */
export const logout = async (req, res) => {
    try {
        const rawToken = req.cookies?.[SESSION_COOKIE_NAME];

        if (rawToken) {
            await destroySession(rawToken);
        }

        // Always clear cookie cleanly
        res.clearCookie(SESSION_COOKIE_NAME, {
            httpOnly: true,
            secure: isProduction,
            sameSite: 'lax',
            path: '/',
        });

        return res.status(200).json({
            success: true,
            message: 'Logged out successfully',
        });
    } catch (error) {
        res.clearCookie(SESSION_COOKIE_NAME, {
            httpOnly: true,
            secure: isProduction,
            sameSite: 'lax',
            path: '/',
        });

        return res.status(200).json({
            success: true,
            message: 'Logged out safely',
        });
    }
};

/**
 * Request password reset email.
 */
export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        const result = await requestPasswordReset(email);

        return res.status(200).json({
            success: true,
            message: result.message,
        });
    } catch (error) {
        return res.status(200).json({
            success: true,
            message: 'If an account exists for this email, a password reset link has been sent.',
        });
    }
};

/**
 * Perform password reset with token.
 */
export const resetPassword = async (req, res) => {
    try {
        const { token, password } = req.body;

        const result = await resetPasswordWithToken({ token, password });

        return res.status(200).json({
            success: true,
            message: result.message,
        });
    } catch (error) {
        const status = error.statusCode || 500;
        const message = status === 500 ? 'Failed to reset password' : error.message;

        return res.status(status).json({
            success: false,
            message,
        });
    }
};
