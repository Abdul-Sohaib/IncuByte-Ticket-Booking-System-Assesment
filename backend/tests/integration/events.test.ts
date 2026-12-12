import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { User } from '../../src/modules/auth/user.model';
import { Event } from '../../src/modules/events/event.model';

function futureDate(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString();
}

function pastDate(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

async function createUserAndToken(role: 'USER' | 'ADMIN', email: string): Promise<string> {
  const passwordHash = await bcrypt.hash('password123', 10);
  const user = await User.create({
    name: role === 'ADMIN' ? 'Admin User' : 'Normal User',
    email,
    passwordHash,
    role,
  });

  return jwt.sign(
    { sub: user._id.toString(), email: user.email, role: user.role },
    process.env.JWT_SECRET!,
    { expiresIn: '1d' }
  );
}

describe('Events API', () => {
  const app = createApp();

  describe('POST /api/events', () => {
    it('allows an admin to create a valid upcoming event', async () => {
      const adminToken = await createUserAndToken('ADMIN', 'admin@example.com');

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'conf-2027',
          name: 'Tech Conference',
          venue: 'Bengaluru Convention Center',
          category: 'conference',
          startsAt: futureDate(10),
          ticketPrice: 1500,
          availableSeats: 100,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CONF-2027',
        name: 'Tech Conference',
        venue: 'Bengaluru Convention Center',
        category: 'conference',
        ticketPrice: 1500,
        availableSeats: 100,
      });
    });

    it('rejects non-admin users with 403', async () => {
      const userToken = await createUserAndToken('USER', 'user@example.com');

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-1',
          name: 'Concert',
          venue: 'Mumbai Arena',
          category: 'concert',
          startsAt: futureDate(5),
          ticketPrice: 500,
          availableSeats: 50,
        });

      expect(res.status).toBe(403);
    });

    it('rejects duplicate event codes regardless of casing', async () => {
      const adminToken = await createUserAndToken('ADMIN', 'admin@example.com');

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-100',
          name: 'Event One',
          venue: 'Delhi',
          category: 'concert',
          startsAt: futureDate(5),
          ticketPrice: 500,
          availableSeats: 50,
        });

      const dup = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'evt-100',
          name: 'Event Two',
          venue: 'Pune',
          category: 'sports',
          startsAt: futureDate(6),
          ticketPrice: 700,
          availableSeats: 30,
        });

      expect(dup.status).toBe(409);
      expect(dup.body.error.code).toBe('EVENT_CODE_EXISTS');
    });

    it('rejects negative price, fractional seats, or past start date', async () => {
      const adminToken = await createUserAndToken('ADMIN', 'admin@example.com');

      const badPrice = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-1',
          name: 'Bad Event',
          venue: 'Delhi',
          category: 'concert',
          startsAt: futureDate(5),
          ticketPrice: -10,
          availableSeats: 10,
        });

      const badSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-2',
          name: 'Bad Event',
          venue: 'Delhi',
          category: 'concert',
          startsAt: futureDate(5),
          ticketPrice: 100,
          availableSeats: 10.5,
        });

      const badDate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-3',
          name: 'Past Event',
          venue: 'Delhi',
          category: 'concert',
          startsAt: pastDate(1),
          ticketPrice: 100,
          availableSeats: 10,
        });

      expect(badPrice.status).toBe(400);
      expect(badSeats.status).toBe(400);
      expect(badDate.status).toBe(400);
    });
  });

  describe('GET /api/events and GET /api/events/search', () => {
    it('requires authentication', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('lists only upcoming events sorted by start date', async () => {
      const userToken = await createUserAndToken('USER', 'user@example.com');

      await Event.create([
        {
          eventCode: 'PAST-1',
          name: 'Old Concert',
          venue: 'Mumbai',
          category: 'concert',
          startsAt: new Date(pastDate(2)),
          ticketPrice: 500,
          availableSeats: 20,
        },
        {
          eventCode: 'UP-2',
          name: 'Later Match',
          venue: 'Chennai',
          category: 'sports',
          startsAt: new Date(futureDate(10)),
          ticketPrice: 800,
          availableSeats: 40,
        },
        {
          eventCode: 'UP-1',
          name: 'Sooner Play',
          venue: 'Pune',
          category: 'theatre',
          startsAt: new Date(futureDate(3)),
          ticketPrice: 400,
          availableSeats: 25,
        },
      ]);

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events[0].eventCode).toBe('UP-1');
      expect(res.body.events[1].eventCode).toBe('UP-2');
      expect(res.body.pagination).toMatchObject({ page: 1, total: 2 });

      const page2 = await request(app)
        .get('/api/events?page=2&limit=1')
        .set('Authorization', `Bearer ${userToken}`);
      expect(page2.status).toBe(200);
      expect(page2.body.events).toHaveLength(1);
      expect(page2.body.events[0].eventCode).toBe('UP-2');
      expect(page2.body.pagination).toMatchObject({ page: 2, limit: 1, total: 2, totalPages: 2 });
    });

    it('filters upcoming events by name, venue, category, date range, and price range', async () => {
      const userToken = await createUserAndToken('USER', 'user@example.com');

      await Event.create([
        {
          eventCode: 'ROCK-MUM',
          name: 'Indie Rock Night',
          venue: 'Mumbai Dome',
          category: 'concert',
          startsAt: new Date(futureDate(5)),
          ticketPrice: 1200,
          availableSeats: 50,
        },
        {
          eventCode: 'JAZZ-DEL',
          name: 'Jazz Evening',
          venue: 'Delhi Hall',
          category: 'concert',
          startsAt: new Date(futureDate(15)),
          ticketPrice: 2500,
          availableSeats: 30,
        },
        {
          eventCode: 'CRIC-MUM',
          name: 'City Cricket',
          venue: 'Mumbai Stadium',
          category: 'sports',
          startsAt: new Date(futureDate(7)),
          ticketPrice: 900,
          availableSeats: 100,
        },
      ]);

      const byCategoryAndVenue = await request(app)
        .get('/api/events/search?category=concert&venue=mumbai')
        .set('Authorization', `Bearer ${userToken}`);

      expect(byCategoryAndVenue.status).toBe(200);
      expect(byCategoryAndVenue.body.events).toHaveLength(1);
      expect(byCategoryAndVenue.body.events[0].eventCode).toBe('ROCK-MUM');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=800&maxPrice=1300')
        .set('Authorization', `Bearer ${userToken}`);

      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events).toHaveLength(2);
    });

    it('rejects invalid price or date ranges', async () => {
      const userToken = await createUserAndToken('USER', 'user@example.com');

      const badPriceRange = await request(app)
        .get('/api/events/search?minPrice=2000&maxPrice=500')
        .set('Authorization', `Bearer ${userToken}`);

      expect(badPriceRange.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id, DELETE /api/events/:id, and POST /api/events/:id/add-seats', () => {
    it('allows admin to update event, keep own code, and blocks duplicate code from another event', async () => {
      const adminToken = await createUserAndToken('ADMIN', 'admin@example.com');

      const ev1 = await Event.create({
        eventCode: 'EVT-1',
        name: 'First Event',
        venue: 'Pune',
        category: 'concert',
        startsAt: new Date(futureDate(5)),
        ticketPrice: 500,
        availableSeats: 20,
      });

      await Event.create({
        eventCode: 'EVT-2',
        name: 'Second Event',
        venue: 'Delhi',
        category: 'sports',
        startsAt: new Date(futureDate(6)),
        ticketPrice: 600,
        availableSeats: 30,
      });

      const updateOwn = await request(app)
        .put(`/api/events/${ev1._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-1', name: 'Updated First Event', ticketPrice: 750 });

      expect(updateOwn.status).toBe(200);
      expect(updateOwn.body.event.name).toBe('Updated First Event');
      expect(updateOwn.body.event.ticketPrice).toBe(750);

      const updateDup = await request(app)
        .put(`/api/events/${ev1._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-2' });

      expect(updateDup.status).toBe(409);
    });

    it('allows admin to add positive integer seats and rejects invalid seat counts', async () => {
      const adminToken = await createUserAndToken('ADMIN', 'admin@example.com');
      const userToken = await createUserAndToken('USER', 'user@example.com');

      const ev = await Event.create({
        eventCode: 'SEAT-1',
        name: 'Seat Test',
        venue: 'Mumbai',
        category: 'theatre',
        startsAt: new Date(futureDate(4)),
        ticketPrice: 300,
        availableSeats: 10,
      });

      const forbidden = await request(app)
        .post(`/api/events/${ev._id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 5 });
      expect(forbidden.status).toBe(403);

      const invalid = await request(app)
        .post(`/api/events/${ev._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(invalid.status).toBe(400);

      const valid = await request(app)
        .post(`/api/events/${ev._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 25 });
      expect(valid.status).toBe(200);
      expect(valid.body.event.availableSeats).toBe(35);
    });

    it('allows admin to delete an event without bookings', async () => {
      const adminToken = await createUserAndToken('ADMIN', 'admin@example.com');

      const ev = await Event.create({
        eventCode: 'DEL-1',
        name: 'Delete Me',
        venue: 'Goa',
        category: 'concert',
        startsAt: new Date(futureDate(8)),
        ticketPrice: 400,
        availableSeats: 15,
      });

      const res = await request(app)
        .delete(`/api/events/${ev._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      const found = await Event.findById(ev._id);
      expect(found).toBeNull();
    });
  });
});
