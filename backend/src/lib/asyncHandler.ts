import { RequestHandler } from 'express';

// Forwards rejected promises to the error middleware (Express 4 does not do this natively).
export const asyncHandler =
  (fn: RequestHandler): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
