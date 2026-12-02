import argon2 from 'argon2';

/**
 * Hash a plain text password using Argon2id.
 * @param {string} password
 * @returns {Promise<string>}
 */
export const hashPassword = async (password) => {
    return argon2.hash(password, {
        type: argon2.argon2id,
        memoryCost: 2 ** 16, // 64 MB
        timeCost: 3,         // 3 iterations
        parallelism: 1,
    });
};

/**
 * Verify a plain text password against an Argon2id hash.
 * @param {string} password
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
export const verifyPassword = async (password, hash) => {
    if (!password || !hash) return false;
    try {
        return await argon2.verify(hash, password);
    } catch {
        return false;
    }
};
