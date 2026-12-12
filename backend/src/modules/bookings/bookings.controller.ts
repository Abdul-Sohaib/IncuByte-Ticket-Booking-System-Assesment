import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../../shared/errors/AppError';
import { bookingsService } from './bookings.service';

export const bookingsController = {
  async book(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        return next(new UnauthorizedError('Authentication required'));
      }
      const booking = await bookingsService.bookTickets(
        req.user.id,
        String(req.params.id),
        req.body.tickets
      );
      res.status(201).json({ booking });
    } catch (err) {
      next(err);
    }
  },

  async myBookings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        return next(new UnauthorizedError('Authentication required'));
      }
      const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
      const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit || '10'), 10) || 10));
      const result = await bookingsService.getMyBookings(req.user.id, page, limit);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        return next(new UnauthorizedError('Authentication required'));
      }
      const booking = await bookingsService.cancelBooking(req.user.id, String(req.params.id));
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  },
};
