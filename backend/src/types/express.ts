import type { PublicUser } from '../modules/auth/publicUser';

declare global {
  namespace Express {
    interface Request {
      /** Set by the authenticate middleware. */
      user?: PublicUser;
    }
  }
}

export {};
