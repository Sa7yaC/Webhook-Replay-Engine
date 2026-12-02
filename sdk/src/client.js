import { resolveConfig } from './config.js';
import { normalizeRequest } from './normalizer.js';
import { IngestionError, HookPalError } from './errors.js';

/**
 * Calculates exponential backoff with jitter.
 */
function getBackoffDelay(attempt, baseDelay) {
    const exponential = baseDelay * Math.pow(2, attempt);
    const jitter = Math.random() * (baseDelay * 0.5);
    return Math.min(exponential + jitter, 2000);
}

/**
 * Sleep helper for retry delays.
 */
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export class HookPalClient {
    /**
     * @param {object} options SDK configuration options
     */
    constructor(options = {}) {
        this.config = resolveConfig(options);
    }

    /**
     * Sends a normalized webhook payload to the HookPal ingestion endpoint.
     * Implements bounded retries with exponential backoff and jitter.
     * @param {object} payload
     * @returns {Promise<object>}
     */
    async send(payload) {
        if (!this.config.enabled) {
            return { success: false, skipped: true, reason: 'SDK disabled' };
        }

        const ingestUrl = `${this.config.endpoint}/api/v1/ingest`;
        const serializedBody = JSON.stringify(payload);

        let lastError = null;
        const maxAttempts = Math.max(1, (this.config.retries || 0) + 1);

        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            if (attempt > 0) {
                const delayMs = getBackoffDelay(attempt - 1, this.config.retryDelay);
                await sleep(delayMs);
            }

            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), this.config.timeout);

            try {
                const response = await fetch(ingestUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'Authorization': `Bearer ${this.config.apiKey}`,
                        'x-api-key': this.config.apiKey,
                    },
                    body: serializedBody,
                    signal: controller.signal,
                });

                clearTimeout(timer);

                let responseData = {};
                try {
                    responseData = await response.json();
                } catch {
                    responseData = { message: response.statusText };
                }

                if (!response.ok) {
                    const errorMsg = responseData?.message || `Ingestion failed with status ${response.status}`;
                    // Don't retry client-side errors (400, 401, 403, 413)
                    if (response.status >= 400 && response.status < 500) {
                        throw new IngestionError(errorMsg, response.status, responseData);
                    }
                    throw new IngestionError(errorMsg, response.status, responseData);
                }

                return responseData;

            } catch (err) {
                clearTimeout(timer);

                if (err.name === 'AbortError') {
                    lastError = new IngestionError(`HookPal ingestion timed out after ${this.config.timeout}ms`, 504);
                } else if (err instanceof IngestionError) {
                    lastError = err;
                    // Do not retry 4xx errors
                    if (err.statusCode >= 400 && err.statusCode < 500) {
                        break;
                    }
                } else {
                    lastError = new IngestionError(err.message || 'Network failure while connecting to HookPal', 500);
                }
            }
        }

        if (this.config.onError) {
            try {
                this.config.onError(lastError);
            } catch {
                // Prevent user onError hook from crashing client
            }
        }

        if (this.config.blocking) {
            throw lastError;
        }

        return {
            success: false,
            error: lastError.message,
            eventId: payload.eventId,
        };
    }

    /**
     * Manually captures an incoming request or custom webhook event.
     * @param {object} params
     * @param {import('express').Request} [params.request] Incoming request
     * @param {string} [params.event] Optional event label (e.g. 'order.created')
     * @param {string} [params.method] HTTP method override
     * @param {string} [params.url] Request URL override
     * @param {object} [params.headers] Headers override
     * @param {any} [params.body] Body override
     * @param {boolean} [params.blocking] Force blocking execution for this call
     * @returns {Promise<object>}
     */
    async capture(params = {}) {
        if (!this.config.enabled) {
            return { success: false, skipped: true };
        }

        const req = params.request || params.req || {};
        const normalized = normalizeRequest(req, params, this.config);

        const isBlocking = params.blocking !== undefined ? Boolean(params.blocking) : this.config.blocking;

        if (isBlocking) {
            return await this.send(normalized);
        } else {
            // Asynchronous non-blocking forward
            this.send(normalized).catch((err) => {
                if (this.config.onError) {
                    try { this.config.onError(err); } catch {}
                }
            });
            return {
                success: true,
                queued: true,
                eventId: normalized.eventId,
            };
        }
    }
}
