import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../../lib/asyncHandler';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { tasksController as c } from './tasks.controller';
import {
  createTaskSchema,
  enhanceSchema,
  idParamSchema,
  listTasksQuerySchema,
  updateTaskSchema,
} from './tasks.schema';

export const tasksRouter = Router();
tasksRouter.use(requireAuth);

const aiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: 'Too many AI requests, slow down a little.' } },
});

tasksRouter.post('/enhance', aiLimiter, validate(enhanceSchema), asyncHandler(c.enhance));

tasksRouter.get('/', validate(listTasksQuerySchema, 'query'), asyncHandler(c.list));
tasksRouter.post('/', validate(createTaskSchema), asyncHandler(c.create));
tasksRouter.get('/:id', validate(idParamSchema, 'params'), asyncHandler(c.get));
tasksRouter.patch('/:id', validate(idParamSchema, 'params'), validate(updateTaskSchema),asyncHandler(c.update),);
tasksRouter.delete('/:id', validate(idParamSchema, 'params'), asyncHandler(c.remove));
