import mongoose from 'mongoose';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../shared/errors/AppError';
import { Event, type EventDocument } from '../events/event.model';
import { Booking, type BookingDocument } from './booking.model';
import { bookingsRepository } from './bookings.repository';

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
  event?: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    startsAt: string;
  };
}

function toBookingDto(booking: BookingDocument, populatedEvent?: EventDocument): BookingDto {
  const dto: BookingDto = {
    id: booking._id.toString(),
    userId: booking.userId.toString(),
    eventId: populatedEvent ? populatedEvent._id.toString() : booking.eventId.toString(),
    tickets: booking.tickets,
    unitPrice: booking.unitPrice,
    totalPrice: booking.totalPrice,
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
  };

  if (populatedEvent) {
    dto.event = {
      id: populatedEvent._id.toString(),
      eventCode: populatedEvent.eventCode,
      name: populatedEvent.name,
      venue: populatedEvent.venue,
      category: populatedEvent.category,
      startsAt: populatedEvent.startsAt.toISOString(),
    };
  }

  return dto;
}

function assertValidObjectId(id: string, label: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new BadRequestError(`Invalid ${label} ID format`, 'INVALID_ID');
  }
}

export const bookingsService = {
  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
    now = new Date()
  ): Promise<BookingDto> {
    assertValidObjectId(eventId, 'event');

    const session = await mongoose.startSession();
    try {
      let createdBooking: BookingDocument | null = null;

      await session.withTransaction(async () => {
        // Atomically decrement seats only if event has not started and has enough seats
        const updatedEvent = await Event.findOneAndUpdate(
          {
            _id: eventId,
            startsAt: { $gt: now },
            availableSeats: { $gte: tickets },
          },
          { $inc: { availableSeats: -tickets } },
          { returnDocument: 'after', session }
        );

        if (!updatedEvent) {
          const existing = await Event.findById(eventId).session(session);
          if (!existing) {
            throw new NotFoundError('Event not found');
          }
          if (existing.startsAt <= now) {
            throw new BadRequestError('Cannot book an event that has already started', 'EVENT_STARTED');
          }
          throw new ConflictError(
            `Only ${existing.availableSeats} seat(s) available`,
            'INSUFFICIENT_SEATS'
          );
        }

        const unitPrice = updatedEvent.ticketPrice;
        const totalPrice = unitPrice * tickets;

        const [booking] = await Booking.create(
          [
            {
              userId,
              eventId: updatedEvent._id,
              tickets,
              unitPrice,
              totalPrice,
              bookedAt: now,
              status: 'CONFIRMED',
            },
          ],
          { session }
        );

        createdBooking = booking;
      });

      return toBookingDto(createdBooking!);
    } finally {
      await session.endSession();
    }
  },

  async getMyBookings(userId: string, page = 1, limit = 10) {
    const { items, total } = await bookingsRepository.findByUserId(userId, page, limit);
    const bookings = items.map((booking) => {
      const populated =
        booking.eventId && typeof booking.eventId === 'object' && 'name' in booking.eventId
          ? (booking.eventId as unknown as EventDocument)
          : undefined;
      return toBookingDto(booking, populated);
    });
    return {
      bookings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async cancelBooking(userId: string, bookingId: string, now = new Date()): Promise<BookingDto> {
    assertValidObjectId(bookingId, 'booking');

    const session = await mongoose.startSession();
    try {
      let cancelledBooking: BookingDocument | null = null;

      await session.withTransaction(async () => {
        const booking = await bookingsRepository.findById(bookingId, session);
        if (!booking) {
          throw new NotFoundError('Booking not found');
        }

        if (booking.userId.toString() !== userId) {
          throw new ForbiddenError('You can only cancel your own bookings');
        }

        if (booking.status === 'CANCELLED') {
          throw new ConflictError('Booking is already cancelled', 'ALREADY_CANCELLED');
        }

        const event = await Event.findById(booking.eventId).session(session);
        if (!event) {
          throw new NotFoundError('Associated event not found');
        }

        if (event.startsAt <= now) {
          throw new BadRequestError(
            'Cannot cancel a booking after the event has started',
            'EVENT_STARTED'
          );
        }

        // Conditional flip prevents two concurrent cancel requests from restoring seats twice
        const updated = await Booking.findOneAndUpdate(
          { _id: bookingId, userId, status: 'CONFIRMED' },
          { $set: { status: 'CANCELLED' } },
          { returnDocument: 'after', session }
        );

        if (!updated) {
          throw new ConflictError('Booking is already cancelled', 'ALREADY_CANCELLED');
        }

        await Event.updateOne(
          { _id: booking.eventId },
          { $inc: { availableSeats: booking.tickets } },
          { session }
        );

        cancelledBooking = updated;
      });

      return toBookingDto(cancelledBooking!);
    } finally {
      await session.endSession();
    }
  },
};
