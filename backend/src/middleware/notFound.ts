import { Request, Response } from 'express';

export function notFound(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      code: 'VALIDATION_ERROR',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
  });
}
