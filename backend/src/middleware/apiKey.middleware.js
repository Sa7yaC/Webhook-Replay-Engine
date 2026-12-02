import { prisma } from '../utils/prisma.js';
import { hashApiKey, extractApiKeyFromRequest, isValidApiKeyFormat } from '../utils/apiKey.js';

/**
 * Middleware that authenticates incoming SDK ingestion requests using a Project API Key.
 * Verifies key existence, active state, expiration, and attaches the project to req.project.
 */
export const requireApiKey = async (req, res, next) => {
    try {
        const rawApiKey = extractApiKeyFromRequest(req);

        if (!rawApiKey) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized: Project API key required. Provide via Authorization header (Bearer <key>) or x-api-key header.',
            });
        }

        if (!isValidApiKeyFormat(rawApiKey)) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized: Invalid API key format.',
            });
        }

        const keyHash = hashApiKey(rawApiKey);

        const apiKeyRecord = await prisma.projectApiKey.findUnique({
            where: { keyHash },
            include: {
                project: {
                    select: {
                        id: true,
                        publicId: true,
                        name: true,
                        userId: true,
                    },
                },
            },
        });

        if (!apiKeyRecord) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized: Invalid or unknown API key.',
            });
        }

        if (!apiKeyRecord.isActive || apiKeyRecord.revokedAt) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized: API key has been revoked.',
            });
        }

        if (apiKeyRecord.expiresAt && apiKeyRecord.expiresAt < new Date()) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized: API key has expired.',
            });
        }

        // Attach verified apiKey and project to request
        req.apiKey = apiKeyRecord;
        req.project = apiKeyRecord.project;

        return next();
    } catch (error) {
        console.error('API key authentication error:', error);
        return res.status(500).json({
            success: false,
            message: 'Authentication processing failed.',
        });
    }
};
