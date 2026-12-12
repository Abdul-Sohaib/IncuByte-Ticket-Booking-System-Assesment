import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { User } from '../../src/modules/auth/user.model';
import { Booking } from '../../src/modules/bookings/booking.model';
import { Event } from '../../src/modules/events/event.model';

function futureDate(daysFromNow: number): Date {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
}

function pastDate(daysAgo: number): Date {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
}

async function createUserWithToken(role: 'USER' | 'ADMIN', email: string) {
  const passwordHash = await bcrypt.hash('password123', 10);
  const user = await User.create({
    name: email.split('@')[0],
    email,
    passwordHash,
    role,
  });
  const token = jwt.sign(
    { sub: user._id.toString(), email: user.email, role: user.role },
    process.env.JWT_SECRET!,
    { expiresIn: '1d' }
  );
  return { user, token };
}

describe('Bookings & Cancellation API', () => {
  const app = createApp();

  describe('POST /api/events/:id/book', () => {
    it('books tickets atomically, decrements seats, and snapshots historical price', async () => {
      const { token: userToken } = await createUserWithToken('USER', 'buyer@example.com');
      const { token: adminToken } = await createUserWithToken('ADMIN', 'admin@example.com');

      const event = await Event.create({
        eventCode: 'BOOK-1',
        name: 'Arijit Live',
        venue: 'Mumbai Arena',
        category: 'concert',
        startsAt: futureDate(10),
        ticketPrice: 1200,
        availableSeats: 10,
      });

      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        tickets: 3,
        unitPrice: 1200,
        totalPrice: 3600,
        status: 'CONFIRMED',
      });

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent?.availableSeats).toBe(7);

      // Update event price afterwards and verify historical booking price does not change
      await request(app)
        .put(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 2000 });

      const savedBooking = await Booking.findById(res.body.booking.id);
      expect(savedBooking?.unitPrice).toBe(1200);
      expect(savedBooking?.totalPrice).toBe(3600);
    });

    it('rejects zero, negative, fractional, or missing ticket counts without changing seats', async () => {
      const { token } = await createUserWithToken('USER', 'buyer@example.com');
      const event = await Event.create({
        eventCode: 'BOOK-VAL',
        name: 'Validation Show',
        venue: 'Delhi',
        category: 'theatre',
        startsAt: futureDate(5),
        ticketPrice: 500,
        availableSeats: 10,
      });

      for (const payload of [{ tickets: 0 }, { tickets: -2 }, { tickets: 1.5 }, {}]) {
        const res = await request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send(payload);
        expect(res.status).toBe(400);
      }

      const unchanged = await Event.findById(event._id);
      expect(unchanged?.availableSeats).toBe(10);
    });

    it('rejects booking for an event that has already started', async () => {
      const { token } = await createUserWithToken('USER', 'buyer@example.com');
      const pastEvent = await Event.create({
        eventCode: 'PAST-BOOK',
        name: 'Old Match',
        venue: 'Pune',
        category: 'sports',
        startsAt: pastDate(1),
        ticketPrice: 300,
        availableSeats: 20,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent._id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
    });

    it('rejects booking more seats than available and allows booking exact remaining seats', async () => {
      const { token } = await createUserWithToken('USER', 'buyer@example.com');
      const event = await Event.create({
        eventCode: 'EXACT-1',
        name: 'Limited Show',
        venue: 'Goa',
        category: 'concert',
        startsAt: futureDate(4),
        ticketPrice: 800,
        availableSeats: 2,
      });

      const tooMany = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 });

      expect(tooMany.status).toBe(409);
      expect((await Event.findById(event._id))?.availableSeats).toBe(2);

      const exact = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });

      expect(exact.status).toBe(201);
      expect((await Event.findById(event._id))?.availableSeats).toBe(0);
    });

    it('prevents overselling when two users concurrently book the last remaining seats', async () => {
      const { token: token1 } = await createUserWithToken('USER', 'u1@example.com');
      const { token: token2 } = await createUserWithToken('USER', 'u2@example.com');

      const event = await Event.create({
        eventCode: 'RACE-1',
        name: 'Hot Concert',
        venue: 'Bengaluru',
        category: 'concert',
        startsAt: futureDate(5),
        ticketPrice: 1000,
        availableSeats: 2,
      });

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${token1}`)
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${token2}`)
          .send({ tickets: 2 }),
      ]);

      const statuses = [res1.status, res2.status].sort();
      expect(statuses).toEqual([201, 409]);

      const finalEvent = await Event.findById(event._id);
      expect(finalEvent?.availableSeats).toBe(0);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event summary', async () => {
      const { token: token1 } = await createUserWithToken('USER', 'one@example.com');
      const { token: token2 } = await createUserWithToken('USER', 'two@example.com');

      const event = await Event.create({
        eventCode: 'MY-1',
        name: 'Tech Summit',
        venue: 'Hyderabad',
        category: 'conference',
        startsAt: futureDate(7),
        ticketPrice: 1500,
        availableSeats: 20,
      });

      await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${token1}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${token2}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${token1}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toMatchObject({
        tickets: 2,
        totalPrice: 3000,
        status: 'CONFIRMED',
      });
      expect(res.body.bookings[0].event.name).toBe('Tech Summit');
    });
  });

  describe('POST /api/bookings/:id/cancel and Event Delete Guard', () => {
    it('allows owner to cancel before event start and restores seats', async () => {
      const { token: ownerToken } = await createUserWithToken('USER', 'owner@example.com');
      const { token: otherToken } = await createUserWithToken('USER', 'other@example.com');

      const event = await Event.create({
        eventCode: 'CAN-1',
        name: 'Comedy Night',
        venue: 'Chennai',
        category: 'theatre',
        startsAt: futureDate(5),
        ticketPrice: 600,
        availableSeats: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.booking.id;

      // Another user cannot cancel
      const forbidden = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${otherToken}`);
      expect(forbidden.status).toBe(403);

      // Owner cancels
      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('CANCELLED');
      expect((await Event.findById(event._id))?.availableSeats).toBe(10);

      // Second cancel fails
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${ownerToken}`);
      expect(secondCancel.status).toBe(409);
      expect((await Event.findById(event._id))?.availableSeats).toBe(10);
    });

    it('restores seats only once under concurrent cancellation requests', async () => {
      const { token } = await createUserWithToken('USER', 'racecancel@example.com');
      const event = await Event.create({
        eventCode: 'RACE-CAN',
        name: 'Concurrent Cancel',
        venue: 'Kolkata',
        category: 'concert',
        startsAt: futureDate(6),
        ticketPrice: 500,
        availableSeats: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 });

      const bookingId = bookRes.body.booking.id;

      const [c1, c2] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${token}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${token}`),
      ]);

      const statuses = [c1.status, c2.status].sort();
      expect(statuses).toEqual([200, 409]);
      expect((await Event.findById(event._id))?.availableSeats).toBe(10);
    });

    it('rejects cancellation after event has started', async () => {
      const { user, token } = await createUserWithToken('USER', 'late@example.com');
      const event = await Event.create({
        eventCode: 'LATE-CAN',
        name: 'Started Event',
        venue: 'Delhi',
        category: 'sports',
        startsAt: pastDate(1),
        ticketPrice: 400,
        availableSeats: 5,
      });

      const booking = await Booking.create({
        userId: user._id,
        eventId: event._id,
        tickets: 2,
        unitPrice: 400,
        totalPrice: 800,
        status: 'CONFIRMED',
      });

      const res = await request(app)
        .post(`/api/bookings/${booking._id}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(400);
    });

    it('prevents admin from deleting an event that has confirmed bookings', async () => {
      const { token: userToken } = await createUserWithToken('USER', 'u@example.com');
      const { token: adminToken } = await createUserWithToken('ADMIN', 'a@example.com');

      const event = await Event.create({
        eventCode: 'NODEL-1',
        name: 'Booked Event',
        venue: 'Jaipur',
        category: 'concert',
        startsAt: futureDate(9),
        ticketPrice: 900,
        availableSeats: 10,
      });

      await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      const delRes = await request(app)
        .delete(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delRes.status).toBe(409);
    });
  });
});
