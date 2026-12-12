import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { eventsApi } from '../api/endpoints'
import { makeBooking, makeEvent } from '../test/fixtures'
import { EventsPage } from './EventsPage'

vi.mock('../api/endpoints', () => ({
  eventsApi: { search: vi.fn(), book: vi.fn() },
}))

const search = vi.mocked(eventsApi.search)
const book = vi.mocked(eventsApi.book)

function renderPage() {
  render(
    <MemoryRouter>
      <EventsPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  search.mockReset()
  book.mockReset()
})

describe('EventsPage', () => {
  it('shows each upcoming event with venue, price and seats left', async () => {
    search.mockResolvedValue({ events: [makeEvent({ name: 'Jazz Evening', venue: 'Blue Frog, Pune', price: 499.5, seatsAvailable: 12 })] })

    renderPage()

    const card = await screen.findByRole('article', { name: 'Jazz Evening' })
    expect(within(card).getByText('Blue Frog, Pune')).toBeInTheDocument()
    expect(within(card).getByText('₹499.50')).toBeInTheDocument()
    expect(within(card).getByText('12 seats left')).toBeInTheDocument()
  })

  it('lowers the seat count on the card after a booking, without reloading', async () => {
    const event = makeEvent({ name: 'Jazz Evening', seatsAvailable: 12 })
    search.mockResolvedValue({ events: [event] })
    book.mockResolvedValue({ booking: makeBooking({ tickets: 3 }) })
    renderPage()
    const card = await screen.findByRole('article', { name: 'Jazz Evening' })

    const tickets = within(card).getByLabelText('Tickets')
    await userEvent.clear(tickets)
    await userEvent.type(tickets, '3')
    await userEvent.click(within(card).getByRole('button', { name: 'Book' }))

    expect(await within(card).findByText('9 seats left')).toBeInTheDocument()
    expect(search).toHaveBeenCalledTimes(1)
  })

  it('searches with only the filters that were filled in', async () => {
    search.mockResolvedValue({ events: [] })
    renderPage()
    await screen.findByText('No events match your filters.')

    await userEvent.type(screen.getByLabelText('Name'), 'jazz')
    await userEvent.type(screen.getByLabelText('Max price'), '1000')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(search).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'jazz', maxPrice: '1000', venue: '' }))
  })

  it('clears the filters and searches again', async () => {
    search.mockResolvedValue({ events: [] })
    renderPage()
    await userEvent.type(screen.getByLabelText('Venue'), 'pune')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))

    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))

    expect(screen.getByLabelText('Venue')).toHaveValue('')
    expect(search).toHaveBeenLastCalledWith(expect.objectContaining({ venue: '' }))
  })

  it('shows the API error, for example an invalid price range', async () => {
    search.mockRejectedValueOnce(new Error('boom'))

    renderPage()

    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})
