export type Role = 'USER' | 'ADMIN'

export interface User {
  id: string
  name: string
  email: string
  role: Role
}

export interface Event {
  id: string
  code: string
  name: string
  description: string | null
  venue: string
  category: string
  startsAt: string
  price: number
  seatsAvailable: number
}

export interface Booking {
  id: string
  tickets: number
  totalPrice: number
  status: 'CONFIRMED' | 'CANCELLED'
  bookedAt: string
  cancelledAt: string | null
  event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'startsAt'>
}

export interface EventFilters {
  name?: string
  venue?: string
  category?: string
  from?: string
  to?: string
  minPrice?: string
  maxPrice?: string
}

export type EventInput = Omit<Event, 'id' | 'description'> & { description?: string }
