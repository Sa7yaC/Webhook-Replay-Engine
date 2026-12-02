import rateLimit from 'express-rate-limit';

/**
 * Rate limiter for user login attempts.
 * Maximum 10 failed attempts per 15-minute window per IP.
 */
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many login attempts. Please try again in 15 minutes.',
    },
});

/**
 * Rate limiter for user registration.
 * Maximum 10 account creation requests per hour per IP.
 */
export const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many accounts registered from this IP. Please try again later.',
    },
});

/**
 * Rate limiter for password reset requests.
 * Maximum 5 requests per 15-minute window per IP.
 */
export const passwordResetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many password reset requests. Please try again later.',
    },
});

/**
 * Rate limiter for email verification & resend requests.
 * Maximum 10 requests per 15-minute window per IP.
 */
export const verificationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many verification requests. Please try again later.',
    },
});

/**
 * Rate limiter for SDK webhook ingestion requests.
 * Allows high throughput while preventing denial of service (600 requests per minute).
 */
export const ingestLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Ingestion rate limit exceeded. Please throttle requests.',
    },
});
