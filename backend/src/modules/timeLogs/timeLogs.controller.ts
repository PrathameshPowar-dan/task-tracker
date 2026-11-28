import { Request, Response } from 'express';
import { timeLogsService } from './timeLogs.service';

export const timeLogsController = {

  // POST /time-logs/start
  start: async (req: Request, res: Response) => {
    res.status(201).json({ timeLog: await timeLogsService.start(req.user!.id, req.body.taskId) });
  },

  // POST /time-logs/stop
  stop: async (req: Request, res: Response) => {
    res.json({ timeLog: await timeLogsService.stop(req.user!.id) });
  },

  // GET /time-logs/active
  active: async (req: Request, res: Response) => {
    res.json({ timeLog: await timeLogsService.active(req.user!.id) });
  },

  // GET /time-logs
  list: async (req: Request, res: Response) => {
    res.json({ timeLogs: await timeLogsService.list(req.user!.id, req.query as any) });
  },
};
