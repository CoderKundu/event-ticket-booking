import { ApiError } from '../api/client'

export interface FormErrors {
  message: string | null
  fields: Record<string, string>
}

export const noErrors: FormErrors = { message: null, fields: {} }

/**
 * Splits an error into a banner message and per-field messages. When every problem
 * belongs to a field, the banner stays empty so the user is not told twice.
 */
export function toFormErrors(error: unknown): FormErrors {
  if (error instanceof ApiError) {
    const hasFieldErrors = Object.keys(error.fieldErrors).length > 0
    return { message: hasFieldErrors ? null : error.message, fields: error.fieldErrors }
  }
  return { message: 'Something went wrong. Please try again.', fields: {} }
}
