import { Request, Response } from 'express';
import { authService } from './auth.service';

export const authController = {

  // POST /api/auth/signup 
  signup: async (req: Request, res: Response) => {
    res.status(201).json(await authService.signup(req.body));
  },

  // POST /api/auth/login
  login: async (req: Request, res: Response) => {
    res.json(await authService.login(req.body));
  },

  // GET /api/auth/me
  me: async (req: Request, res: Response) => {
    res.json(await authService.me(req.user!.id));
  },

  // POST /api/auth/logout
  logout: async (_req: Request, res: Response) => {
    res.status(204).send();
  },
};
