import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

const app = express();

// Security headers with helmet (configured to not break local Vite dev or assets)
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
}));

const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
    : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
            return callback(null, true);
        }
        if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
            return callback(null, true);
        }
        return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
}));

// Parse cookies for HTTP-only session tokens
app.use(cookieParser());

app.use(express.json({ limit: '20kb' }));
app.use(express.urlencoded({ extended: true, limit: '20kb' }));
app.use(express.static("public"));

import authRoutes from './src/routes/auth.routes.js';
import webhookroutes from './src/routes/webhook.routes.js';
import replayRoutes from './src/routes/replay.routes.js';
import metricsRoutes from './src/routes/metrics.routes.js';
import projectRoutes from './src/routes/project.routes.js';

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1", webhookroutes);
app.use("/api/v1", replayRoutes);
app.use("/api/v1", metricsRoutes);
app.use("/api/v1", projectRoutes);

// Safe global error handler — prevents leaking stack traces or db errors
app.use((err, req, res, next) => {
    console.error('Unhandled server error:', err.message);
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
        success: false,
        message: statusCode === 500 ? 'Internal server error' : err.message,
    });
});

export { app };