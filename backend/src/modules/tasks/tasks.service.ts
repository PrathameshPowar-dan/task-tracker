import { TaskStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { notFound } from '../../lib/errors';
import { stopActiveLogs } from '../../lib/timer';

const getOwned = async (userId: string, id: string) => {
  const task = await prisma.task.findFirst({ where: { id, userId } });
  if (!task) throw notFound('Task not found');
  return task;
};

export const tasksService = {

  // Get All tasks
  async list(userId: string, status?: TaskStatus) {
    const tasks = await prisma.task.findMany({
      where: { userId, ...(status ? { status } : {}) },
      orderBy: { createdAt: 'desc' },
      include: { timeLogs: { select: { startTime: true, endTime: true, durationSeconds: true } } },
    });

    return tasks.map(({ timeLogs, ...task }) => {
      const active = timeLogs.find((l) => l.endTime === null);
      return {
        ...task,
        // Completed sessions only. The client adds live elapsed time for the running session.
        totalSeconds: timeLogs.reduce((sum, l) => sum + (l.durationSeconds ?? 0), 0),
        activeStartTime: active?.startTime ?? null,
      };
    });
  },

  // Get a single task
  async get(userId: string, id: string) {
    return getOwned(userId, id);
  },

  // Create a new task
  async create(
    userId: string,
    data: { title: string; description: string; status?: TaskStatus },
  ) {
    return prisma.task.create({
      data: {
        userId,
        title: data.title,
        description: data.description,
        status: data.status ?? 'PENDING',
        completedAt: data.status === 'COMPLETED' ? new Date() : null,
      },
    });
  },

  // Update an existing task
  async update(
    userId: string,
    id: string,
    data: { title?: string; description?: string; status?: TaskStatus },
  ) {
    const existing = await getOwned(userId, id);
    const statusChanged = data.status !== undefined && data.status !== existing.status;

    return prisma.$transaction(async (tx) => {
      // Completing a task stops any timer still running on it.
      if (statusChanged && data.status === 'COMPLETED') {
        await stopActiveLogs(tx, { userId, taskId: id });
      }
      return tx.task.update({
        where: { id },
        data: {
          ...data,
          ...(statusChanged ? { completedAt: data.status === 'COMPLETED' ? new Date() : null } : {}),
        },
      });
    });
  },

  // Delete a task and all its time logs
  async remove(userId: string, id: string) {
    await getOwned(userId, id);
    await prisma.task.delete({ where: { id } }); // time logs cascade
  },
};
