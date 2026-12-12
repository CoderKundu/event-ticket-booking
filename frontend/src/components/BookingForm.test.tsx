import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { eventsApi } from '../api/endpoints'
import type { Booking } from '../api/types'
import { makeEvent } from '../test/fixtures'
import { BookingForm } from './BookingForm'

vi.mock('../api/endpoints', () => ({ eventsApi: { book: vi.fn() } }))
const book = vi.mocked(eventsApi.book)

function bookingFor(tickets: number, totalPrice: number): Booking {
  return {
    id: 'b1',
    tickets,
    totalPrice,
    status: 'CONFIRMED',
    bookedAt: new Date().toISOString(),
    cancelledAt: null,
    event: { id: 'e', code: 'E', name: 'E', venue: 'V', startsAt: new Date().toISOString() },
  }
}

// Braces matter: a function returned from beforeEach is run as a cleanup hook after each test.
beforeEach(() => {
  book.mockReset()
})

describe('BookingForm', () => {
  it('says "for free" when booking a free event', async () => {
    book.mockResolvedValue({ booking: bookingFor(1, 0) })
    render(<BookingForm event={makeEvent({ price: 0 })} onBooked={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: 'Book' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Booked 1 ticket for free')
  })

  it('books the chosen number of tickets and confirms the total', async () => {
    const event = makeEvent({ seatsAvailable: 10, price: 500 })
    const onBooked = vi.fn()
    book.mockResolvedValue({ booking: bookingFor(2, 1000) })
    render(<BookingForm event={event} onBooked={onBooked} />)

    const tickets = screen.getByLabelText('Tickets')
    await userEvent.clear(tickets)
    await userEvent.type(tickets, '2')
    await userEvent.click(screen.getByRole('button', { name: 'Book' }))

    expect(book).toHaveBeenCalledWith(event.id, 2)
    expect(await screen.findByRole('status')).toHaveTextContent('Booked 2 tickets for ₹1,000.00')
    expect(onBooked).toHaveBeenCalledWith(2)
  })

  it('is disabled and says Sold out when no seats are left', () => {
    render(<BookingForm event={makeEvent({ seatsAvailable: 0 })} onBooked={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled()
    expect(screen.getByLabelText('Tickets')).toBeDisabled()
  })

  it('is disabled once the event has started', () => {
    const started = makeEvent({ startsAt: new Date(Date.now() - 60_000).toISOString(), seatsAvailable: 10 })
    render(<BookingForm event={started} onBooked={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Event started' })).toBeDisabled()
  })

  it.each([
    ['zero', '0'],
    ['more than the seats left', '6'],
    ['a decimal', '2.5'],
  ])('does not allow booking when the ticket count is %s', async (_case, value) => {
    render(<BookingForm event={makeEvent({ seatsAvailable: 5 })} onBooked={vi.fn()} />)

    const tickets = screen.getByLabelText('Tickets')
    await userEvent.clear(tickets)
    await userEvent.type(tickets, value)

    expect(screen.getByRole('button', { name: 'Book' })).toBeDisabled()
  })

  it('shows the API error when the booking is refused', async () => {
    book.mockRejectedValue(new ApiError(409, 'Only 1 seats are available'))
    render(<BookingForm event={makeEvent({ seatsAvailable: 5 })} onBooked={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: 'Book' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seats are available')
  })
})
