import { HookPalClient } from './client.js';

let defaultClientInstance = null;

/**
 * Returns or initializes a shared default HookPalClient instance using environment variables.
 */
export function getDefaultClient() {
    if (!defaultClientInstance) {
        defaultClientInstance = new HookPalClient();
    }
    return defaultClientInstance;
}

/**
 * Sets the default client instance.
 * @param {HookPalClient} client
 */
export function setDefaultClient(client) {
    defaultClientInstance = client;
}

/**
 * Convenience capture function using a shared or provided client.
 *
 * Example:
 * ```javascript
 * import { capture } from '@hookpal/sdk';
 * await capture({ request: req, event: 'payment.received' });
 * ```
 */
export async function capture(params = {}, client = null) {
    const activeClient = client instanceof HookPalClient ? client : getDefaultClient();
    return await activeClient.capture(params);
}
