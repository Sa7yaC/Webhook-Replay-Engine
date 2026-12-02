import assert from 'assert';

const BASE_URL = 'http://127.0.0.1:3000/api/v1';

async function runHttpTests() {
    console.log('🌐 Starting HTTP Endpoints & Cookie Integration Tests...\n');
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

    let sessionCookie = '';
    const uniqueEmail = `http_user_${Date.now()}@example.com`;
    const password = 'SecurePassword123!';

    // 1. Unauthenticated request to protected route returns 401
    await test('GET /webhook returns 401 when no session cookie is sent', async () => {
        const res = await fetch(`${BASE_URL}/webhook`);
        assert.strictEqual(res.status, 401);
        const data = await res.json();
        assert.strictEqual(data.authenticated, false);
    });

    // 2. Unauthenticated GET /auth/me returns 401
    await test('GET /auth/me returns 401 when unauthenticated', async () => {
        const res = await fetch(`${BASE_URL}/auth/me`);
        assert.strictEqual(res.status, 401);
        const data = await res.json();
        assert.strictEqual(data.authenticated, false);
    });

    // 3. Public Webhook Ingestion works without session cookie
    let testWebhookId = `wh_ingest_${Date.now()}`;
    await test('POST /webhook/:id (Public Ingestion) succeeds without session cookie', async () => {
        const res = await fetch(`${BASE_URL}/webhook/${testWebhookId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'ExternalWebhookProvider/1.0',
            },
            body: JSON.stringify({
                event: 'payment.succeeded',
                amount: 4999,
            }),
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.success, true);
        assert.strictEqual(data.webhook_id, testWebhookId);
    });

    // 4. Register sets HTTP-only cookie and returns safe user
    await test('POST /auth/register sets HTTP-only session cookie and returns safe user', async () => {
        const res = await fetch(`${BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Origin': 'http://localhost:5173',
            },
            body: JSON.stringify({
                name: 'HTTP Tester',
                email: uniqueEmail,
                password,
            }),
        });

        assert.strictEqual(res.status, 201);
        const data = await res.json();
        assert.strictEqual(data.success, true);
        assert.strictEqual(data.user.email, uniqueEmail);
        assert.strictEqual(data.user.passwordHash, undefined);

        const setCookieHeader = res.headers.get('set-cookie');
        assert(setCookieHeader, 'Set-Cookie header must be present');
        assert(setCookieHeader.includes('hookpal_session='), 'Cookie name must be hookpal_session');
        assert(setCookieHeader.toLowerCase().includes('httponly'), 'Cookie must be HttpOnly');

        // Extract cookie
        sessionCookie = setCookieHeader.split(';')[0];
    });

    // 5. GET /auth/me with session cookie returns 200 + user
    await test('GET /auth/me with session cookie returns 200 and authenticated user', async () => {
        const res = await fetch(`${BASE_URL}/auth/me`, {
            headers: {
                'Cookie': sessionCookie,
            },
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.authenticated, true);
        assert.strictEqual(data.user.email, uniqueEmail);
    });

    // 6. GET /webhook with session cookie returns 200
    await test('GET /webhook with session cookie returns 200 webhooks list', async () => {
        const res = await fetch(`${BASE_URL}/webhook`, {
            headers: {
                'Cookie': sessionCookie,
            },
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.success, true);
        assert(Array.isArray(data.data));
    });

    // 7. POST /auth/logout clears cookie and destroys session
    await test('POST /auth/logout invalidates session and clears cookie', async () => {
        const res = await fetch(`${BASE_URL}/auth/logout`, {
            method: 'POST',
            headers: {
                'Cookie': sessionCookie,
                'Origin': 'http://localhost:5173',
            },
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.success, true);

        // Verify that same cookie now fails GET /auth/me
        const checkRes = await fetch(`${BASE_URL}/auth/me`, {
            headers: {
                'Cookie': sessionCookie,
            },
        });
        assert.strictEqual(checkRes.status, 401);
    });

    // 8. POST /auth/login restores session and sets new cookie
    await test('POST /auth/login issues new session cookie and authenticates', async () => {
        const res = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Origin': 'http://localhost:5173',
            },
            body: JSON.stringify({
                email: uniqueEmail,
                password,
            }),
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assert.strictEqual(data.success, true);
        assert.strictEqual(data.user.email, uniqueEmail);

        const newCookie = res.headers.get('set-cookie');
        assert(newCookie, 'Must set new cookie on login');
    });

    console.log(`\n========================================`);
    console.log(`HTTP RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) {
        process.exit(1);
    }
}

runHttpTests().catch((err) => {
    console.error('Fatal HTTP test error:', err);
    process.exit(1);
});
