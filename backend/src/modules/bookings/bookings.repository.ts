import mongoose from 'mongoose';
import { Booking, type BookingDocument } from './booking.model';

export const bookingsRepository = {
  async findByUserId(
    userId: string,
    page = 1,
    limit = 10
  ): Promise<{ items: BookingDocument[]; total: number }> {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Booking.find({ userId }).populate('eventId').sort({ bookedAt: -1 }).skip(skip).limit(limit),
      Booking.countDocuments({ userId }),
    ]);
    return { items, total };
  },

  async findById(id: string, session?: mongoose.ClientSession): Promise<BookingDocument | null> {
    const query = Booking.findById(id);
    if (session) query.session(session);
    return query;
  },

  async hasConfirmedBookingsForEvent(eventId: string): Promise<boolean> {
    const count = await Booking.countDocuments({ eventId, status: 'CONFIRMED' });
    return count > 0;
  },
};
