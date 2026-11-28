import { prisma } from '../../lib/prisma';
import { AppError, badRequest, notFound } from '../../lib/errors';
import { secondsBetween, stopActiveLogs } from '../../lib/timer';

const withTask = { task: { select: { id: true, title: true, status: true } } } as const;

export const timeLogsService = {

  // Start tracking time for a task (Automatically stops previous active task if 2nd Task is started)
  async start(userId: string, taskId: string) {
    // console.log(taskId)
    const task = await prisma.task.findFirst({ where: { id: taskId, userId } });
    // console.log(task)
    if (!task) throw notFound('Task not found');
    if (task.status === 'COMPLETED') {
      throw new AppError(409, 'Cannot track time on a completed task. Reopen it first.');
    }

    return prisma.$transaction(async (tx) => {
      const now = new Date();
      // One running timer per user: starting a new one closes the previous one.
      await stopActiveLogs(tx, { userId }, now);
      const log = await tx.timeLog.create({
        data: { userId, taskId, startTime: now },
        include: withTask,
      });
      await tx.task.update({ where: { id: taskId }, data: { status: 'IN_PROGRESS' } });
      return log;
    });
  },

  // Stop the currently active timer for the user
  async stop(userId: string) {
    const active = await prisma.timeLog.findFirst({ where: { userId, endTime: null } });
    if (!active) throw badRequest('No active timer to stop');

    const now = new Date();
    return prisma.timeLog.update({
      where: { id: active.id },
      data: { endTime: now, durationSeconds: secondsBetween(active.startTime, now) },
      include: withTask,
    });
  },

  // Get the currently active timer for the user (if any)
  async active(userId: string) {
    return prisma.timeLog.findFirst({ where: { userId, endTime: null }, include: withTask });
  },

  // List all time logs for the user, optionally filtered by task and/or date range
  async list(userId: string, q: { taskId?: string; from?: Date; to?: Date }) {
    return prisma.timeLog.findMany({
      where: {
        userId,
        ...(q.taskId ? { taskId: q.taskId } : {}),
        ...(q.from || q.to ? { startTime: { gte: q.from, lt: q.to } } : {}),
      },
      orderBy: { startTime: 'desc' },
      include: withTask,
    });
  },
};
