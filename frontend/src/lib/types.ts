export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export const STATUS_LABEL: Record<TaskStatus, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  totalSeconds: number; // finished sessions only; the UI adds the live session on top
  activeStartTime: string | null;
}

export interface TaskRef {
  id: string;
  title: string;
  status: TaskStatus;
}

export interface TimeLog {
  id: string;
  taskId: string;
  startTime: string;
  endTime: string | null;
  durationSeconds: number | null;
  task: TaskRef;
}

export interface Suggestion {
  title: string;
  description: string;
  source: 'ai' | 'fallback';
}

export interface SummaryTaskRow {
  taskId: string;
  title: string;
  status: TaskStatus;
  seconds: number;
  sessions: number;
}

export interface Summary {
  range: { from: string; to: string };
  totalSeconds: number;
  tasksWorkedOn: SummaryTaskRow[];
  completedTasks: { id: string; title: string; completedAt: string | null }[];
  openTasks: { id: string; title: string; status: TaskStatus }[];
  counts: { tasksWorkedOn: number; completed: number; inProgress: number; pending: number };
}
