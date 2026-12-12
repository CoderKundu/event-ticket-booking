import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { prisma } from '../lib/prisma';
import { verifyToken } from '../lib/tokens';
import { publicUserFields } from '../modules/auth/publicUser';
import '../types/express';

/** Requires a valid "Authorization: Bearer <jwt>" header and attaches the user to req.user. */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'Authentication required');
  }

  const userId = verifyToken(token);
  // Loading the user (rather than trusting the token alone) rejects deleted accounts
  // and means a role change takes effect immediately.
  const user = userId
    ? await prisma.user.findUnique({ where: { id: userId }, select: publicUserFields })
    : null;
  if (!user) {
    throw new AppError(401, 'Invalid or expired token');
  }

  req.user = user;
  next();
}
