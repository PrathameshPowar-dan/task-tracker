import { prisma } from '../../lib/prisma';

type TaskRow = { taskId: string; title: string; status: string; seconds: number; sessions: number };

const utcDayRange = () => {
  const from = new Date();
  from.setUTCHours(0, 0, 0, 0);
  return { from, to: new Date(from.getTime() + 24 * 3600 * 1000) };
};

export const summaryService = {

  // Returns a summary of the user's activity for the given day (or range).
  async daily(userId: string, range?: { from?: Date; to?: Date }) {
    const { from, to } = range?.from && range?.to ? { from: range.from, to: range.to } : utcDayRange();
    const now = new Date();

    // Sessions that overlap the day, including one that is still running.
    const logs = await prisma.timeLog.findMany({
      where: { userId, startTime: { lt: to }, OR: [{ endTime: null }, { endTime: { gt: from } }] },
      include: { task: { select: { id: true, title: true, status: true } } },
    });

    const byTask = new Map<string, TaskRow>();
    let totalSeconds = 0;

    for (const log of logs) {
      // Clip to the day's boundaries so sessions crossing midnight count only their part of today.
      const start = Math.max(log.startTime.getTime(), from.getTime());
      const end = Math.min((log.endTime ?? now).getTime(), to.getTime());
      const seconds = Math.max(0, Math.round((end - start) / 1000));
      totalSeconds += seconds;

      const row = byTask.get(log.taskId) ?? {
        taskId: log.taskId,
        title: log.task.title,
        status: log.task.status,
        seconds: 0,
        sessions: 0,
      };
      row.seconds += seconds;
      row.sessions += 1;
      byTask.set(log.taskId, row);
    }

    const [completedTasks, openTasks] = await Promise.all([
      prisma.task.findMany({
        where: { userId, status: 'COMPLETED', completedAt: { gte: from, lt: to } },
        select: { id: true, title: true, completedAt: true },
        orderBy: { completedAt: 'desc' },
      }),
      prisma.task.findMany({
        where: { userId, status: { in: ['PENDING', 'IN_PROGRESS'] } },
        select: { id: true, title: true, status: true },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);

    return {
      range: { from, to },
      totalSeconds,
      tasksWorkedOn: [...byTask.values()].sort((a, b) => b.seconds - a.seconds),
      completedTasks,
      openTasks, // still pending or in progress (all open tasks, not only today's)
      counts: {
        tasksWorkedOn: byTask.size,
        completed: completedTasks.length,
        inProgress: openTasks.filter((t) => t.status === 'IN_PROGRESS').length,
        pending: openTasks.filter((t) => t.status === 'PENDING').length,
      },
    };
  },
};
