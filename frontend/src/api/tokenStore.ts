const KEY = 'event-tickets.token'

/** Keeps the JWT in localStorage so a page refresh does not log the user out. */
export const tokenStore = {
  get: (): string | null => localStorage.getItem(KEY),
  set: (token: string) => localStorage.setItem(KEY, token),
  clear: () => localStorage.removeItem(KEY),
}
