import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { timeLogsController as c } from './timeLogs.controller';
import { listLogsQuerySchema, startSchema } from './timeLogs.schema';

export const timeLogsRouter = Router();
timeLogsRouter.use(requireAuth);

timeLogsRouter.post('/start', validate(startSchema), asyncHandler(c.start));
timeLogsRouter.post('/stop', asyncHandler(c.stop));
timeLogsRouter.get('/active', asyncHandler(c.active));
timeLogsRouter.get('/', validate(listLogsQuerySchema, 'query'), asyncHandler(c.list));
