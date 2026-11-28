import { z } from 'zod';

const status = z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']);

export const idParamSchema = z.object({ id: z.string().min(1) });

export const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).default(''),
  status: status.optional(),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(2000),
    status,
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one field to update' });

export const listTasksQuerySchema = z.object({ status: status.optional() });

export const enhanceSchema = z.object({ input: z.string().trim().min(1).max(500) });
