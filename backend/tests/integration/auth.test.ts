import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { User } from '../../src/modules/auth/user.model';

describe('Authentication API', () => {
  const app = createApp();

  describe('POST /api/auth/register', () => {
    it('registers a new user, hashes password, and returns a token without passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'Alice@Example.com',
        password: 'password123',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.user.id).toBeTypeOf('string');
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.password).toBeUndefined();

      const savedUser = await User.findOne({ email: 'alice@example.com' }).select('+passwordHash');
      expect(savedUser).not.toBeNull();
      expect(savedUser?.passwordHash).not.toBe('password123');
      expect(savedUser?.passwordHash.startsWith('$2')).toBe(true);
    });

    it('ignores role escalation in registration body and always sets role to USER', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Attacker',
        email: 'attacker@example.com',
        password: 'password123',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');
    });

    it('rejects duplicate email regardless of letter casing', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'ALICE@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_EXISTS');
    });

    it('rejects invalid email or short password', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with valid credentials and returns a JWT', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'secret123',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'BOB@example.com',
        password: 'secret123',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Bob',
        email: 'bob@example.com',
        role: 'USER',
      });
    });

    it('returns the same generic 401 error for wrong password and unknown email', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'secret123',
      });

      const wrongPassword = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'wrong-password',
      });

      const unknownEmail = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'secret123',
      });

      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.body.error.message).toBe('Invalid email or password');
      expect(unknownEmail.body.error.message).toBe('Invalid email or password');
    });
  });

  describe('GET /api/auth/me (Protected Route Check)', () => {
    it('returns current user for a valid Bearer token', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Carol',
        email: 'carol@example.com',
        password: 'password123',
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registerRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({
        name: 'Carol',
        email: 'carol@example.com',
        role: 'USER',
      });
    });

    it('rejects missing or invalid token with 401', async () => {
      const missing = await request(app).get('/api/auth/me');
      const invalid = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not-a-valid-jwt');

      expect(missing.status).toBe(401);
      expect(invalid.status).toBe(401);
    });
  });
});
