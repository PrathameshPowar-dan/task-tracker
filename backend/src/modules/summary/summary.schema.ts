import { z } from 'zod';

// The client sends its own local-day boundaries (ISO strings) so "today" respects the user's timezone.
export const dailyQuerySchema = z
  .object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  })
  .refine((v) => (v.from === undefined) === (v.to === undefined), {
    message: 'Provide both "from" and "to", or neither',
  })
  .refine((v) => !v.from || !v.to || v.from < v.to, { message: '"from" must be before "to"' })
  .refine((v) => !v.from || !v.to || v.to.getTime() - v.from.getTime() <= 48 * 3600 * 1000, {
    message: 'Range cannot exceed 48 hours',
  });
