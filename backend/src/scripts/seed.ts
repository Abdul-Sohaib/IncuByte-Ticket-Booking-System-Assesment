import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { getEnv } from '../config/env';
import { User } from '../modules/auth/user.model';
import { Event } from '../modules/events/event.model';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

async function seed(): Promise<void> {
  const env = getEnv();
  await connectDatabase(env.DATABASE_URL);

  const adminName = process.env.ADMIN_NAME || 'Admin User';
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
    });
    console.log(`Seeded admin user: ${adminEmail}`);
  } else {
    console.log(`Admin user already exists: ${adminEmail}`);
  }

  const eventCount = await Event.countDocuments();
  if (eventCount === 0) {
    const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    await Event.create([
      {
        eventCode: 'CONF-2027',
        name: 'India Tech Summit',
        venue: 'Bengaluru Convention Center',
        category: 'conference',
        startsAt: daysFromNow(14),
        ticketPrice: 1499,
        availableSeats: 120,
      },
      {
        eventCode: 'CONC-2027',
        name: 'Indie Acoustic Night',
        venue: 'Mumbai Amphitheatre',
        category: 'concert',
        startsAt: daysFromNow(7),
        ticketPrice: 799,
        availableSeats: 60,
      },
      {
        eventCode: 'SPRT-2027',
        name: 'City Premier Cricket',
        venue: 'Pune Stadium',
        category: 'sports',
        startsAt: daysFromNow(21),
        ticketPrice: 999,
        availableSeats: 200,
      },
    ]);
    console.log('Seeded 3 sample upcoming events');
  } else {
    console.log(`Skipped sample events (${eventCount} already exist)`);
  }

  await disconnectDatabase();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
