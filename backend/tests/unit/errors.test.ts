import { describe, it, expect } from 'vitest';
import request from 'supertest';
import express from 'express';
import { AppError, ValidationError, UnauthorizedError } from '../../src/utils/errors';
import { errorHandler } from '../../src/middleware/errorHandler';
import { notFound } from '../../src/middleware/notFound';

describe('Error handling & standard error envelope (OD-17, API-12)', () => {
  function createTestApp() {
    const app = express();
    app.get('/validation-error', () => {
      throw new ValidationError('Invalid input', { field: 'email' });
    });
    app.get('/unauthorized', () => {
      throw new UnauthorizedError('Invalid token');
    });
    app.get('/unexpected', () => {
      throw new Error('Database connection string leaked');
    });
    app.use(notFound);
    app.use(errorHandler);
    return app;
  }

  it('formats AppError subclasses into the standard error envelope', async () => {
    const app = createTestApp();
    const res = await request(app).get('/validation-error');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: { field: 'email' },
      },
    });
  });

  it('returns 401 UNAUTHORIZED for UnauthorizedError', async () => {
    const app = createTestApp();
    const res = await request(app).get('/unauthorized');

    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid token',
      },
    });
  });

  it('sanitizes unexpected errors into 500 INTERNAL_SERVER_ERROR without leaking details', async () => {
    const app = createTestApp();
    const res = await request(app).get('/unexpected');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    });
  });

  it('exposes AppError properties cleanly', () => {
    const err = new AppError(409, 'DUPLICATE_EVENT_CODE', 'Event code already exists');
    expect(err.statusCode).toBe(409);
    expect(err.code).toBe('DUPLICATE_EVENT_CODE');
    expect(err.message).toBe('Event code already exists');
  });
});
