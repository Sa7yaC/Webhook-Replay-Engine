import crypto from 'crypto';
import { prisma } from '../utils/prisma.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { normalizeEmail, isValidEmail, validatePassword, validateName } from '../utils/validation.js';
import { createSession, destroySession, destroyAllUserSessions } from './session.service.js';
import { sendPasswordResetEmail, sendVerificationEmail } from './email.service.js';
import { hashToken } from '../utils/session.js';

const VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Create a fresh email verification token for a user, replacing prior unused tokens.
 */
const issueVerificationToken = async (tx, userId) => {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);

    await tx.emailVerificationToken.deleteMany({
        where: { userId },
    });

    await tx.emailVerificationToken.create({
        data: {
            userId,
            tokenHash,
            expiresAt,
        },
    });

    return rawToken;
};

/**
 * Format user fields safe for client responses.
 */
const toSafeUser = (user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerifiedAt: user.emailVerifiedAt,
    createdAt: user.createdAt,
});

/**
 * Register a new user with email and password.
 * Issues an email verification token and sends a verification email via Resend.
 * Accounts cannot sign in until their email is verified.
 *
 * @param {{ name: string, email: string, password: string }} params
 */
export const registerUser = async ({ name, email, password }) => {
    // 1. Validation
    const nameValidation = validateName(name);
    if (!nameValidation.valid) {
        const error = new Error(nameValidation.message);
        error.statusCode = 400;
        throw error;
    }

    const normalizedEmail = normalizeEmail(email);
    if (!isValidEmail(normalizedEmail)) {
        const error = new Error('Invalid email format');
        error.statusCode = 400;
        throw error;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
        const error = new Error(passwordValidation.message);
        error.statusCode = 400;
        throw error;
    }

    // 2. Check if email already in use
    const existingUser = await prisma.user.findUnique({
        where: { email: normalizedEmail },
    });

    if (existingUser && existingUser.emailVerifiedAt) {
        const error = new Error('An account with this email already exists');
        error.statusCode = 409;
        throw error;
    }

    // 3. Hash password using Argon2id
    const passwordHash = await hashPassword(password);

    // 4. Create or refresh unverified User + default Project + verification token
    const isNewUser = !existingUser;
    const { user, rawVerificationToken } = await prisma.$transaction(async (tx) => {
        let targetUser;

        if (existingUser) {
            targetUser = await tx.user.update({
                where: { id: existingUser.id },
                data: {
                    name: name.trim(),
                    passwordHash,
                },
            });
        } else {
            targetUser = await tx.user.create({
                data: {
                    name: name.trim(),
                    email: normalizedEmail,
                    passwordHash,
                    isActive: true,
                },
            });

            // Initialize default workspace project
            await tx.project.create({
                data: {
                    userId: targetUser.id,
                    name: 'Default Project',
                    publicId: `project_${crypto.randomBytes(8).toString('hex')}`,
                },
            });
        }

        const rawToken = await issueVerificationToken(tx, targetUser.id);
        return { user: targetUser, rawVerificationToken: rawToken };
    });

    // 5. Send verification email via Resend; roll back new unverified user on delivery failure
    try {
        await sendVerificationEmail({
            email: user.email,
            token: rawVerificationToken,
            name: user.name,
        });
    } catch (emailError) {
        if (isNewUser) {
            await prisma.user.delete({ where: { id: user.id } }).catch(() => {});
        }
        throw emailError;
    }

    return {
        requiresVerification: true,
        user: toSafeUser(user),
        message: 'Verification email sent. Please check your inbox to activate your account.',
    };
};

/**
 * Verify a user's email address using a verification token and start an active session.
 *
 * @param {{ token: string, ipAddress?: string, userAgent?: string }} params
 */
export const verifyEmailWithToken = async ({ token, ipAddress, userAgent }) => {
    if (!token || typeof token !== 'string') {
        const error = new Error('Verification link is invalid or expired.');
        error.statusCode = 400;
        throw error;
    }

    const tokenHash = hashToken(token.trim());
    const now = new Date();

    const record = await prisma.emailVerificationToken.findUnique({
        where: { tokenHash },
        include: { user: true },
    });

    if (!record || record.expiresAt <= now || !record.user || !record.user.isActive) {
        const error = new Error('Verification link is invalid or has expired. Please request a new one.');
        error.statusCode = 400;
        throw error;
    }

    const verifiedUser = await prisma.$transaction(async (tx) => {
        const updated = await tx.user.update({
            where: { id: record.userId },
            data: {
                emailVerifiedAt: record.user.emailVerifiedAt || now,
                lastLoginAt: now,
            },
        });

        await tx.emailVerificationToken.deleteMany({
            where: { userId: record.userId },
        });

        return updated;
    });

    const { rawToken } = await createSession(verifiedUser.id, { ipAddress, userAgent });

    return {
        user: toSafeUser(verifiedUser),
        rawSessionToken: rawToken,
    };
};

/**
 * Resend verification email for an unverified account.
 *
 * @param {string} email
 */
export const resendVerificationEmail = async (email) => {
    const normalizedEmail = normalizeEmail(email);
    if (!isValidEmail(normalizedEmail)) {
        const error = new Error('Please provide a valid email address.');
        error.statusCode = 400;
        throw error;
    }

    const user = await prisma.user.findUnique({
        where: { email: normalizedEmail },
    });

    if (user && user.isActive && !user.emailVerifiedAt) {
        const rawToken = await prisma.$transaction((tx) => issueVerificationToken(tx, user.id));
        await sendVerificationEmail({
            email: user.email,
            token: rawToken,
            name: user.name,
        });
    }

    return {
        message: 'If an unverified account exists for this email, a verification link has been sent.',
    };
};

/**
 * Authenticate existing user with email and password.
 * Blocks login until email address is verified.
 *
 * @param {{ email: string, password: string, ipAddress?: string, userAgent?: string }} params
 */
export const loginUser = async ({ email, password, ipAddress, userAgent }) => {
    const normalizedEmail = normalizeEmail(email);

    if (!isValidEmail(normalizedEmail) || !password) {
        const error = new Error('Invalid email or password.');
        error.statusCode = 401;
        throw error;
    }

    const user = await prisma.user.findUnique({
        where: { email: normalizedEmail },
    });

    // Uniform failure behavior against enumeration
    if (!user || !user.passwordHash || !user.isActive) {
        const error = new Error('Invalid email or password.');
        error.statusCode = 401;
        throw error;
    }

    const isValidPassword = await verifyPassword(password, user.passwordHash);
    if (!isValidPassword) {
        const error = new Error('Invalid email or password.');
        error.statusCode = 401;
        throw error;
    }

    if (!user.emailVerifiedAt) {
        const error = new Error('Please verify your email address before signing in. Check your inbox or request a new verification link.');
        error.statusCode = 403;
        error.code = 'EMAIL_NOT_VERIFIED';
        throw error;
    }

    // Update lastLoginAt
    const now = new Date();
    await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: now },
    });

    // Create session
    const { rawToken } = await createSession(user.id, { ipAddress, userAgent });

    return {
        user: toSafeUser(user),
        rawSessionToken: rawToken,
    };
};

/**
 * Initiate password reset request.
 * Emits a generic response regardless of whether the account exists.
 *
 * @param {string} email
 */
export const requestPasswordReset = async (email) => {
    const normalizedEmail = normalizeEmail(email);
    if (!isValidEmail(normalizedEmail)) {
        return { message: 'If an account exists for this email, a password reset link has been sent.' };
    }

    const user = await prisma.user.findUnique({
        where: { email: normalizedEmail },
    });

    if (user && user.isActive) {
        // Generate secure 32-byte reset token
        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = hashToken(rawToken);
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiration

        await prisma.passwordResetToken.create({
            data: {
                userId: user.id,
                tokenHash,
                expiresAt,
            },
        });

        // Send email
        await sendPasswordResetEmail({ email: user.email, token: rawToken }).catch(() => {});
    }

    return { message: 'If an account exists for this email, a password reset link has been sent.' };
};

/**
 * Reset password using valid, unexpired token.
 * Revokes all existing user sessions upon completion.
 *
 * @param {{ token: string, password: string }} params
 */
export const resetPasswordWithToken = async ({ token, password }) => {
    if (!token || typeof token !== 'string') {
        const error = new Error('Invalid or expired reset token');
        error.statusCode = 400;
        throw error;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
        const error = new Error(passwordValidation.message);
        error.statusCode = 400;
        throw error;
    }

    const tokenHash = hashToken(token);
    const now = new Date();

    const resetRecord = await prisma.passwordResetToken.findUnique({
        where: { tokenHash },
    });

    if (!resetRecord || resetRecord.usedAt !== null || resetRecord.expiresAt <= now) {
        const error = new Error('Invalid or expired reset token');
        error.statusCode = 400;
        throw error;
    }

    // Hash new password
    const newPasswordHash = await hashPassword(password);

    // Update user password and mark token used
    await prisma.$transaction(async (tx) => {
        await tx.user.update({
            where: { id: resetRecord.userId },
            data: { passwordHash: newPasswordHash },
        });

        await tx.passwordResetToken.update({
            where: { id: resetRecord.id },
            data: { usedAt: now },
        });

        // Revoke all existing sessions for this user across all devices
        await tx.session.deleteMany({
            where: { userId: resetRecord.userId },
        });
    });

    return { success: true, message: 'Password has been reset successfully. Please log in with your new password.' };
};
