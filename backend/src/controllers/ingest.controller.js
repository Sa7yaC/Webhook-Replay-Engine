import crypto from 'crypto';
import { prisma } from '../utils/prisma.js';

const MAX_PAYLOAD_SIZE_BYTES = 20 * 1024; // 20 KB default

/**
 * Validates and normalizes HTTP methods.
 */
const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);

/**
 * POST /api/v1/ingest
 * Dedicated project-based SDK ingestion route.
 * Authenticated via Project API Key (requireApiKey middleware).
 */
export const ingestWebhook = async (req, res) => {
    try {
        const {
            projectId,
            eventId,
            method,
            url,
            headers,
            body,
            receivedAt,
            event,
        } = req.body || {};

        const authenticatedProject = req.project;

        // 1. Verify Project ID alignment
        // The project ID provided in body (if any) must match the authenticated project
        if (projectId !== undefined && projectId !== null && projectId !== '') {
            const matchesId = String(authenticatedProject.id) === String(projectId);
            const matchesPublicId = authenticatedProject.publicId && String(authenticatedProject.publicId) === String(projectId);

            if (!matchesId && !matchesPublicId) {
                return res.status(403).json({
                    success: false,
                    message: 'Forbidden: API key does not have permission for the specified project ID.',
                });
            }
        }

        // 2. Validate payload size
        const bodyContent = body !== undefined ? body : {};
        let payloadSizeBytes = 0;
        try {
            payloadSizeBytes = Buffer.byteLength(JSON.stringify(bodyContent), 'utf8');
        } catch {
            return res.status(400).json({
                success: false,
                message: 'Invalid request body: must be JSON-serializable.',
            });
        }

        if (payloadSizeBytes > MAX_PAYLOAD_SIZE_BYTES) {
            return res.status(413).json({
                success: false,
                message: `Webhook payload exceeds maximum size limit of ${MAX_PAYLOAD_SIZE_BYTES / 1024} KB.`,
            });
        }

        // 3. Normalize HTTP method
        let normalizedMethod = 'POST';
        if (method && typeof method === 'string') {
            const upper = method.toUpperCase();
            if (ALLOWED_METHODS.has(upper)) {
                normalizedMethod = upper;
            }
        }

        // 4. Normalize URL / path
        let normalizedUrl = null;
        if (url && typeof url === 'string') {
            normalizedUrl = url.trim().slice(0, 2048);
        }

        // 5. Normalize headers (strip sensitive internal server authorization / cookies if any leaked)
        let normalizedHeaders = {};
        if (headers && typeof headers === 'object' && !Array.isArray(headers)) {
            for (const [k, v] of Object.entries(headers)) {
                const lower = k.toLowerCase();
                // Omit raw credentials or cookie headers from persisted headers
                if (lower === 'authorization' || lower === 'cookie' || lower === 'proxy-authorization') {
                    continue;
                }
                normalizedHeaders[lower] = typeof v === 'string' ? v : String(v);
            }
        }

        // 6. Normalize event identifier
        const finalEventId = (eventId && typeof eventId === 'string' && eventId.trim())
            ? eventId.trim().slice(0, 100)
            : `evt_${crypto.randomBytes(12).toString('hex')}`;

        // 7. Normalize received timestamp
        let parsedReceivedAt = new Date();
        if (receivedAt) {
            const candidateDate = new Date(receivedAt);
            if (!isNaN(candidateDate.getTime())) {
                parsedReceivedAt = candidateDate;
            }
        }

        // 8. Normalize event label
        const eventLabel = (event && typeof event === 'string')
            ? event.trim().slice(0, 255)
            : null;

        // 9. Persist webhook to database
        const storedWebhook = await prisma.webhook.create({
            data: {
                webhook_id: finalEventId,
                method: normalizedMethod,
                url: normalizedUrl,
                headers: normalizedHeaders,
                body: bodyContent,
                event: eventLabel,
                received_at: parsedReceivedAt,
                projectId: authenticatedProject.id,
            },
        });

        // 10. Update API key lastUsedAt asynchronously
        if (req.apiKey?.id) {
            prisma.projectApiKey.update({
                where: { id: req.apiKey.id },
                data: { lastUsedAt: new Date() },
            }).catch((err) => console.error('Failed to update API key lastUsedAt:', err.message));
        }

        return res.status(201).json({
            success: true,
            message: 'Webhook captured successfully',
            eventId: storedWebhook.webhook_id,
            id: storedWebhook.id,
        });

    } catch (error) {
        console.error('Webhook ingestion error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to ingest webhook',
        });
    }
};
