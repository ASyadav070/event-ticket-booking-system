import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';

describe('NotFound Middleware', () => {
    let app: any;

    beforeAll(() => {
        app = createApp();
    });

    it('should return 404 for non-existent routes', async () => {
        const response = await request(app).get('/api/non-existent-route');

        expect(response.status).toBe(404);
        expect(response.body).toEqual({
            error: {
                code: 'VALIDATION_ERROR',
                message: 'Route GET /api/non-existent-route not found',
            },
        });
    });
});
