export class HookPalError extends Error {
    constructor(message, code = 'HOOKPAL_ERROR', details = null) {
        super(message);
        this.name = 'HookPalError';
        this.code = code;
        this.details = details;
    }
}

export class ConfigurationError extends HookPalError {
    constructor(message, details = null) {
        super(message, 'CONFIGURATION_ERROR', details);
        this.name = 'ConfigurationError';
    }
}

export class IngestionError extends HookPalError {
    constructor(message, statusCode = 500, details = null) {
        super(message, 'INGESTION_ERROR', details);
        this.name = 'IngestionError';
        this.statusCode = statusCode;
    }
}

export class PayloadTooLargeError extends HookPalError {
    constructor(message = 'Webhook payload exceeds maximum size limit', details = null) {
        super(message, 'PAYLOAD_TOO_LARGE', details);
        this.name = 'PayloadTooLargeError';
        this.statusCode = 413;
    }
}
