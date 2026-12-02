import express from 'express';
import {
    getUserProjects,
    getProjectApiKeys,
    createProjectApiKey,
    revokeProjectApiKey,
} from '../controllers/project.controller.js';
import { requireAuth, validateCsrfOrigin } from '../middleware/auth.middleware.js';

const router = express.Router();

// AUTHENTICATED: All project management routes require user session authentication
router.get('/projects', requireAuth, getUserProjects);
router.get('/projects/:projectId/keys', requireAuth, getProjectApiKeys);
router.post('/projects/:projectId/keys', requireAuth, validateCsrfOrigin, createProjectApiKey);
router.post('/projects/:projectId/keys/:keyId/revoke', requireAuth, validateCsrfOrigin, revokeProjectApiKey);

export default router;
