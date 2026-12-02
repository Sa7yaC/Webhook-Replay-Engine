import { describe, it } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import express from 'express';
import {
    HookPalClient,
    hookPal,
    capture,
    ConfigurationError,
    PayloadTooLargeError,
    IngestionError,
} from '../src/index.js';

describe('HookPal SDK Configuration & Normalizer', () => {
    it('throws ConfigurationError when apiKey is missing in enabled mode', () => {
        assert.throws(
            () => new HookPalClient({ enabled: true, apiKey: '', projectId: 'proj_123' }),
            (err) => err instanceof ConfigurationError && err.message.includes('apiKey')
        );
    });

    it('throws ConfigurationError when projectId is missing in enabled mode', () => {
        assert.throws(
            () => new HookPalClient({ enabled: true, apiKey: 'hp_live_test', projectId: '' }),
            (err) => err instanceof ConfigurationError && err.message.includes('projectId')
        );
    });

    it('initializes successfully with valid credentials and sets sensible defaults', () => {
        const client = new HookPalClient({
            apiKey: 'hp_live_1234567890abcdef',
            projectId: 'proj_alpha',
        });
        assert.strictEqual(client.config.apiKey, 'hp_live_1234567890abcdef');
        assert.strictEqual(client.config.projectId, 'proj_alpha');
        assert.strictEqual(client.config.enabled, true);
        assert.strictEqual(client.config.blocking, false);
        assert.strictEqual(client.config.timeout, 3000);
        assert.deepStrictEqual(client.config.captureMethods, ['POST', 'PUT', 'PATCH']);
    });

    it('allows SDK to be disabled without error', () => {
        const client = new HookPalClient({ enabled: false });
        assert.strictEqual(client.config.enabled, false);
    });

    it('enforces payload size limits client-side', async () => {
        const client = new HookPalClient({
            apiKey: 'hp_live_test',
            projectId: 'proj_123',
            maxPayloadSize: 100, // 100 bytes limit
            blocking: true,
        });

        const largeData = { large: 'x'.repeat(200) };
        await assert.rejects(
            async () => client.capture({ body: largeData }),
            (err) => err instanceof PayloadTooLargeError && err.statusCode === 413
        );
    });
});

describe('HookPal Express Middleware & Transmission Integration', () => {
    it('captures requests and forwards them to ingestion endpoint without blocking original route', async () => {
        let capturedPayload = null;

        // 1. Mock HookPal Ingest Server
        const mockServer = http.createServer((req, res) => {
            if (req.url === '/api/v1/ingest' && req.method === 'POST') {
                let raw = '';
                req.on('data', (chunk) => { raw += chunk; });
                req.on('end', () => {
                    capturedPayload = JSON.parse(raw);
                    res.writeHead(201, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({
                        success: true,
                        eventId: capturedPayload.eventId,
                        message: 'Webhook captured successfully',
                    }));
                });
            } else {
                res.writeHead(404);
                res.end();
            }
        });

        await new Promise((resolve) => mockServer.listen(0, '127.0.0.1', resolve));
        const mockPort = mockServer.address().port;

        try {
            // 2. Developer Express App with HookPal
            const app = express();
            app.use(express.json());

            const client = new HookPalClient({
                apiKey: 'hp_live_mock_key',
                projectId: 'project_test_1',
                endpoint: `http://127.0.0.1:${mockPort}`,
                blocking: false,
            });

            app.use('/webhooks', hookPal(client));

            app.post('/webhooks/payment', (req, res) => {
                res.status(200).json({ status: 'order_received', orderId: req.body.orderId });
            });

            const testAppServer = http.createServer(app);
            await new Promise((resolve) => testAppServer.listen(0, '127.0.0.1', resolve));
            const appPort = testAppServer.address().port;

            try {
                // 3. Send Webhook to Developer App
                const response = await fetch(`http://127.0.0.1:${appPort}/webhooks/payment`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer customer_secret_token', // sensitive header
                        'X-Event-Type': 'invoice.paid',
                    },
                    body: JSON.stringify({ orderId: 'ord_9876', amount: 49.99 }),
                });

                const appRes = await response.json();
                assert.strictEqual(response.status, 200);
                assert.strictEqual(appRes.status, 'order_received');
                assert.strictEqual(appRes.orderId, 'ord_9876');

                // Wait briefly for asynchronous background capture transmission
                for (let i = 0; i < 20; i++) {
                    if (capturedPayload) break;
                    await new Promise((r) => setTimeout(r, 50));
                }

                assert.ok(capturedPayload, 'Webhook should be received by HookPal');
                assert.strictEqual(capturedPayload.projectId, 'project_test_1');
                assert.strictEqual(capturedPayload.method, 'POST');
                assert.strictEqual(capturedPayload.url, '/webhooks/payment');
                assert.strictEqual(capturedPayload.body.orderId, 'ord_9876');
                assert.strictEqual(capturedPayload.event, 'invoice.paid');
                assert.strictEqual(capturedPayload.headers['authorization'], undefined, 'Sensitive header must be stripped');
            } finally {
                testAppServer.close();
            }
        } finally {
            mockServer.close();
        }
    });

    it('supports blocking mode and confirms acceptance before proceeding', async () => {
        let ingestCalled = false;

        const mockServer = http.createServer((req, res) => {
            ingestCalled = true;
            res.writeHead(201, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true, eventId: 'evt_blocking' }));
        });

        await new Promise((resolve) => mockServer.listen(0, '127.0.0.1', resolve));
        const mockPort = mockServer.address().port;

        try {
            const client = new HookPalClient({
                apiKey: 'hp_live_mock_key',
                projectId: 'project_blocking',
                endpoint: `http://127.0.0.1:${mockPort}`,
                blocking: true,
            });

            const result = await client.capture({
                method: 'POST',
                url: '/test/route',
                body: { key: 'value' },
            });

            assert.strictEqual(ingestCalled, true);
            assert.strictEqual(result.success, true);
            assert.strictEqual(result.eventId, 'evt_blocking');
        } finally {
            mockServer.close();
        }
    });

    it('tolerates HookPal outage in non-blocking mode without breaking app route', async () => {
        const app = express();
        app.use(express.json());

        let errorLogged = null;
        const client = new HookPalClient({
            apiKey: 'hp_live_mock_key',
            projectId: 'project_down',
            endpoint: 'http://127.0.0.1:59999', // Non-existent port
            timeout: 500,
            retries: 0,
            blocking: false,
            onError: (err) => { errorLogged = err; },
        });

        app.use('/webhooks', hookPal(client));

        app.post('/webhooks/test', (req, res) => {
            res.status(200).json({ ok: true });
        });

        const server = http.createServer(app);
        await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
        const port = server.address().port;

        try {
            const res = await fetch(`http://127.0.0.1:${port}/webhooks/test`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ping: 'pong' }),
            });

            const data = await res.json();
            assert.strictEqual(res.status, 200);
            assert.strictEqual(data.ok, true);

            // Wait for onError notification
            for (let i = 0; i < 20; i++) {
                if (errorLogged) break;
                await new Promise((r) => setTimeout(r, 50));
            }
            assert.ok(errorLogged, 'onError callback should be invoked');
        } finally {
            server.close();
        }
    });
});
