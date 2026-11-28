import { Prisma } from '@prisma/client';

export type Tx = Prisma.TransactionClient;

export const secondsBetween = (start: Date, end: Date) =>
  Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000));

/** Closes every running log matching `where` (always scoped by userId). Returns how many were closed. */
export async function stopActiveLogs(
  tx: Tx,
  where: { userId: string; taskId?: string },
  now = new Date(),
) {
  const active = await tx.timeLog.findMany({ where: { ...where, endTime: null } });
  for (const log of active) {
    await tx.timeLog.update({
      where: { id: log.id },
      data: { endTime: now, durationSeconds: secondsBetween(log.startTime, now) },
    });
  }
  return active.length;
}
