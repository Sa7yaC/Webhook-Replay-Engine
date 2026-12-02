import express from 'express';
import { storeWebhook, getWebhook, getCertainWebhook } from '../controllers/webhook.controller.js';
import { ingestWebhook } from '../controllers/ingest.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireApiKey } from '../middleware/apiKey.middleware.js';
import { ingestLimiter } from '../middleware/rateLimit.middleware.js';

const router = express.Router();

// PUBLIC: Legacy ingestion endpoint from external third-party webhook dispatchers
router.post('/webhook/:id', storeWebhook);

// SDK: Dedicated project-based SDK ingestion endpoint authenticated via API key
router.post('/ingest', ingestLimiter, requireApiKey, ingestWebhook);

// AUTHENTICATED: Webhook listing and payload inspection
router.get('/webhook', requireAuth, getWebhook);
router.get('/webhook/:id', requireAuth, getCertainWebhook);

export default router;
