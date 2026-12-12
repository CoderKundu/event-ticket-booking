import { z } from 'zod';
import { requiredOr } from '../../lib/validation';

const text = (label: string) => z.string({ error: requiredOr(label, `${label} must be text`) });

const email = text('Email').trim().toLowerCase().pipe(z.email('Email must be valid'));

export const registerSchema = z.object({
  name: text('Name').trim().min(1, 'Name is required'),
  email,
  password: text('Password').min(8, 'Password must be at least 8 characters'),
});

export const loginSchema = z.object({
  email,
  password: text('Password').min(1, 'Password is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
