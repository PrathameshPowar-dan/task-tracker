import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { summaryController } from './summary.controller';
import { dailyQuerySchema } from './summary.schema';

export const summaryRouter = Router();
summaryRouter.use(requireAuth);

summaryRouter.get('/daily', validate(dailyQuerySchema, 'query'), asyncHandler(summaryController.daily));
