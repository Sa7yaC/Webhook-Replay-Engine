/**
 * Normalize email by trimming whitespace and converting to lowercase.
 * @param {string} email
 * @returns {string}
 */
export const normalizeEmail = (email) => {
    if (!email || typeof email !== 'string') return '';
    return email.trim().toLowerCase();
};

/**
 * Validate email address format.
 * @param {string} email
 * @returns {boolean}
 */
export const isValidEmail = (email) => {
    if (!email || typeof email !== 'string') return false;
    const normalized = normalizeEmail(email);
    // RFC 5322 compatible regex
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    return emailRegex.test(normalized) && normalized.length <= 254;
};

/**
 * Validate password requirements.
 * Minimum 8 characters, maximum 128 characters.
 * Accepts long passphrases.
 * @param {string} password
 * @returns {{ valid: boolean, message?: string }}
 */
export const validatePassword = (password) => {
    if (!password || typeof password !== 'string') {
        return { valid: false, message: 'Password is required' };
    }
    if (password.length < 8) {
        return { valid: false, message: 'Password must be at least 8 characters long' };
    }
    if (password.length > 128) {
        return { valid: false, message: 'Password cannot exceed 128 characters' };
    }
    return { valid: true };
};

/**
 * Validate name field.
 * @param {string} name
 * @returns {{ valid: boolean, message?: string }}
 */
export const validateName = (name) => {
    if (!name || typeof name !== 'string') {
        return { valid: false, message: 'Name is required' };
    }
    const trimmed = name.trim();
    if (trimmed.length < 1) {
        return { valid: false, message: 'Name cannot be empty' };
    }
    if (trimmed.length > 100) {
        return { valid: false, message: 'Name cannot exceed 100 characters' };
    }
    return { valid: true };
};
