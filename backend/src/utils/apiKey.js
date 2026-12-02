import crypto from 'crypto';

const API_KEY_PREFIX = 'hp_live_';

/**
 * Generates a cryptographically random API key with a recognizable prefix.
 * e.g., hp_live_a1b2c3d4... (48 hex chars + prefix = 56 chars)
 */
export const generateApiKey = () => {
    const randomBytes = crypto.randomBytes(24).toString('hex');
    const rawKey = `${API_KEY_PREFIX}${randomBytes}`;
    const keyPrefix = `${rawKey.slice(0, 16)}...`;
    const keyHash = hashApiKey(rawKey);

    return {
        rawKey,
        keyPrefix,
        keyHash,
    };
};

/**
 * Securely hashes an API key with SHA-256 for persistent database storage.
 * @param {string} rawKey
 * @returns {string} hex hash
 */
export const hashApiKey = (rawKey) => {
    if (!rawKey || typeof rawKey !== 'string') {
        throw new Error('API key must be a non-empty string');
    }
    return crypto.createHash('sha256').update(rawKey).digest('hex');
};

/**
 * Validates that an API key string conforms to the expected HookPal format.
 * @param {string} key
 * @returns {boolean}
 */
export const isValidApiKeyFormat = (key) => {
    if (!key || typeof key !== 'string') return false;
    return key.startsWith(API_KEY_PREFIX) && key.length >= 24;
};

/**
 * Extracts the API key from request headers.
 * Supports:
 * - Authorization: Bearer hp_live_...
 * - x-api-key: hp_live_...
 * @param {import('express').Request} req
 * @returns {string|null}
 */
export const extractApiKeyFromRequest = (req) => {
    const authHeader = req.headers['authorization'];
    if (authHeader && typeof authHeader === 'string') {
        const parts = authHeader.split(' ');
        if (parts.length === 2 && (parts[0].toLowerCase() === 'bearer' || parts[0].toLowerCase() === 'apikey')) {
            return parts[1].trim();
        }
        if (parts.length === 1 && parts[0].startsWith(API_KEY_PREFIX)) {
            return parts[0].trim();
        }
    }

    const xApiKey = req.headers['x-api-key'];
    if (xApiKey && typeof xApiKey === 'string') {
        return xApiKey.trim();
    }

    return null;
};
