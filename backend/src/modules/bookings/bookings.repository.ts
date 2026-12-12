import mongoose from 'mongoose';
import { Booking, type BookingDocument } from './booking.model';

export const bookingsRepository = {
  async findByUserId(userId: string): Promise<BookingDocument[]> {
    return Booking.find({ userId }).populate('eventId').sort({ bookedAt: -1 });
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
