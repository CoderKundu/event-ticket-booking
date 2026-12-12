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

/** Returns the user id from a valid token, or null if the token is forged, malformed or expired. */
export function verifyToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, secret());
    return typeof payload === 'object' && typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}
