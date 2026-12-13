import type { PrismaClient } from '@prisma/client';
import express from 'express';
import cors from 'cors';
import { config } from './config';
import { prisma as defaultPrisma } from './config/db';
import { AuthController } from './controllers/authController';
import { EventController } from './controllers/eventController';
import { BookingController } from './controllers/bookingController';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { PrismaEventRepository } from './repositories/eventRepository';
import { PrismaUserRepository } from './repositories/userRepository';
import { PrismaBookingRepository } from './repositories/bookingRepository';
import { createAuthRouter } from './routes/authRoutes';
import { createEventRouter } from './routes/eventRoutes';
import { createBookingRouter } from './routes/bookingRoutes';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';
import { BookingService } from './services/bookingService';

export interface AppOptions {
  prismaClient?: PrismaClient;
  jwtSecret?: string;
  enableAuthRateLimit?: boolean;
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  const prismaClient = options.prismaClient ?? defaultPrisma;
  const jwtSecret = options.jwtSecret ?? config.jwtSecret;
  const enableAuthRateLimit =
    options.enableAuthRateLimit ?? config.nodeEnv !== 'test';

  app.use(
    cors({
      origin: config.corsOrigin,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', message: 'Event Ticket Booking API is running' });
  });

  const userRepository = new PrismaUserRepository(prismaClient);
  const authService = new AuthService(userRepository, jwtSecret);
  const authController = new AuthController(authService);

  app.use('/api/auth', createAuthRouter(authController, enableAuthRateLimit));

  const eventRepository = new PrismaEventRepository(prismaClient);
  const eventService = new EventService(eventRepository);
  const bookingRepository = new PrismaBookingRepository(prismaClient);
  const bookingService = new BookingService(bookingRepository, eventRepository, prismaClient);
  const eventController = new EventController(eventService, bookingService);
  const bookingController = new BookingController(bookingService);

  app.use('/api/events', createEventRouter(eventController, jwtSecret));
  app.use('/api/bookings', createBookingRouter(bookingController, jwtSecret));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
