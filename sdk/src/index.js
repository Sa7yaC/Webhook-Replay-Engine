import { HookPalClient } from './client.js';
import { hookPal } from './middleware.js';
import { capture, getDefaultClient, setDefaultClient } from './capture.js';
import {
    HookPalError,
    ConfigurationError,
    IngestionError,
    PayloadTooLargeError,
} from './errors.js';
import { normalizeRequest, sanitizeHeaders } from './normalizer.js';

export {
    HookPalClient,
    hookPal,
    capture,
    getDefaultClient,
    setDefaultClient,
    HookPalError,
    ConfigurationError,
    IngestionError,
    PayloadTooLargeError,
    normalizeRequest,
    sanitizeHeaders,
};

export default hookPal;
