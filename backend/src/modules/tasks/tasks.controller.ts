import { Request, Response } from 'express';
import { aiService } from './ai.service';
import { tasksService } from './tasks.service';

export const tasksController = {

  // GET /api/tasks
  list: async (req: Request, res: Response) => {
    res.json({ tasks: await tasksService.list(req.user!.id, (req.query as any).status) });
  },

  // GET /api/tasks/:id
  get: async (req: Request, res: Response) => {
    res.json({ task: await tasksService.get(req.user!.id, req.params.id) });
  },

  // POST /api/tasks
  create: async (req: Request, res: Response) => {
    res.status(201).json({ task: await tasksService.create(req.user!.id, req.body) });
  },

  // PATCH /api/tasks/:id
  update: async (req: Request, res: Response) => {
    res.json({ task: await tasksService.update(req.user!.id, req.params.id, req.body) });
  },

  // DELETE /api/tasks/:id
  remove: async (req: Request, res: Response) => {
    await tasksService.remove(req.user!.id, req.params.id);
    res.status(204).send();
  },

  // POST /api/tasks/enhance
  enhance: async (req: Request, res: Response) => {
    res.json({ suggestion: await aiService.enhance(req.body.input) });
  },
};
