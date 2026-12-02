import express from "express";
import { webhookReplay, fetchWebhookReplay, fetchAllReplays } from "../controllers/replay.controller.js";
import { requireAuth, validateCsrfOrigin } from "../middleware/auth.middleware.js";

const router = express.Router();

// AUTHENTICATED: All replay management and execution routes require user authentication
router.get('/replay', requireAuth, fetchAllReplays);
router.post('/webhook/:id/replay', requireAuth, validateCsrfOrigin, webhookReplay);
router.get('/webhook/:id/replay', requireAuth, fetchWebhookReplay);

export default router;