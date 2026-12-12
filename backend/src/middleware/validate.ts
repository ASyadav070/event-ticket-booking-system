import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { ValidationError } from '../utils/errors';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.flatten().fieldErrors;
      next(new ValidationError('Invalid request body', details));
      return;
    }

    req.body = parsed.data;
    next();
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      const details = parsed.error.flatten().fieldErrors;
      next(new ValidationError('Invalid query parameters', details));
      return;
    }

    req.query = parsed.data as unknown as Request['query'];
    next();
  };
}

export function validateParams<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      const details = parsed.error.flatten().fieldErrors;
      next(new ValidationError('Invalid path parameters', details));
      return;
    }

    req.params = parsed.data as unknown as Request['params'];
    next();
  };
}
