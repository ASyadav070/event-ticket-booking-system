import { NextFunction, Request, Response } from 'express';
import { BookingService } from '../services/bookingService';

export class BookingController {
    constructor(private readonly bookingService: BookingService) { }

    listMyBookings = async (
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> => {
        try {
            const userId = req.user!.id;
            const page = Math.max(1, req.query.page ? parseInt(req.query.page as string) : 1);
            const limit = Math.max(1, Math.min(100, req.query.limit ? parseInt(req.query.limit as string) : 10));
            const result = await this.bookingService.listUserBookings(userId, page, limit);
            res.status(200).json(result);
        } catch (error) {
            next(error);
        }
    };

    cancelBooking = async (
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> => {
        try {
            const userId = req.user!.id;
            const bookingId = req.params.id as string;
            const result = await this.bookingService.cancelBooking(userId, bookingId);
            res.status(200).json({
                ...result,
                seatsRestored: result.seatsRestored
            });
        } catch (error) {
            next(error);
        }
    };
}
