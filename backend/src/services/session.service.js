import { prisma } from '../utils/prisma.js';
import { generateSessionToken, hashToken } from '../utils/session.js';

const SESSION_MAX_AGE_DAYS = Number(process.env.SESSION_MAX_AGE_DAYS || 7);

/**
 * Create a new session in PostgreSQL for a user.
 * Generates raw token for client cookie, stores SHA-256 hash in DB.
 *
 * @param {number} userId
 * @param {{ ipAddress?: string, userAgent?: string }} metadata
 * @returns {Promise<{ rawToken: string, session: object }>}
 */
export const createSession = async (userId, { ipAddress, userAgent } = {}) => {
    const rawToken = generateSessionToken();
    const tokenHash = hashToken(rawToken);

    const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_DAYS * 24 * 60 * 60 * 1000);

    const session = await prisma.session.create({
        data: {
            userId,
            tokenHash,
            expiresAt,
            ipAddress: ipAddress || null,
            userAgent: userAgent ? userAgent.substring(0, 500) : null,
        },
    });

    return { rawToken, session };
};

/**
 * Validate incoming raw session token.
 * Returns { user, session } if valid and not expired, or null if invalid/expired.
 *
 * @param {string} rawToken
 * @returns {Promise<{ user: object, session: object } | null>}
 */
export const validateSession = async (rawToken) => {
    if (!rawToken || typeof rawToken !== 'string') {
        return null;
    }

    try {
        const tokenHash = hashToken(rawToken);

        const session = await prisma.session.findUnique({
            where: { tokenHash },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        name: true,
                        isActive: true,
                        emailVerifiedAt: true,
                        createdAt: true,
                    },
                },
            },
        });

        if (!session) {
            return null;
        }

        const now = new Date();

        // Check if expired
        if (session.expiresAt <= now) {
            // Remove expired record opportunistically
            await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
            return null;
        }

        // Check if user is suspended/inactive
        if (!session.user || !session.user.isActive) {
            return null;
        }

        // Update lastUsedAt asynchronously (best-effort, don't block request)
        prisma.session.update({
            where: { id: session.id },
            data: { lastUsedAt: now },
        }).catch(() => {});

        return {
            session,
            user: session.user,
        };
    } catch (err) {
        return null;
    }
};

/**
 * Invalidate a session by raw token.
 *
 * @param {string} rawToken
 * @returns {Promise<boolean>}
 */
export const destroySession = async (rawToken) => {
    if (!rawToken || typeof rawToken !== 'string') {
        return false;
    }

    try {
        const tokenHash = hashToken(rawToken);
        await prisma.session.delete({
            where: { tokenHash },
        });
        return true;
    } catch {
        return false;
    }
};

/**
 * Revoke all sessions for a specific user (e.g. upon password reset).
 *
 * @param {number} userId
 * @returns {Promise<number>}
 */
export const destroyAllUserSessions = async (userId) => {
    if (!userId) return 0;
    try {
        const result = await prisma.session.deleteMany({
            where: { userId },
        });
        return result.count;
    } catch {
        return 0;
    }
};

/**
 * Clean up all expired sessions in the database.
 * @returns {Promise<number>}
 */
export const cleanupExpiredSessions = async () => {
    try {
        const result = await prisma.session.deleteMany({
            where: {
                expiresAt: {
                    lte: new Date(),
                },
            },
        });
        return result.count;
    } catch {
        return 0;
    }
};
