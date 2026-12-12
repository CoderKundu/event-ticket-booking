import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { bookingsApi } from '../api/endpoints'
import { ToastProvider } from '../components/Toast'
import { daysAgo, makeBooking } from '../test/fixtures'
import { BookingsPage } from './BookingsPage'

vi.mock('../api/endpoints', () => ({ bookingsApi: { mine: vi.fn(), cancel: vi.fn() } }))
const mine = vi.mocked(bookingsApi.mine)
const cancel = vi.mocked(bookingsApi.cancel)

function renderPage() {
  render(
    <ToastProvider>
      <MemoryRouter>
        <BookingsPage />
      </MemoryRouter>
    </ToastProvider>,
  )
}

const row = (name: string) => screen.findByRole('article', { name })

beforeEach(() => {
  mine.mockReset()
  cancel.mockReset()
})

describe('BookingsPage', () => {
  it('lists bookings with tickets, total and status', async () => {
    mine.mockResolvedValue({ bookings: [makeBooking({ tickets: 3, totalPrice: 1500 }, { name: 'Jazz Evening' })] })

    renderPage()

    const card = await row('Jazz Evening')
    expect(within(card).getByText('3 tickets')).toBeInTheDocument()
    expect(within(card).getByText('₹1,500.00')).toBeInTheDocument()
    expect(within(card).getByText('Confirmed')).toBeInTheDocument()
  })

  it('shows a free booking as "Free" rather than ₹0.00', async () => {
    mine.mockResolvedValue({ bookings: [makeBooking({ tickets: 1, totalPrice: 0 }, { name: 'Craft Conf' })] })

    renderPage()

    expect(within(await row('Craft Conf')).getByText('Free')).toBeInTheDocument()
  })

  it('offers Cancel only for confirmed bookings of events that have not started', async () => {
    mine.mockResolvedValue({
      bookings: [
        makeBooking({}, { name: 'Upcoming' }),
        makeBooking({ status: 'CANCELLED', cancelledAt: daysAgo(1) }, { name: 'Already cancelled' }),
        makeBooking({}, { name: 'Already started', startsAt: daysAgo(1) }),
      ],
    })

    renderPage()

    expect(within(await row('Upcoming')).getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument()
    expect(within(await row('Already cancelled')).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
    expect(within(await row('Already started')).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
  })

  it('asks for confirmation, then cancels and marks the booking cancelled', async () => {
    const booking = makeBooking({}, { name: 'Jazz Evening' })
    mine.mockResolvedValue({ bookings: [booking] })
    cancel.mockResolvedValue({ booking: { ...booking, status: 'CANCELLED', cancelledAt: new Date().toISOString() } })
    renderPage()
    const card = await row('Jazz Evening')

    await userEvent.click(within(card).getByRole('button', { name: 'Cancel booking' }))
    expect(cancel).not.toHaveBeenCalled()
    await userEvent.click(within(card).getByRole('button', { name: 'Yes, cancel' }))

    expect(cancel).toHaveBeenCalledWith(booking.id)
    expect(await within(card).findByText('Cancelled')).toBeInTheDocument()
    expect(await screen.findByRole('status')).toHaveTextContent('Booking cancelled. 2 tickets returned.')
  })

  it('keeps the booking when the user changes their mind', async () => {
    mine.mockResolvedValue({ bookings: [makeBooking({}, { name: 'Jazz Evening' })] })
    renderPage()
    const card = await row('Jazz Evening')

    await userEvent.click(within(card).getByRole('button', { name: 'Cancel booking' }))
    await userEvent.click(within(card).getByRole('button', { name: 'Keep it' }))

    expect(cancel).not.toHaveBeenCalled()
    expect(within(card).getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument()
  })

  it('shows the API error if cancelling fails', async () => {
    mine.mockResolvedValue({ bookings: [makeBooking({}, { name: 'Jazz Evening' })] })
    cancel.mockRejectedValue(new ApiError(409, 'Cannot cancel after the event has started'))
    renderPage()
    const card = await row('Jazz Evening')

    await userEvent.click(within(card).getByRole('button', { name: 'Cancel booking' }))
    await userEvent.click(within(card).getByRole('button', { name: 'Yes, cancel' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot cancel after the event has started')
  })

  it('shows a friendly empty state', async () => {
    mine.mockResolvedValue({ bookings: [] })

    renderPage()

    expect(await screen.findByText('You have no bookings yet.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/')
  })
})
