import assert from 'assert';
import http from 'http';
import express from 'express';

process.env.ALLOW_LOCAL_TARGET_URL = 'true';

import { app as backendApp } from '../app.js';
import { prisma } from '../src/utils/prisma.js';
import { registerUser, verifyEmailWithToken } from '../src/services/auth.service.js';
import { hashToken } from '../src/utils/session.js';
import { hookPal } from '../../sdk/src/index.js';

async function runE2E() {
    console.log('🚀 Starting End-to-End HookPal SDK Integration & Replay Workflow...\n');

    // 1. Start HookPal Backend Server
    const backendServer = http.createServer(backendApp);
    await new Promise((resolve) => backendServer.listen(0, '127.0.0.1', resolve));
    const backendPort = backendServer.address().port;
    const backendUrl = `http://127.0.0.1:${backendPort}/api/v1`;
    console.log(`  1. HookPal Backend running on port ${backendPort}`);

    // 2. Register User, Verify Email & Obtain Project & API Key
    const testEmail = `e2e_dev_${Date.now()}@example.com`;
    const regRes = await registerUser({
        name: 'E2E Developer',
        email: testEmail,
        password: 'SuperSecurePassword123!',
    });

    const e2eVerifyToken = `e2e_verify_${Date.now()}`;
    await prisma.emailVerificationToken.create({
        data: {
            userId: regRes.user.id,
            tokenHash: hashToken(e2eVerifyToken),
            expiresAt: new Date(Date.now() + 3600000),
        },
    });
    const { user, rawSessionToken } = await verifyEmailWithToken({ token: e2eVerifyToken });

    const project = await prisma.project.findFirst({
        where: { userId: user.id },
    });
    assert.ok(project, 'User must have a default project');
    console.log(`  2. Created Project: ID ${project.id}, publicId: ${project.publicId}`);

    // Generate API Key via authenticated backend endpoint
    const keyRes = await fetch(`${backendUrl}/projects/${project.id}/keys`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Cookie': `hookpal_session=${rawSessionToken}`,
            'Origin': 'http://localhost:3000',
        },
        body: JSON.stringify({ name: 'E2E Production Key' }),
    });
    assert.strictEqual(keyRes.status, 201);
    const keyData = await keyRes.json();
    const apiKey = keyData.data.apiKey;
    assert.ok(apiKey.startsWith('hp_live_'), 'Key must have hp_live_ prefix');
    console.log(`  3. Generated API Key: ${keyData.data.keyPrefix}`);

    // 3. Start Developer's Express App with @hookpal/sdk middleware
    const devApp = express();
    devApp.use(express.json());

    devApp.use(
        '/webhooks',
        hookPal({
            apiKey,
            projectId: project.publicId || project.id,
            endpoint: `http://127.0.0.1:${backendPort}`,
            blocking: false,
        })
    );

    let devAppReceivedWebhook = false;
    devApp.post('/webhooks/payment', (req, res) => {
        devAppReceivedWebhook = true;
        res.status(200).json({ status: 'success', paymentId: req.body.paymentId });
    });

    const devServer = http.createServer(devApp);
    await new Promise((resolve) => devServer.listen(0, '127.0.0.1', resolve));
    const devPort = devServer.address().port;
    console.log(`  4. Developer Express App listening on port ${devPort}`);

    try {
        // 4. Send Webhook to Developer Application
        const incomingWebhookPayload = {
            paymentId: 'pay_live_778899',
            amount: 15000,
            currency: 'USD',
            customer: { id: 'cust_123', email: 'buyer@example.com' },
        };

        const devResponse = await fetch(`http://127.0.0.1:${devPort}/webhooks/payment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Event-Type': 'payment.succeeded',
                'Authorization': 'Bearer customer_app_secret', // Should be stripped
            },
            body: JSON.stringify(incomingWebhookPayload),
        });

        assert.strictEqual(devResponse.status, 200);
        const devResBody = await devResponse.json();
        assert.strictEqual(devResBody.status, 'success');
        assert.strictEqual(devResBody.paymentId, 'pay_live_778899');
        assert.strictEqual(devAppReceivedWebhook, true);
        console.log('  5. Developer application processed webhook successfully without alteration');

        // 5. Verify Webhook Ingestion into HookPal PostgreSQL
        let ingestedWebhook = null;
        for (let i = 0; i < 30; i++) {
            ingestedWebhook = await prisma.webhook.findFirst({
                where: {
                    projectId: project.id,
                    url: '/webhooks/payment',
                },
                orderBy: { received_at: 'desc' },
            });
            if (ingestedWebhook) break;
            await new Promise((r) => setTimeout(r, 100));
        }

        assert.ok(ingestedWebhook, 'Captured webhook must exist in HookPal database');
        assert.strictEqual(ingestedWebhook.method, 'POST');
        assert.strictEqual(ingestedWebhook.body.paymentId, 'pay_live_778899');
        assert.strictEqual(ingestedWebhook.event, 'payment.succeeded');
        assert.strictEqual(ingestedWebhook.headers['authorization'], undefined, 'Sensitive header stripped');
        console.log(`  6. HookPal persisted event ${ingestedWebhook.webhook_id} in PostgreSQL with Project ID ${ingestedWebhook.projectId}`);

        // 6. Test Replay Engine on Captured Webhook
        let receiverGotReplay = false;
        let replayReceivedBody = null;

        const targetReceiver = http.createServer((req, res) => {
            receiverGotReplay = true;
            let data = '';
            req.on('data', (c) => { data += c; });
            req.on('end', () => {
                replayReceivedBody = JSON.parse(data);
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ acknowledged: true }));
            });
        });

        await new Promise((resolve) => targetReceiver.listen(0, '127.0.0.1', resolve));
        const receiverPort = targetReceiver.address().port;
        const targetUrl = `http://127.0.0.1:${receiverPort}/replayed-event`;

        try {
            const replayRes = await fetch(`${backendUrl}/webhook/${ingestedWebhook.webhook_id}/replay`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Cookie': `hookpal_session=${rawSessionToken}`,
                    'Origin': 'http://localhost:3000',
                },
                body: JSON.stringify({ targetUrl }),
            });

            assert.strictEqual(replayRes.status, 200);
            const replayResult = await replayRes.json();
            assert.strictEqual(replayResult.success, true);
            assert.strictEqual(replayResult.status, 200);
            assert.strictEqual(receiverGotReplay, true);
            assert.strictEqual(replayReceivedBody.paymentId, 'pay_live_778899');
            console.log(`  7. Replayed event successfully to ${targetUrl} (Duration: ${replayResult.duration})`);

            // Verify replay record in DB
            const replayRecord = await prisma.replay.findFirst({
                where: { webhook_id: ingestedWebhook.webhook_id },
            });
            assert.ok(replayRecord, 'Replay record must exist in DB');
            assert.strictEqual(replayRecord.status_code, 200);
            assert.strictEqual(replayRecord.success, true);
            console.log(`  8. Replay record stored in DB with status 200`);

        } finally {
            targetReceiver.close();
        }

    } finally {
        devServer.close();
        backendServer.close();
    }

    console.log('\n🎉 ALL END-TO-END WORKFLOW VERIFICATIONS PASSED SUCCESSFULLY!\n');
}

runE2E().catch((err) => {
    console.error('E2E workflow failed:', err);
    process.exit(1);
});
