import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import catalogRoutes from './routes/catalog.routes';
import commerceRoutes from './routes/commerce.routes';
import ordersRoutes from './routes/orders.routes';
import inventoryRoutes from './routes/inventory.routes';
import operationsRoutes from './routes/operations.routes';
import cmsRoutes from './routes/cms.routes';

export function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: (origin, callback) => {
        const allowed = [env.FRONTEND_URL, 'http://localhost:5173', 'http://localhost:8081'];
        if (!origin || allowed.includes(origin) || (env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );
  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'arnika-backend', timestamp: new Date().toISOString() });
  });

  app.get('/robots.txt', (_req, res) => {
    res
      .type('text/plain')
      .send('User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /manager\nDisallow: /employee\nDisallow: /warehouse\nDisallow: /delivery\nSitemap: /api/v1/seo/sitemap.xml\n');
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1', catalogRoutes);
  app.use('/api/v1', commerceRoutes);
  app.use('/api/v1', ordersRoutes);
  app.use('/api/v1', inventoryRoutes);
  app.use('/api/v1', operationsRoutes);
  app.use('/api/v1', cmsRoutes);

  app.use((_req, res) => {
    res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'Endpoint not found' });
  });

  app.use(errorHandler);
  return app;
}
