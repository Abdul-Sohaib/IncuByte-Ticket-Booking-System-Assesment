import type { NextFunction, Request, Response } from 'express';
import type { SearchEventsInput } from './events.schemas';
import { eventsService } from './events.service';

export const eventsController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventsService.createEvent(req.body);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  },

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { page, limit } = (
        req as Request & { validatedQuery: { page: number; limit: number } }
      ).validatedQuery;
      const result = await eventsService.listUpcomingEvents(page, limit);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req as Request & { validatedQuery: SearchEventsInput }).validatedQuery;
      const result = await eventsService.searchEvents(query);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventsService.updateEvent(String(req.params.id), req.body);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  },

  async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const event = await eventsService.addSeats(String(req.params.id), req.body.seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await eventsService.deleteEvent(String(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  },
};
