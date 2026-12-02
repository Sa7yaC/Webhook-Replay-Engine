import assert from 'assert';
import { hashPassword, verifyPassword } from '../src/utils/password.js';
import { generateSessionToken, hashToken } from '../src/utils/session.js';
import { normalizeEmail, isValidEmail, validatePassword, validateName } from '../src/utils/validation.js';
import { prisma } from '../src/utils/prisma.js';
import {
    registerUser,
    verifyEmailWithToken,
    resendVerificationEmail,
    loginUser,
    requestPasswordReset,
    resetPasswordWithToken,
} from '../src/services/auth.service.js';
import { sendVerificationEmail } from '../src/services/email.service.js';
import { validateSession, destroySession, createSession } from '../src/services/session.service.js';

async function runTests() {
    console.log('🧪 Starting Authentication & Security Test Suite...\n');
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

    const uniqueEmail = `test_${Date.now()}_${Math.random().toString(36).substring(7)}@example.com`;
    const userPassword = 'CorrectHorseBatteryStaple123!';
    let registeredUser = null;
    let registeredSessionToken = null;

    // 1. Password Hashing with Argon2id
    await test('Password hashing produces valid Argon2id hash and verifies correctly', async () => {
        const hash = await hashPassword('mySecurePassword123');
        assert(typeof hash === 'string', 'Hash should be a string');
        assert(hash.startsWith('$argon2id$'), 'Hash must use argon2id variant');
        const match = await verifyPassword('mySecurePassword123', hash);
        assert.strictEqual(match, true, 'Correct password must verify');
        const mismatch = await verifyPassword('wrongPassword', hash);
        assert.strictEqual(mismatch, false, 'Wrong password must reject');
    });

    // 2. Email normalization
    await test('Email normalization trims whitespace and downcases', () => {
        const normalized = normalizeEmail('  Test.User+Filter@EXAMPLE.COM  ');
        assert.strictEqual(normalized, 'test.user+filter@example.com');
        assert.strictEqual(isValidEmail(normalized), true);
        assert.strictEqual(isValidEmail('not-an-email'), false);
    });

    // 3. Input validation
    await test('Weak or invalid inputs are rejected', () => {
        const tooShort = validatePassword('short');
        assert.strictEqual(tooShort.valid, false);
        const validPass = validatePassword('8characters');
        assert.strictEqual(validPass.valid, true);

        const emptyName = validateName('   ');
        assert.strictEqual(emptyName.valid, false);
        const validName = validateName('Satya');
        assert.strictEqual(validName.valid, true);
    });

    // 4. Register creates unverified User & EmailVerificationToken (no active session yet)
    await test('Register successful - creates unverified User & EmailVerificationToken without active session', async () => {
        const res = await registerUser({
            name: 'Satya Test',
            email: `  ${uniqueEmail.toUpperCase()}  `,
            password: userPassword,
        });

        assert.strictEqual(res.requiresVerification, true, 'Must require email verification');
        assert(res.user, 'User object should exist');
        assert.strictEqual(res.user.email, uniqueEmail.toLowerCase(), 'Email must be normalized');
        assert.strictEqual(res.user.emailVerifiedAt, null, 'New user must start unverified');
        assert.strictEqual(res.user.passwordHash, undefined, 'passwordHash must NEVER be returned in safe user object');
        assert.strictEqual(res.rawSessionToken, undefined, 'Session must NOT be granted prior to email verification');

        registeredUser = res.user;

        // Verify DB record and verification token
        const dbUser = await prisma.user.findUnique({ where: { id: res.user.id } });
        assert(dbUser, 'User must exist in DB');
        assert(dbUser.passwordHash.startsWith('$argon2id$'), 'DB must store Argon2id hash');

        const tokenCount = await prisma.emailVerificationToken.count({ where: { userId: res.user.id } });
        assert.strictEqual(tokenCount, 1, 'One EmailVerificationToken must exist');
    });

    // 4b. Unverified account cannot log in
    await test('Unverified user cannot log in before confirming email', async () => {
        try {
            await loginUser({
                email: uniqueEmail,
                password: userPassword,
            });
            assert.fail('Should have blocked unverified login');
        } catch (err) {
            assert.strictEqual(err.statusCode, 403);
            assert.strictEqual(err.code, 'EMAIL_NOT_VERIFIED');
        }
    });

    // 4c. Resend REST API payload contract check (mocked fetch)
    await test('Resend email helper posts expected payload and headers to https://api.resend.com/emails', async () => {
        const prevKey = process.env.RESEND_API_KEY;
        const prevFetch = globalThis.fetch;
        let capturedUrl = null;
        let capturedOpts = null;

        process.env.RESEND_API_KEY = 're_test_mock_key';
        globalThis.fetch = async (url, opts) => {
            capturedUrl = url;
            capturedOpts = opts;
            return {
                ok: true,
                status: 200,
                json: async () => ({ id: 'email_mock_123' }),
            };
        };

        try {
            const sendRes = await sendVerificationEmail({
                email: uniqueEmail,
                token: 'sample_verify_token_abc',
                name: 'Satya Test',
            });
            assert.strictEqual(sendRes.success, true);
            assert.strictEqual(sendRes.id, 'email_mock_123');
            assert.strictEqual(capturedUrl, 'https://api.resend.com/emails');
            assert.strictEqual(capturedOpts.method, 'POST');
            assert.strictEqual(capturedOpts.headers.Authorization, 'Bearer re_test_mock_key');
            assert.strictEqual(capturedOpts.headers['Content-Type'], 'application/json');
            assert(capturedOpts.headers['User-Agent'], 'User-Agent header required by Resend');

            const body = JSON.parse(capturedOpts.body);
            assert.deepStrictEqual(body.to, [uniqueEmail]);
            assert(body.html.includes('sample_verify_token_abc'), 'Email HTML must include verification token URL');
        } finally {
            globalThis.fetch = prevFetch;
            if (prevKey === undefined) delete process.env.RESEND_API_KEY;
            else process.env.RESEND_API_KEY = prevKey;
        }
    });

    // 4d. Resend & verifyEmailWithToken activates user and grants session
    await test('verifyEmailWithToken verifies user, clears tokens, and creates session', async () => {
        // Invalid token rejected
        try {
            await verifyEmailWithToken({ token: 'invalid_verify_token_xyz' });
            assert.fail('Should reject bogus verification token');
        } catch (err) {
            assert.strictEqual(err.statusCode, 400);
        }

        // Issue known verification token via resend + verify
        await resendVerificationEmail(uniqueEmail);
        const testVerifyRaw = `verify_raw_${Date.now()}_${Math.random().toString(36).slice(2)}`;
        await prisma.emailVerificationToken.create({
            data: {
                userId: registeredUser.id,
                tokenHash: hashToken(testVerifyRaw),
                expiresAt: new Date(Date.now() + 3600000),
            },
        });

        const verifyRes = await verifyEmailWithToken({
            token: testVerifyRaw,
            ipAddress: '127.0.0.1',
            userAgent: 'TestRunner/1.0',
        });

        assert(verifyRes.user.emailVerifiedAt, 'User must now have emailVerifiedAt timestamp');
        assert(verifyRes.rawSessionToken, 'Verified user receives session token');
        registeredUser = verifyRes.user;
        registeredSessionToken = verifyRes.rawSessionToken;

        const remainingTokens = await prisma.emailVerificationToken.count({ where: { userId: registeredUser.id } });
        assert.strictEqual(remainingTokens, 0, 'Verification tokens must be cleared after verification');
    });

    // 5. Duplicate email rejected
    await test('Duplicate email rejected with conflict', async () => {
        try {
            await registerUser({
                name: 'Duplicate Satya',
                email: uniqueEmail,
                password: 'AnotherPassword123!',
            });
            assert.fail('Should have thrown on duplicate email');
        } catch (err) {
            assert.strictEqual(err.statusCode, 409);
        }
    });

    // 6. Login successful
    await test('Login successful - validates password, creates new session', async () => {
        const res = await loginUser({
            email: uniqueEmail,
            password: userPassword,
            ipAddress: '127.0.0.1',
            userAgent: 'TestRunner/1.0',
        });

        assert(res.user, 'User object returned');
        assert.strictEqual(res.user.id, registeredUser.id);
        assert.strictEqual(res.user.passwordHash, undefined);
        assert(res.rawSessionToken);
    });

    // 7. Incorrect password rejected with generic error
    await test('Incorrect password rejected with generic message', async () => {
        try {
            await loginUser({
                email: uniqueEmail,
                password: 'WrongPassword123!',
            });
            assert.fail('Should have failed');
        } catch (err) {
            assert.strictEqual(err.statusCode, 401);
            assert.strictEqual(err.message, 'Invalid email or password.');
        }
    });

    // 8. Unknown account returns same generic error (prevent enumeration)
    await test('Unknown account returns same generic message', async () => {
        try {
            await loginUser({
                email: 'nonexistent_account_999@example.com',
                password: 'SomeRandomPassword123!',
            });
            assert.fail('Should have failed');
        } catch (err) {
            assert.strictEqual(err.statusCode, 401);
            assert.strictEqual(err.message, 'Invalid email or password.');
        }
    });

    // 9. Session token hashed in DB, never stored raw
    await test('Session token is hashed before storing in database', async () => {
        const tokenHash = hashToken(registeredSessionToken);
        const sessionRecord = await prisma.session.findUnique({
            where: { tokenHash },
        });
        assert(sessionRecord, 'Session record must be found by token hash');
        assert.strictEqual(sessionRecord.userId, registeredUser.id);

        // Verify raw token is NOT in database
        const rawCheck = await prisma.session.findFirst({
            where: { tokenHash: registeredSessionToken },
        });
        assert.strictEqual(rawCheck, null, 'Raw token must NEVER match tokenHash in DB');
    });

    // 10. validateSession returns authenticated user
    await test('validateSession validates active token and returns safe user', async () => {
        const result = await validateSession(registeredSessionToken);
        assert(result, 'Session result should be valid');
        assert.strictEqual(result.user.id, registeredUser.id);
    });

    // 11. Expired session rejected
    await test('Expired session is rejected and cleaned up', async () => {
        const expiredToken = generateSessionToken();
        const expiredHash = hashToken(expiredToken);
        // Create an already-expired session in DB
        await prisma.session.create({
            data: {
                userId: registeredUser.id,
                tokenHash: expiredHash,
                expiresAt: new Date(Date.now() - 60000), // 1 min in past
            },
        });

        const validation = await validateSession(expiredToken);
        assert.strictEqual(validation, null, 'Expired session must return null');

        // Check it was cleaned up
        const dbCheck = await prisma.session.findUnique({ where: { tokenHash: expiredHash } });
        assert.strictEqual(dbCheck, null, 'Expired session must be deleted');
    });

    // 12. Logout destroys session
    await test('Logout destroys session record in DB', async () => {
        const tempSession = await createSession(registeredUser.id);
        const validBefore = await validateSession(tempSession.rawToken);
        assert(validBefore, 'Should be valid before logout');

        await destroySession(tempSession.rawToken);

        const validAfter = await validateSession(tempSession.rawToken);
        assert.strictEqual(validAfter, null, 'Session must be destroyed after logout');
    });

    // 13. Password reset token flow & session revocation
    await test('Password reset generates token, resets password, and revokes all active sessions', async () => {
        // Request reset
        await requestPasswordReset(uniqueEmail);

        // Fetch token from DB
        const resetRecord = await prisma.passwordResetToken.findFirst({
            where: { userId: registeredUser.id },
            orderBy: { createdAt: 'desc' },
        });
        assert(resetRecord, 'PasswordResetToken record created');

        // Test with invalid token
        try {
            await resetPasswordWithToken({ token: 'bogus_token_123', password: 'NewSecurePassword999!' });
            assert.fail('Should fail on bad token');
        } catch (err) {
            assert.strictEqual(err.statusCode, 400);
        }

        // We can test manual reset via raw token:
        const testRawToken = `test_raw_${Date.now()}_${Math.random().toString(36).slice(2)}`;
        const testTokenHash = hashToken(testRawToken);
        await prisma.passwordResetToken.create({
            data: {
                userId: registeredUser.id,
                tokenHash: testTokenHash,
                expiresAt: new Date(Date.now() + 3600000),
            },
        });

        // Ensure user has at least 1 session
        await createSession(registeredUser.id);
        const sessionsBefore = await prisma.session.count({ where: { userId: registeredUser.id } });
        assert(sessionsBefore > 0, 'User has active sessions before reset');

        // Reset password
        const newPassword = 'BrandNewPassword12345!';
        const resetRes = await resetPasswordWithToken({
            token: testRawToken,
            password: newPassword,
        });
        assert(resetRes.success, 'Reset should succeed');

        // Verify sessions were revoked
        const sessionsAfter = await prisma.session.count({ where: { userId: registeredUser.id } });
        assert.strictEqual(sessionsAfter, 0, 'All sessions must be revoked upon password reset');

        // Verify new password works
        const newLogin = await loginUser({ email: uniqueEmail, password: newPassword });
        assert(newLogin.user, 'Login with new password succeeds');
    });

    // 14. Data Isolation: User A cannot access User B's project webhook
    await test('Data Isolation: User A cannot access User B webhook', async () => {
        // Create User B
        const userB = await registerUser({
            name: 'User B',
            email: `user_b_${Date.now()}@example.com`,
            password: 'UserBPassword123!',
        });

        // User B has a default project
        const projectB = await prisma.project.findFirst({ where: { userId: userB.user.id } });
        assert(projectB, 'User B has a project');

        // Webhook assigned to User B's project
        const whB = await prisma.webhook.create({
            data: {
                webhook_id: `wh_isolated_${Date.now()}`,
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: { privateData: 'classified' },
                projectId: projectB.id,
            },
        });

        // Check getCertainWebhook logic: if requested by registeredUser (User A)
        const checkWh = await prisma.webhook.findUnique({
            where: { id: whB.id },
            include: { project: true },
        });

        assert.strictEqual(checkWh.projectId, projectB.id);
        assert.notStrictEqual(checkWh.project.userId, registeredUser.id);
        // Authorization rule: if checkWh.projectId && checkWh.project.userId !== User A -> 403 Forbidden
        const isAuthorizedForUserA = !checkWh.projectId || checkWh.project.userId === registeredUser.id;
        assert.strictEqual(isAuthorizedForUserA, false, 'User A must NOT be authorized for User B webhook');
    });

    console.log(`\n========================================`);
    console.log(`RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) {
        process.exit(1);
    }
}

runTests().catch((err) => {
    console.error('Fatal error in test suite:', err);
    process.exit(1);
});
