import assert from 'assert';
import http from 'http';

process.env.ALLOW_LOCAL_TARGET_URL = 'true';

import { app } from '../app.js';
import { prisma } from '../src/utils/prisma.js';
import { registerUser } from '../src/services/auth.service.js';
import { generateApiKey } from '../src/utils/apiKey.js';

async function runIngestTests() {
    console.log('🧪 Starting Project API Key & SDK Ingestion Test Suite...\n');
    let passed = 0;
    let failed = 0;

    const test = async (name, fn) => {
        try {
            await fn();
            console.log(`  ✅ ${name}`);
            passed++;
        } catch (err) {
            console.error(`  ❌ ${name}:`, err.message);
            failed++;
        }
    };

    // Spin up test server
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;
    const baseUrl = `http://127.0.0.1:${port}/api/v1`;

    try {
        // Setup: Create test user, verify email, and get default project
        const uniqueEmail = `sdk_user_${Date.now()}@example.com`;
        const { user } = await registerUser({
            name: 'SDK Developer',
            email: uniqueEmail,
            password: 'StrongPassword123!',
        });
        await prisma.user.update({
            where: { id: user.id },
            data: { emailVerifiedAt: new Date() },
        });

        const project = await prisma.project.findFirst({
            where: { userId: user.id },
        });
        assert.ok(project, 'Default project should be created');

        // Create active API key for Project
        const { rawKey, keyPrefix, keyHash } = generateApiKey();
        const activeKey = await prisma.projectApiKey.create({
            data: {
                projectId: project.id,
                name: 'Test SDK Key',
                keyHash,
                keyPrefix,
                isActive: true,
            },
        });

        // Create revoked API key
        const revokedKeyGen = generateApiKey();
        await prisma.projectApiKey.create({
            data: {
                projectId: project.id,
                name: 'Revoked Key',
                keyHash: revokedKeyGen.keyHash,
                keyPrefix: revokedKeyGen.keyPrefix,
                isActive: false,
                revokedAt: new Date(),
            },
        });

        // 1. Missing API Key
        await test('POST /ingest returns 401 when API key is missing', async () => {
            const res = await fetch(`${baseUrl}/ingest`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ body: { test: true } }),
            });
            assert.strictEqual(res.status, 401);
            const data = await res.json();
            assert.strictEqual(data.success, false);
        });

        // 2. Invalid API Key
        await test('POST /ingest returns 401 for invalid API key format or unknown key', async () => {
            const res = await fetch(`${baseUrl}/ingest`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer hp_live_unknownkey1234567890abcdef',
                },
                body: JSON.stringify({ body: { test: true } }),
            });
            assert.strictEqual(res.status, 401);
            const data = await res.json();
            assert.strictEqual(data.success, false);
        });

        // 3. Revoked API Key
        await test('POST /ingest returns 401 for revoked API key', async () => {
            const res = await fetch(`${baseUrl}/ingest`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${revokedKeyGen.rawKey}`,
                },
                body: JSON.stringify({ body: { test: true } }),
            });
            assert.strictEqual(res.status, 401);
        });

        // 4. Mismatched Project ID (Cross-project tampering prevention)
        await test('POST /ingest returns 403 when projectId does not match API key project', async () => {
            const res = await fetch(`${baseUrl}/ingest`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${rawKey}`,
                },
                body: JSON.stringify({
                    projectId: 'project_completely_different_99999',
                    body: { event: 'tampered' },
                }),
            });
            assert.strictEqual(res.status, 403);
            const data = await res.json();
            assert.strictEqual(data.success, false);
        });

        // 5. Oversized Webhook Payload
        await test('POST /ingest returns 413 when payload exceeds 20 KB', async () => {
            const giantPayload = {
                data: 'A'.repeat(25 * 1024), // 25 KB
            };
            const res = await fetch(`${baseUrl}/ingest`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${rawKey}`,
                },
                body: JSON.stringify({ body: giantPayload }),
            });
            assert.strictEqual(res.status, 413);
        });

        // 6. Successful SDK Ingestion
        let storedEventId = `evt_test_${Date.now()}`;
        let createdWebhookRecordId = null;

        await test('POST /ingest stores webhook with headers, body, method, url, and project association', async () => {
            const res = await fetch(`${baseUrl}/ingest`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${rawKey}`,
                },
                body: JSON.stringify({
                    projectId: project.publicId || project.id,
                    eventId: storedEventId,
                    method: 'PUT',
                    url: '/webhooks/order-update',
                    headers: {
                        'content-type': 'application/json',
                        'x-provider': 'Stripe',
                    },
                    body: {
                        event: 'charge.succeeded',
                        amount: 2500,
                    },
                    event: 'charge.succeeded',
                    receivedAt: new Date().toISOString(),
                }),
            });

            assert.strictEqual(res.status, 201);
            const data = await res.json();
            assert.strictEqual(data.success, true);
            assert.strictEqual(data.eventId, storedEventId);
            createdWebhookRecordId = data.id;

            // Verify in database
            const dbRecord = await prisma.webhook.findUnique({
                where: { id: createdWebhookRecordId },
            });
            assert.ok(dbRecord, 'Record must exist in DB');
            assert.strictEqual(dbRecord.projectId, project.id);
            assert.strictEqual(dbRecord.method, 'PUT');
            assert.strictEqual(dbRecord.url, '/webhooks/order-update');
            assert.strictEqual(dbRecord.event, 'charge.succeeded');
            assert.strictEqual(dbRecord.body.amount, 2500);
        });

        // 7. Backward Compatibility: Legacy public endpoint still functions
        await test('Legacy POST /webhook/:id succeeds without API key', async () => {
            const legacyId = `legacy_${Date.now()}`;
            const res = await fetch(`${baseUrl}/webhook/${legacyId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ legacy: true }),
            });
            assert.strictEqual(res.status, 200);
            const data = await res.json();
            assert.strictEqual(data.success, true);
            assert.strictEqual(data.webhook_id, legacyId);
        });

        // 8. Replay preserves original HTTP method (e.g. PUT)
        await test('Replay engine faithfully executes original HTTP method (PUT)', async () => {
            let receivedReplayMethod = null;
            let receivedReplayBody = null;

            // Target receiver
            const receiverServer = http.createServer((req, res) => {
                receivedReplayMethod = req.method;
                let raw = '';
                req.on('data', (c) => { raw += c; });
                req.on('end', () => {
                    receivedReplayBody = raw;
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ replayed: true }));
                });
            });

            await new Promise((resolve) => receiverServer.listen(0, '127.0.0.1', resolve));
            const receiverPort = receiverServer.address().port;

            try {
                // Log in user to obtain session cookie for replay route
                const loginRes = await fetch(`${baseUrl}/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: uniqueEmail, password: 'StrongPassword123!' }),
                });
                const cookie = loginRes.headers.get('set-cookie');

                // Trigger replay
                const replayRes = await fetch(`${baseUrl}/webhook/${storedEventId}/replay`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Cookie': cookie,
                        'Origin': 'http://localhost:3000',
                    },
                    body: JSON.stringify({
                        targetUrl: `http://127.0.0.1:${receiverPort}/receiver`,
                    }),
                });

                assert.strictEqual(replayRes.status, 200);
                const replayData = await replayRes.json();
                assert.strictEqual(replayData.success, true);
                assert.strictEqual(replayData.status, 200);

                assert.strictEqual(receivedReplayMethod, 'PUT', 'Replay must preserve PUT method');
                assert.ok(receivedReplayBody.includes('charge.succeeded'), 'Replay must send body');
            } finally {
                receiverServer.close();
            }
        });

    } finally {
        server.close();
    }

    console.log(`\n========================================`);
    console.log(`RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
}

runIngestTests().catch((err) => {
    console.error('Test suite failed:', err);
    process.exit(1);
});
