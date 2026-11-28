export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const badRequest = (m = 'Bad request') => new AppError(400, m);
export const unauthorized = (m = 'Authentication required') => new AppError(401, m);
export const notFound = (m = 'Resource not found') => new AppError(404, m);
export const conflict = (m = 'Conflict') => new AppError(409, m);
