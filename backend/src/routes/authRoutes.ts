import { Router } from 'express';
import { z } from 'zod';
import { AuthController } from '../controllers/authController';
import { createAuthRateLimiter } from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';

const registerSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export function createAuthRouter(
  controller: AuthController,
  enableAuthRateLimit: boolean,
): Router {
  const router = Router();
  const authRateLimiter = createAuthRateLimiter(enableAuthRateLimit);

  router.post(
    '/register',
    authRateLimiter,
    validateBody(registerSchema),
    controller.register,
  );

  router.post(
    '/login',
    authRateLimiter,
    validateBody(loginSchema),
    controller.login,
  );

  return router;
}
