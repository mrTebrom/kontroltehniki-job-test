import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import imeiRoutes from './routes/imei';
import telemetryRoutes from './routes/telemetry';
import telemetryTestRoutes from './routes/telemetry.test';
import { join } from 'path';
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
    cors({
        origin: 'http://localhost:5173', // укажи точно фронтовый origin
        credentials: true,
    }),
);
app.use(express.json());
// Serve static files from React build
app.use(express.static(join(__dirname, '..', 'dist_client')));

// API routes
app.use('/api', imeiRoutes);
app.use('/api', telemetryRoutes);
app.use('/api', telemetryTestRoutes);

// Serve React app for all non-API routes (SPA fallback)
app.get('*', (req, res) => {
    res.sendFile(join(__dirname, '..', 'dist_client', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Frontend available at http://localhost:${PORT}`);
    console.log(`API available at http://localhost:${PORT}/api`);
});
