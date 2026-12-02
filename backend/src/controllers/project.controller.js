import crypto from 'crypto';
import { prisma } from '../utils/prisma.js';
import { generateApiKey } from '../utils/apiKey.js';

/**
 * Generate a public ID for a project if it doesn't already have one.
 */
function generateProjectPublicId() {
    return `project_${crypto.randomBytes(8).toString('hex')}`;
}

/**
 * GET /api/v1/projects
 * List all projects owned by the currently authenticated user.
 * Automatically backfills publicId if missing.
 */
export const getUserProjects = async (req, res) => {
    try {
        const userId = req.user.id;

        const projects = await prisma.project.findMany({
            where: { userId },
            include: {
                _count: {
                    select: {
                        webhooks: true,
                        apiKeys: { where: { isActive: true } },
                    },
                },
            },
            orderBy: { createdAt: 'asc' },
        });

        // Ensure each project has a publicId for SDK usage
        const updatedProjects = await Promise.all(
            projects.map(async (proj) => {
                if (!proj.publicId) {
                    const publicId = generateProjectPublicId();
                    await prisma.project.update({
                        where: { id: proj.id },
                        data: { publicId },
                    });
                    proj.publicId = publicId;
                }
                return {
                    id: proj.id,
                    publicId: proj.publicId,
                    name: proj.name,
                    createdAt: proj.createdAt,
                    webhookCount: proj._count.webhooks,
                    activeApiKeyCount: proj._count.apiKeys,
                };
            })
        );

        return res.status(200).json({
            success: true,
            data: updatedProjects,
        });
    } catch (error) {
        console.error('Error fetching user projects:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch projects',
        });
    }
};

/**
 * GET /api/v1/projects/:projectId/keys
 * List active & revoked API keys for a user's project.
 * Never leaks the keyHash or full secret key.
 */
export const getProjectApiKeys = async (req, res) => {
    try {
        const userId = req.user.id;
        const rawProjectId = req.params.projectId;

        // Verify project ownership
        const project = await prisma.project.findFirst({
            where: {
                OR: [
                    { id: isNaN(Number(rawProjectId)) ? -1 : Number(rawProjectId) },
                    { publicId: String(rawProjectId) },
                ],
                userId,
            },
        });

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found or access denied',
            });
        }

        const keys = await prisma.projectApiKey.findMany({
            where: { projectId: project.id },
            select: {
                id: true,
                name: true,
                keyPrefix: true,
                isActive: true,
                lastUsedAt: true,
                expiresAt: true,
                revokedAt: true,
                createdAt: true,
            },
            orderBy: { createdAt: 'desc' },
        });

        return res.status(200).json({
            success: true,
            projectId: project.id,
            publicId: project.publicId,
            data: keys,
        });
    } catch (error) {
        console.error('Error fetching project API keys:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch API keys',
        });
    }
};

/**
 * POST /api/v1/projects/:projectId/keys
 * Generates a new cryptographically secure API key for the project.
 * Raw key is returned ONLY once in this response!
 */
export const createProjectApiKey = async (req, res) => {
    try {
        const userId = req.user.id;
        const rawProjectId = req.params.projectId;
        const { name } = req.body || {};

        // Verify project ownership
        const project = await prisma.project.findFirst({
            where: {
                OR: [
                    { id: isNaN(Number(rawProjectId)) ? -1 : Number(rawProjectId) },
                    { publicId: String(rawProjectId) },
                ],
                userId,
            },
        });

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found or access denied',
            });
        }

        const { rawKey, keyPrefix, keyHash } = generateApiKey();

        const createdKey = await prisma.projectApiKey.create({
            data: {
                projectId: project.id,
                name: (name && typeof name === 'string' && name.trim()) ? name.trim().slice(0, 50) : 'Live SDK Key',
                keyHash,
                keyPrefix,
                isActive: true,
            },
            select: {
                id: true,
                name: true,
                keyPrefix: true,
                isActive: true,
                createdAt: true,
            },
        });

        return res.status(201).json({
            success: true,
            message: 'API key generated successfully. Save this secret key now; it will not be shown again.',
            data: {
                id: createdKey.id,
                name: createdKey.name,
                keyPrefix: createdKey.keyPrefix,
                apiKey: rawKey,
                projectId: project.publicId || project.id,
                createdAt: createdKey.createdAt,
            },
        });
    } catch (error) {
        console.error('Error creating project API key:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to create API key',
        });
    }
};

/**
 * POST /api/v1/projects/:projectId/keys/:keyId/revoke
 * Revokes an existing API key immediately.
 */
export const revokeProjectApiKey = async (req, res) => {
    try {
        const userId = req.user.id;
        const rawProjectId = req.params.projectId;
        const keyId = Number(req.params.keyId);

        if (isNaN(keyId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid key ID',
            });
        }

        // Verify project ownership
        const project = await prisma.project.findFirst({
            where: {
                OR: [
                    { id: isNaN(Number(rawProjectId)) ? -1 : Number(rawProjectId) },
                    { publicId: String(rawProjectId) },
                ],
                userId,
            },
        });

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found or access denied',
            });
        }

        const existingKey = await prisma.projectApiKey.findFirst({
            where: {
                id: keyId,
                projectId: project.id,
            },
        });

        if (!existingKey) {
            return res.status(404).json({
                success: false,
                message: 'API key not found',
            });
        }

        await prisma.projectApiKey.update({
            where: { id: keyId },
            data: {
                isActive: false,
                revokedAt: new Date(),
            },
        });

        return res.status(200).json({
            success: true,
            message: 'API key revoked successfully',
        });
    } catch (error) {
        console.error('Error revoking API key:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to revoke API key',
        });
    }
};
