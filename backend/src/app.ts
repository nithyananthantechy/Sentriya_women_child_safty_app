import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import * as jwt from 'jsonwebtoken';
import { AuthController } from './controllers/auth.controller';
import { SOSController } from './controllers/sos.controller';
import { setupTrackingSockets } from './sockets/tracking.socket';

const app = express();
const httpServer = createServer(app);
const isProduction = process.env.NODE_ENV === 'production';

// Trust Render/Railway reverse proxy (required for correct IP in rate limiter)
app.set('trust proxy', 1);

// Initialize Socket.io
const io = new Server(httpServer, {
  cors: {
    origin: isProduction
      ? ['https://sentriya-dashboard.vercel.app', 'https://*.vercel.app']
      : '*',
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET!;

if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is not set!');
  process.exit(1);
}

// ── Security Middleware ─────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
  origin: isProduction
    ? ['https://sentriya-dashboard.vercel.app', 'https://*.vercel.app']
    : '*',
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Rate Limiting ──────────────────────────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests. Please try again in 15 minutes.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20, // stricter for auth endpoints
  message: { success: false, error: 'Too many auth attempts. Please wait 15 minutes.' },
});

app.use('/api/', apiLimiter);
app.use('/api/auth/', authLimiter);

// ── JWT Middleware ─────────────────────────────────────────────────────────
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ success: false, error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// ── Routes ─────────────────────────────────────────────────────────────────

// Health check (Render uses this to verify deployment)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'SENTRIYA API',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// Authentication
app.post('/api/auth/register', AuthController.register);
app.post('/api/auth/login', AuthController.login);
app.post('/api/auth/otp/request', AuthController.requestOTP);

// SOS Emergency (protected)
app.post('/api/sos/trigger',     authenticateToken, SOSController.triggerSOS);
app.post('/api/sos/evidence',    authenticateToken, SOSController.uploadEvidence);
app.post('/api/sos/deactivate',  authenticateToken, SOSController.resolveSOS);

// Authority portals (protected)
app.get('/api/police/alerts',    authenticateToken, SOSController.getActiveAlerts);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route ${req.method} ${req.path} not found` });
});

// Global error handler
app.use((err: any, req: any, res: any, next: any) => {
  console.error('[GLOBAL ERROR]', err.stack);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

// ── Socket.io ──────────────────────────────────────────────────────────────
setupTrackingSockets(io);

// ── Start Server ───────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  httpServer.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🛡️  SENTRIYA Safety Server — ${isProduction ? 'PRODUCTION' : 'DEVELOPMENT'}`);
    console.log(`🌐  Listening on port ${PORT}`);
    console.log(`🗄️  Database: Neon PostgreSQL (ap-southeast-1)`);
    console.log(`====================================================`);
  });
}

export { app, httpServer };
