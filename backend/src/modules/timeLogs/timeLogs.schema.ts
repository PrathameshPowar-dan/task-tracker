import { z } from 'zod';

export const startSchema = z.object({ taskId: z.string().min(1) });

export const listLogsQuerySchema = z
  .object({
    taskId: z.string().min(1).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  })
  .refine((v) => !v.from || !v.to || v.from < v.to, { message: '"from" must be before "to"' });
