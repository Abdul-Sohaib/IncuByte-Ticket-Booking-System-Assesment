import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env';
import { UnauthorizedError } from '../shared/errors/AppError';

export interface AuthUser {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Missing or invalid authorization token'));
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return next(new UnauthorizedError('Missing or invalid authorization token'));
  }

  try {
    const env = getEnv();
    const payload = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;

    if (!payload.sub || !payload.email || !payload.role) {
      return next(new UnauthorizedError('Invalid token payload'));
    }

    req.user = {
      id: String(payload.sub),
      email: String(payload.email),
      role: payload.role === 'ADMIN' ? 'ADMIN' : 'USER',
    };
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired token'));
  }
}
