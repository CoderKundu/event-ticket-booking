import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import '../types/express';

/** Must run after authenticate: lets only admins through, everyone else gets 403. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'ADMIN') {
    throw new AppError(403, 'Admin access required');
  }
  next();
}
