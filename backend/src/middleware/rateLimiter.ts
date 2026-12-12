import rateLimit from 'express-rate-limit';

export function createAuthRateLimiter(enabled: boolean) {
  return rateLimit({
    windowMs: 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => !enabled,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Too many authentication attempts, please try again later',
        },
      });
    },
  });
}
