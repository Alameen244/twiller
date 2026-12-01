import express from 'express';
import cors from 'cors';
import userRoutes from './routes/userRoutes.js';
import tweetRoutes from './routes/tweetRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import imageRoutes from './routes/imageRoutes.js';
import subscriptionRoutes from './routes/subscriptionRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';

const app = express();

app.set('trust proxy', 1); // behind Render's proxy so rate limiters see real client IPs
app.set('etag', false); // avoid 304/stale-cache issues on dynamic JSON endpoints

app.use(cors({
    origin: (origin, callback) => {
        const allowedOrigins = (process.env.ALLOWED_ORIGIN || '')
            .split(',')
            .map((o) => o.trim().replace(/\/+$/, ''))
            .filter(Boolean);

        const normalizedOrigin = origin?.replace(/\/+$/, '');
        if (!normalizedOrigin || allowedOrigins.includes(normalizedOrigin)) {
            callback(null, true);
        } else {
            callback(new Error(`CORS blocked: ${origin} is not allowed`));
        }
    },
    methods: ["GET", "PUT", "POST", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
}));

app.use(express.json());

app.get('/', (req, res) => {
  res.send('Twiller backend is running successfully');
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  next();
});

app.use('/api/v1/users', userRoutes);
app.use('/api/v1/tweets', tweetRoutes);
app.use('/api/v1/comments', commentRoutes);
app.use('/api/v1/image', imageRoutes);
app.use('/api/v1/subscriptions', subscriptionRoutes);
app.use('/api/v1/notifications', notificationRoutes);

app.use((err, _req, res, _next) => {
  if (res.headersSent) return;
  const status = err.message?.startsWith('CORS blocked:') ? 403 : err.status || 500;
  res.status(status).json({ message: err.message || 'Internal server error' });
});

export default app;
