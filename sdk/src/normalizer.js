import crypto from 'crypto';
import { PayloadTooLargeError } from './errors.js';

const SENSITIVE_HEADERS = new Set([
    'authorization',
    'cookie',
    'set-cookie',
    'proxy-authorization',
    'x-hookpal-api-key',
]);

/**
 * Strips sensitive authorization headers and converts header keys to lowercase.
 */
export function sanitizeHeaders(headers = {}) {
    const clean = {};
    if (!headers || typeof headers !== 'object') return clean;

    for (const [key, value] of Object.entries(headers)) {
        const lowerKey = key.toLowerCase();
        if (!SENSITIVE_HEADERS.has(lowerKey)) {
            clean[lowerKey] = typeof value === 'string' ? value : String(value);
        }
    }
    return clean;
}

/**
 * Normalizes request payload into serializable JSON object.
 */
export function normalizeBody(req, rawBodyOverride = null) {
    if (rawBodyOverride !== null && rawBodyOverride !== undefined) {
        if (typeof rawBodyOverride === 'object') return rawBodyOverride;
        if (typeof rawBodyOverride === 'string') {
            try { return JSON.parse(rawBodyOverride); } catch { return { raw: rawBodyOverride }; }
        }
        if (Buffer.isBuffer(rawBodyOverride)) {
            try { return JSON.parse(rawBodyOverride.toString('utf8')); } catch { return { raw: rawBodyOverride.toString('utf8') }; }
        }
    }

    if (req.body !== undefined && req.body !== null) {
        if (typeof req.body === 'object') return req.body;
        if (typeof req.body === 'string') {
            try { return JSON.parse(req.body); } catch { return { raw: req.body }; }
        }
        return { value: req.body };
    }

    if (req.rawBody) {
        const rawStr = Buffer.isBuffer(req.rawBody) ? req.rawBody.toString('utf8') : String(req.rawBody);
        try { return JSON.parse(rawStr); } catch { return { raw: rawStr }; }
    }

    const contentType = req.headers ? (req.headers['content-type'] || '') : '';
    if (contentType.includes('multipart/form-data')) {
        return { _note: 'multipart/form-data payload not parsed' };
    }

    return {};
}

/**
 * Normalizes an incoming request object or payload options into a standardized HookPal ingestion contract.
 */
export function normalizeRequest(req, options = {}, config = {}) {
    const method = (options.method || req.method || 'POST').toUpperCase();
    const url = options.url || req.originalUrl || req.url || '/';
    const headers = sanitizeHeaders(options.headers || req.headers || {});
    const body = normalizeBody(req, options.body);

    let bodySizeBytes = 0;
    try {
        bodySizeBytes = Buffer.byteLength(JSON.stringify(body), 'utf8');
    } catch {
        bodySizeBytes = 0;
    }

    const maxPayloadSize = config.maxPayloadSize || (20 * 1024);
    if (bodySizeBytes > maxPayloadSize) {
        throw new PayloadTooLargeError(`Webhook payload size (${bodySizeBytes} bytes) exceeds limit (${maxPayloadSize} bytes).`);
    }

    const eventId = options.eventId || `evt_${crypto.randomBytes(12).toString('hex')}`;
    const receivedAt = options.receivedAt || new Date().toISOString();

    const event = options.event || req.headers?.['x-event-type'] || (typeof body === 'object' && body !== null ? body.event : null) || null;

    return {
        projectId: config.projectId,
        eventId,
        method,
        url,
        headers,
        body,
        event: typeof event === 'string' ? event : null,
        receivedAt,
    };
}
