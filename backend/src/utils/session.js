import crypto from 'crypto';

/**
 * Generate a cryptographically secure random session token.
 * 32 bytes of randomness encoded as hex (64 chars).
 * @returns {string}
 */
export const generateSessionToken = () => {
    return crypto.randomBytes(32).toString('hex');
};

/**
 * Hash a session or reset token using SHA-256 for secure DB lookup.
 * @param {string} token
 * @returns {string}
 */
export const hashToken = (token) => {
    if (!token || typeof token !== 'string') {
        throw new Error('Token must be a non-empty string to hash');
    }
    return crypto.createHash('sha256').update(token).digest('hex');
};
