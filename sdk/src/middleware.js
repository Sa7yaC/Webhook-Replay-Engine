import { HookPalClient } from './client.js';

/**
 * Creates an Express-compatible middleware that automatically captures incoming webhooks
 * and transmits them to HookPal.
 *
 * Example:
 * ```javascript
 * import express from 'express';
 * import { hookPal } from '@hookpal/sdk';
 *
 * const app = express();
 * app.use(express.json());
 *
 * app.use('/webhooks', hookPal({
 *   apiKey: process.env.HOOKPAL_API_KEY,
 *   projectId: process.env.HOOKPAL_PROJECT_ID,
 * }));
 * ```
 *
 * @param {object|HookPalClient} [options] SDK configuration options or an existing HookPalClient
 * @returns {import('express').RequestHandler}
 */
export function hookPal(options = {}) {
    const client = options instanceof HookPalClient
        ? options
        : new HookPalClient(options);

    return function hookPalMiddleware(req, res, next) {
        if (!client.config.enabled) {
            return next();
        }

        const method = (req.method || 'GET').toUpperCase();
        const isEligible = client.config.captureMethods.includes(method);

        if (!isEligible) {
            return next();
        }

        // Helper to perform the capture
        const doCapture = async () => {
            try {
                await client.capture({
                    request: req,
                    blocking: client.config.blocking,
                });
            } catch (err) {
                if (client.config.onError) {
                    try { client.config.onError(err); } catch {}
                }
            }
        };

        // If blocking mode is requested, we await capture before moving to downstream handlers
        if (client.config.blocking) {
            doCapture()
                .then(() => next())
                .catch((err) => next(err));
            return;
        }

        // Default Non-Blocking Mode:
        // If req.body is already available (e.g. express.json() was mounted before hookPal),
        // dispatch capture immediately in the background without waiting.
        if (req.body !== undefined && req.body !== null) {
            doCapture();
            return next();
        }

        // If req.body is not yet parsed at middleware entry time,
        // attach a finish listener so body parsers downstream can read the stream
        // without any stream consumption or interference from hookPal.
        res.on('finish', () => {
            doCapture();
        });

        return next();
    };
}
