import express from "express";
import { getMetrics } from "../controllers/metrics.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = express.Router();

// AUTHENTICATED: Metrics inspection requires authentication
router.get("/metrics", requireAuth, getMetrics);

export default router;
