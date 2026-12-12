import jwt from 'jsonwebtoken';
import type { Role } from '../generated/prisma/enums';

const TOKEN_TTL = '1d';

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error('JWT_SECRET is not set');
  return value;
}

export function signToken(user: { id: string; role: Role }): string {
  return jwt.sign({ role: user.role }, secret(), { subject: user.id, expiresIn: TOKEN_TTL });
}
