import type { Role } from '../../generated/prisma/enums';

/** The only user fields that may leave the API. */
export const publicUserFields = { id: true, name: true, email: true, role: true } as const;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}
