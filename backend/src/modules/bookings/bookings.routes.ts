import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { bookingsController } from './bookings.controller';

export const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get('/me', bookingsController.myBookings);
bookingsRouter.post('/:id/cancel', bookingsController.cancel);
