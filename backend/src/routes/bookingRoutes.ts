import { Router } from 'express';
import { z } from 'zod';
import { BookingController } from '../controllers/bookingController';
import { authenticate } from '../middleware/auth';
import { authorizeAdmin } from '../middleware/authorize';
import { validateBody, validateParams } from '../middleware/validate';

const bookingIdParamSchema = z.object({
    id: z.string().uuid('Invalid booking ID'),
});

const cancelBookingSchema = z.object({});

export function createBookingRouter(
    controller: BookingController,
    jwtSecret: string,
): Router {
    const router = Router();
    const requireAuth = authenticate(jwtSecret);

    router.get('/me', requireAuth, controller.listMyBookings);
    router.post(
        '/:id/cancel',
        requireAuth,
        validateParams(bookingIdParamSchema),
        controller.cancelBooking,
    );

    return router;
}
