import { apiRequest } from './client'
import type { Booking, Event, EventFilters, EventInput, User } from './types'

export const authApi = {
  register: (input: { name: string; email: string; password: string }) =>
    apiRequest<{ user: User }>('/api/auth/register', { method: 'POST', body: input }),
  login: (input: { email: string; password: string }) =>
    apiRequest<{ token: string; user: User }>('/api/auth/login', { method: 'POST', body: input }),
  me: () => apiRequest<{ user: User }>('/api/auth/me'),
}

export const eventsApi = {
  search: (filters: EventFilters) => {
    // Send only the filters the user filled in.
    const params = new URLSearchParams(
      Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1]?.trim())),
    )
    const query = params.toString()
    return apiRequest<{ events: Event[] }>(`/api/events/search${query ? `?${query}` : ''}`)
  },
  create: (input: EventInput) => apiRequest<{ event: Event }>('/api/events', { method: 'POST', body: input }),
  update: (id: string, input: Partial<EventInput>) =>
    apiRequest<{ event: Event }>(`/api/events/${id}`, { method: 'PUT', body: input }),
  remove: (id: string) => apiRequest<void>(`/api/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) =>
    apiRequest<{ event: Event }>(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } }),
  book: (id: string, tickets: number) =>
    apiRequest<{ booking: Booking }>(`/api/events/${id}/book`, { method: 'POST', body: { tickets } }),
}

export const bookingsApi = {
  mine: () => apiRequest<{ bookings: Booking[] }>('/api/bookings/me'),
  cancel: (id: string) => apiRequest<{ booking: Booking }>(`/api/bookings/${id}/cancel`, { method: 'POST' }),
}
