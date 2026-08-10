import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import apiRouter from './routes/index.js';
import { errorHandler } from './middleware/error.middleware.js';
import { logger } from './utils/logger.js';

const app = express();

// Middlewares
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow localhost in dev or deployed domains
      callback(null, true);
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging in development
if (env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    logger.debug(`${req.method} ${req.path}`);
    next();
  });
}

// Root API Welcome / Info endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    name: 'FlowERP Backend REST API',
    version: '1.0.0',
    status: 'online',
    frontendUrl: env.FRONTEND_URL || 'http://localhost:5173',
    healthCheck: '/health',
    apiDocumentation: {
      auth: '/api/auth/login',
      customers: '/api/customers',
      products: '/api/products',
      inventory: '/api/inventory/movements',
      challans: '/api/challans',
      dashboard: '/api/dashboard/metrics',
    },
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'FlowERP Operations Portal Backend',
  });
});

// Mount API Routes
app.use('/api', apiRouter);

// 404 Route Handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Centralized Error Handling Middleware
app.use(errorHandler);

// Start Server
if (process.env.NODE_ENV !== 'test') {
  const PORT = env.PORT || 5000;
  app.listen(PORT, () => {
    logger.info(`🚀 FlowERP Backend Server listening on http://localhost:${PORT}`);
    logger.info(`📝 Health check available at http://localhost:${PORT}/health`);
  });
}

export default app;
