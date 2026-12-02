import { ConfigurationError } from './errors.js';

export const DEFAULT_CONFIG = {
    endpoint: 'http://localhost:3000',
    enabled: true,
    timeout: 3000,
    captureMethods: ['POST', 'PUT', 'PATCH'],
    maxPayloadSize: 20 * 1024,
    blocking: false,
    retries: 2,
    retryDelay: 150,
};

/**
 * Validates and normalizes user configuration options.
 * @param {object} options
 * @returns {object} normalized configuration
 */
export function resolveConfig(options = {}) {
    const apiKey = options.apiKey || process.env.HOOKPAL_API_KEY;
    const projectId = options.projectId || process.env.HOOKPAL_PROJECT_ID;
    const endpoint = options.endpoint || process.env.HOOKPAL_ENDPOINT || DEFAULT_CONFIG.endpoint;

    const enabled = options.enabled !== undefined ? Boolean(options.enabled) : DEFAULT_CONFIG.enabled;

    if (enabled) {
        if (!apiKey || typeof apiKey !== 'string' || apiKey.trim() === '') {
            throw new ConfigurationError('HookPal SDK requires a valid apiKey.');
        }

        if (!projectId || (typeof projectId !== 'string' && typeof projectId !== 'number')) {
            throw new ConfigurationError('HookPal SDK requires a valid projectId.');
        }
    }

    const captureMethods = Array.isArray(options.captureMethods)
        ? options.captureMethods.map((m) => String(m).toUpperCase())
        : DEFAULT_CONFIG.captureMethods;

    const timeout = typeof options.timeout === 'number' && options.timeout > 0
        ? options.timeout
        : DEFAULT_CONFIG.timeout;

    const maxPayloadSize = typeof options.maxPayloadSize === 'number' && options.maxPayloadSize > 0
        ? options.maxPayloadSize
        : DEFAULT_CONFIG.maxPayloadSize;

    const blocking = Boolean(options.blocking);
    const retries = typeof options.retries === 'number' && options.retries >= 0
        ? options.retries
        : DEFAULT_CONFIG.retries;

    const retryDelay = typeof options.retryDelay === 'number' && options.retryDelay >= 0
        ? options.retryDelay
        : DEFAULT_CONFIG.retryDelay;

    const onError = typeof options.onError === 'function' ? options.onError : null;

    // Normalize endpoint URL (remove trailing slash)
    const normalizedEndpoint = String(endpoint).trim().replace(/\/+$/, '');

    return {
        apiKey: apiKey ? String(apiKey).trim() : '',
        projectId: projectId ? String(projectId).trim() : '',
        endpoint: normalizedEndpoint,
        enabled,
        timeout,
        captureMethods,
        maxPayloadSize,
        blocking,
        retries,
        retryDelay,
        onError,
    };
}
