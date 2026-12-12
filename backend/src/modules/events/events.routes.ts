import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validateBody, validateQuery } from '../../middleware/validate';
import { bookingsController } from '../bookings/bookings.controller';
import { bookTicketsSchema } from '../bookings/bookings.schemas';
import { eventsController } from './events.controller';
import {
  addSeatsSchema,
  createEventSchema,
  paginationQuerySchema,
  searchEventsSchema,
  updateEventSchema,
} from './events.schemas';

export const eventsRouter = Router();

eventsRouter.use(authenticate);

// Register /search before /:id so Express does not treat "search" as an event ID
eventsRouter.get('/search', validateQuery(searchEventsSchema), eventsController.search);
eventsRouter.get('/', validateQuery(paginationQuerySchema), eventsController.list);

eventsRouter.post('/', authorize('ADMIN'), validateBody(createEventSchema), eventsController.create);
eventsRouter.put('/:id', authorize('ADMIN'), validateBody(updateEventSchema), eventsController.update);
eventsRouter.delete('/:id', authorize('ADMIN'), eventsController.remove);
eventsRouter.post(
  '/:id/add-seats',
  authorize('ADMIN'),
  validateBody(addSeatsSchema),
  eventsController.addSeats
);
eventsRouter.post('/:id/book', validateBody(bookTicketsSchema), bookingsController.book);
