import express from 'express';
import { hookPal, capture } from '@hookpal/sdk';

const app = express();
const PORT = process.env.PORT || 4000;

// Standard Express body parsing
app.use(express.json());

// Automatic webhook capture middleware
app.use(
    '/webhooks',
    hookPal({
        apiKey: process.env.HOOKPAL_API_KEY || 'hp_live_test_api_key_12345',
        projectId: process.env.HOOKPAL_PROJECT_ID || 'project_demo',
        endpoint: process.env.HOOKPAL_ENDPOINT || 'http://localhost:3000',
    })
);

// Payment webhook handler
app.post('/webhooks/payment', (req, res) => {
    console.log('[App] Received payment webhook:', req.body);

    return res.status(200).json({
        success: true,
        received: true,
        orderId: req.body?.orderId || 'unknown',
    });
});

// Manual capture route
app.post('/api/custom-event', async (req, res) => {
    console.log('[App] Received custom event:', req.body);

    await capture({
        request: req,
        event: 'custom.event.processed',
    });

    return res.status(200).json({
        success: true,
        message: 'Event processed and captured',
    });
});

if (process.env.NODE_ENV !== 'test') {
    app.listen(PORT, () => {
        console.log(`Demo app listening at http://localhost:${PORT}`);
    });
}

export { app };
