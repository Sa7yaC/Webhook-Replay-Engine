import { prisma } from "../utils/prisma.js";
import axios from "axios";
import { validateTargetUrl } from "../utils/urlSecurity.js";

const MAX_WEBHOOK_BODY_SIZE = 20 * 1024;

export const webhookReplay = async (req, res) => {
    try {
        const targetUrl = req.body.targetUrl;
        const webhookID = req.params.id;

        let validatedUrl;

        try {
            validatedUrl = await validateTargetUrl(targetUrl);
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        const dataFetched = await prisma.webhook.findFirst({
            where: {
                webhook_id: webhookID,
            },
            select: {
                method: true,
                headers: true,
                body: true,
                webhook_id: true,
                projectId: true,
                project: {
                    select: {
                        userId: true,
                    },
                },
            },
        });

        if (!dataFetched) {
            return res.status(404).json({
                success: false,
                message: "Webhook not found",
            });
        }

        // Authorization check: If assigned to a project, ensure current user owns it
        if (dataFetched.projectId && dataFetched.project?.userId !== req.user?.id) {
            return res.status(403).json({
                success: false,
                message: "Forbidden: You do not have permission to replay this webhook",
            });
        }

        const webhookHeaders = dataFetched.headers;
        const webhookBody = dataFetched.body;

        const bodySize = Buffer.byteLength(
            JSON.stringify(webhookBody),
            "utf8"
        );

        if (bodySize > MAX_WEBHOOK_BODY_SIZE) {
            return res.status(413).json({
                success: false,
                message: "Webhook body exceeds the 20 KB limit",
            });
        }

        const safeHeaders = {};

        const allowedHeaders = [
            "content-type",
            "accept",
            "user-agent",
        ];

        for (const header of allowedHeaders) {
            if (
                webhookHeaders &&
                webhookHeaders[header]
            ) {
                safeHeaders[header] = webhookHeaders[header];
            }
        }

        const startTime = performance.now();

        const replayMethod = (dataFetched.method || 'POST').toUpperCase();
        const hasBody = !['GET', 'HEAD'].includes(replayMethod);

        const response = await axios({
            method: replayMethod,
            url: validatedUrl.toString(),
            data: hasBody ? webhookBody : undefined,
            headers: safeHeaders,
            timeout: 10_000,
            maxRedirects: 0,
            validateStatus: () => true,
        });

        const endTime = performance.now();
        const duration = (endTime - startTime).toFixed(2);

        await prisma.replay.create({
            data: {
                webhook_id: webhookID,
                target_url: validatedUrl.toString(),
                status_code: response.status,
                response_body: typeof response.data === 'object' ? JSON.stringify(response.data) : String(response.data ?? ''),
                duration: `${duration}ms`,
                success:
                    response.status >= 200 &&
                    response.status < 300,
            },
        });

        return res.status(200).json({
            success: true,
            status: response.status,
            duration: `${duration}ms`,
            targetUrl: validatedUrl.toString(),
        });

    } catch (error) {
        console.error("Webhook replay error:", error);

        if (error.code === "ECONNABORTED") {
            return res.status(504).json({
                success: false,
                message: "Target server took too long to respond",
            });
        }

        if (
            error.response &&
            error.response.status >= 300 &&
            error.response.status < 400
        ) {
            return res.status(400).json({
                success: false,
                message: "Target URL redirects to another location, which is not allowed",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to replay webhook",
        });
    }
};

export const fetchWebhookReplay = async (req, res) => {
    try {
        const webhookID = req.params.id;

        // Check webhook authorization
        const targetWebhook = await prisma.webhook.findFirst({
            where: { webhook_id: webhookID },
            select: {
                projectId: true,
                project: { select: { userId: true } },
            },
        });

        if (targetWebhook?.projectId && targetWebhook.project?.userId !== req.user?.id) {
            return res.status(403).json({
                success: false,
                message: "Forbidden: You do not have permission to view replays for this webhook",
            });
        }

        const fetchedReplay = await prisma.replay.findMany({
            where: {
                webhook_id: webhookID,
            },
            select: {
                id: true,
                webhook_id: true,
                target_url: true,
                status_code: true,
                duration: true,
                success: true,
                response_body: true,
                created_at: true,
            },
            orderBy: {
                created_at: 'desc',
            },
        });
        return res.status(200).json(fetchedReplay);
    } catch (error) {
        console.error("Error fetching replays:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch replay history",
        });
    }
};

export const fetchAllReplays = async (req, res) => {
    try {
        const limit = req.query.limit ? Number(req.query.limit) : 200;
        const { range, startDate, endDate, from, to } = req.query;

        const where = {};
        let start = null;
        let end = null;

        const rawStart = startDate || from;
        const rawEnd = endDate || to;

        if (rawStart) {
            const parsed = new Date(rawStart);
            if (!isNaN(parsed.getTime())) {
                start = parsed;
            }
        }

        if (rawEnd) {
            const parsed = new Date(rawEnd);
            if (!isNaN(parsed.getTime())) {
                end = parsed;
            }
        }

        // If no explicit start date but range name is supplied
        if (!start && range) {
            const r = range.toLowerCase().trim();
            const now = new Date();
            if (r === 'today') {
                start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
            } else if (r === 'last 24 hours' || r === '24h' || r === '1 day' || r === '1d') {
                start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
            } else if (r === 'last 7 days' || r === '7d' || r === '7 days') {
                start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            } else if (r === 'last 30 days' || r === '30d' || r === '30 days') {
                start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            }
        }

        if (start) {
            where.created_at = {
                ...(where.created_at || {}),
                gte: start,
            };
        }

        if (end) {
            where.created_at = {
                ...(where.created_at || {}),
                lte: end,
            };
        }

        const replays = await prisma.replay.findMany({
            where,
            take: limit > 0 ? limit : undefined,
            select: {
                id: true,
                webhook_id: true,
                target_url: true,
                status_code: true,
                duration: true,
                success: true,
                response_body: true,
                created_at: true,
            },
            orderBy: {
                created_at: 'desc',
            },
        });
        return res.status(200).json(replays);
    } catch (error) {
        console.error("Error fetching all replays:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch all replays",
        });
    }
};
