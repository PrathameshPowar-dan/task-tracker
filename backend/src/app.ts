import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { summaryRouter } from './modules/summary/summary.routes';
import { tasksRouter } from './modules/tasks/tasks.routes';
import { timeLogsRouter } from './modules/timeLogs/timeLogs.routes';

export const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()) }));
app.use(express.json({ limit: '10kb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: 'Too many attempts, try again later.' } },
});

app.use('/api/auth', authLimiter, authRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/time-logs', timeLogsRouter);
app.use('/api/summary', summaryRouter);

app.use(notFoundHandler);
app.use(errorHandler);
