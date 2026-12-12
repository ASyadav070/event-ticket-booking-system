import { Router } from 'express';
import { z } from 'zod';
import { EventController } from '../controllers/eventController';
import { authenticate } from '../middleware/auth';
import { authorizeAdmin } from '../middleware/authorize';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middleware/validate';

const eventCategoryEnum = z.enum([
  'CONCERT',
  'CONFERENCE',
  'SPORTS',
  'THEATRE',
]);

const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

const searchQuerySchema = paginationQuerySchema.extend({
  name: z.string().trim().min(1).optional(),
  venue: z.string().trim().min(1).optional(),
  category: eventCategoryEnum.optional(),
  startAtGte: z.string().datetime({ offset: true }).optional(),
  startAtLte: z.string().datetime({ offset: true }).optional(),
  priceGte: z.coerce.number().min(0).optional(),
  priceLte: z.coerce.number().min(0).optional(),
});

const eventIdParamSchema = z.object({
  id: z.string().uuid('Invalid event ID'),
});

const createEventSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .regex(
      /^[A-Z0-9-]+$/,
      'eventCode must contain only uppercase letters, numbers, and hyphens',
    ),
  name: z.string().trim().min(1, 'name is required'),
  venue: z.string().trim().min(1, 'venue is required'),
  category: eventCategoryEnum,
  startAt: z.string().datetime({ offset: true }),
  ticketPrice: z.number().positive('ticketPrice must be greater than 0'),
  seatsAvailable: z
    .number()
    .int()
    .min(0, 'seatsAvailable must be a non-negative integer'),
});

const updateEventSchema = z
  .object({
    eventCode: z
      .string()
      .trim()
      .regex(
        /^[A-Z0-9-]+$/,
        'eventCode must contain only uppercase letters, numbers, and hyphens',
      )
      .optional(),
    name: z.string().trim().min(1, 'name cannot be empty').optional(),
    venue: z.string().trim().min(1, 'venue cannot be empty').optional(),
    category: eventCategoryEnum.optional(),
    startAt: z.string().datetime({ offset: true }).optional(),
    ticketPrice: z
      .number()
      .positive('ticketPrice must be greater than 0')
      .optional(),
  })
  .strict();

const bookEventSchema = z.object({
  tickets: z.number().int().min(1).max(10),
});

const addSeatsSchema = z.object({
  seats: z.number().int().min(1),
});

export function createEventRouter(
  controller: EventController,
  jwtSecret: string,
): Router {
  const router = Router();
  const requireAuth = authenticate(jwtSecret);

  router.get('/', validateQuery(paginationQuerySchema), controller.listUpcoming);
  router.get('/search', validateQuery(searchQuerySchema), controller.search);

  router.post(
    '/',
    requireAuth,
    authorizeAdmin,
    validateBody(createEventSchema),
    controller.create,
  );

  router.post(
    '/:id/book',
    requireAuth,
    validateParams(eventIdParamSchema),
    validateBody(bookEventSchema),
    controller.book,
  );

  router.post(
    '/:id/add-seats',
    requireAuth,
    authorizeAdmin,
    validateParams(eventIdParamSchema),
    validateBody(addSeatsSchema),
    controller.addSeats,
  );

  router.put(
    '/:id',
    requireAuth,
    authorizeAdmin,
    validateParams(eventIdParamSchema),
    validateBody(updateEventSchema),
    controller.update,
  );

  router.delete(
    '/:id',
    requireAuth,
    authorizeAdmin,
    validateParams(eventIdParamSchema),
    controller.remove,
  );

  return router;
}
