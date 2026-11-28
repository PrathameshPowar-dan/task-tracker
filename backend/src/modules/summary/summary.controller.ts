import { Request, Response } from 'express';
import { summaryService } from './summary.service';

export const summaryController = {

  // GET /summary/daily
  daily: async (req: Request, res: Response) => {
    res.json({ summary: await summaryService.daily(req.user!.id, req.query as any) });
  },
};
