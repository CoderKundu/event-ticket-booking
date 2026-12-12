import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { eventsApi } from '../api/endpoints'
import { ToastProvider } from '../components/Toast'
import { makeEvent } from '../test/fixtures'
import { AdminEventsPage } from './AdminEventsPage'

vi.mock('../api/endpoints', () => ({
  eventsApi: { search: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), addSeats: vi.fn() },
}))
const api = vi.mocked(eventsApi)

function renderPage() {
  render(
    <ToastProvider>
      <AdminEventsPage />
    </ToastProvider>,
  )
}

const row = (name: string) => screen.findByRole('article', { name })

async function fill(container: HTMLElement, label: string, value: string) {
  const input = within(container).getByLabelText(label)
  await userEvent.clear(input)
  await userEvent.type(input, value)
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe('AdminEventsPage', () => {
  it('lists events with their seats and admin actions', async () => {
    api.search.mockResolvedValue({ events: [makeEvent({ name: 'Jazz Evening', seatsAvailable: 12 })] })

    renderPage()

    const card = await row('Jazz Evening')
    expect(within(card).getByText('12 seats left')).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Edit' })).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Delete' })).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Add seats' })).toBeInTheDocument()
  })

  it('creates an event from the dialog and shows it in the list', async () => {
    api.search.mockResolvedValue({ events: [] })
    const created = makeEvent({ name: 'Rock Night' })
    api.create.mockResolvedValue({ event: created })
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'New event' }))
    const dialog = screen.getByRole('dialog', { name: 'New event' })
    await fill(dialog, 'Name', 'Rock Night')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create event' }))

    expect(api.create).toHaveBeenCalledWith(expect.objectContaining({ name: 'Rock Night' }))
    expect(await row('Rock Night')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Event created')
  })

  it('edits an event and updates its row', async () => {
    const event = makeEvent({ name: 'Jazz Evening' })
    api.search.mockResolvedValue({ events: [event] })
    api.update.mockResolvedValue({ event: { ...event, name: 'Jazz Night' } })
    renderPage()

    await userEvent.click(within(await row('Jazz Evening')).getByRole('button', { name: 'Edit' }))
    const dialog = screen.getByRole('dialog', { name: 'Edit Jazz Evening' })
    await fill(dialog, 'Name', 'Jazz Night')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }))

    expect(api.update).toHaveBeenCalledWith(event.id, { name: 'Jazz Night' })
    expect(await row('Jazz Night')).toBeInTheDocument()
  })

  it('deletes an event after confirmation', async () => {
    const event = makeEvent({ name: 'Jazz Evening' })
    api.search.mockResolvedValue({ events: [event] })
    api.remove.mockResolvedValue(undefined)
    renderPage()
    const card = await row('Jazz Evening')

    await userEvent.click(within(card).getByRole('button', { name: 'Delete' }))
    expect(api.remove).not.toHaveBeenCalled()
    await userEvent.click(within(card).getByRole('button', { name: 'Yes, delete' }))

    expect(api.remove).toHaveBeenCalledWith(event.id)
    expect(screen.queryByRole('article', { name: 'Jazz Evening' })).not.toBeInTheDocument()
  })

  it('keeps the event and explains why when the API refuses to delete it', async () => {
    api.search.mockResolvedValue({ events: [makeEvent({ name: 'Jazz Evening' })] })
    api.remove.mockRejectedValue(new ApiError(409, 'Cannot delete an event that has confirmed bookings'))
    renderPage()
    const card = await row('Jazz Evening')

    await userEvent.click(within(card).getByRole('button', { name: 'Delete' }))
    await userEvent.click(within(card).getByRole('button', { name: 'Yes, delete' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot delete an event that has confirmed bookings')
    expect(screen.getByRole('article', { name: 'Jazz Evening' })).toBeInTheDocument()
  })

  it('adds seats and shows the new total', async () => {
    const event = makeEvent({ name: 'Jazz Evening', seatsAvailable: 5 })
    api.search.mockResolvedValue({ events: [event] })
    api.addSeats.mockResolvedValue({ event: { ...event, seatsAvailable: 15 } })
    renderPage()
    const card = await row('Jazz Evening')

    await fill(card, 'Seats to add', '10')
    await userEvent.click(within(card).getByRole('button', { name: 'Add seats' }))

    expect(api.addSeats).toHaveBeenCalledWith(event.id, 10)
    expect(await within(card).findByText('15 seats left')).toBeInTheDocument()
  })

  it('does not allow adding zero, negative or decimal seats', async () => {
    api.search.mockResolvedValue({ events: [makeEvent({ name: 'Jazz Evening' })] })
    renderPage()
    const card = await row('Jazz Evening')

    for (const value of ['0', '-3', '2.5']) {
      await fill(card, 'Seats to add', value)
      expect(within(card).getByRole('button', { name: 'Add seats' })).toBeDisabled()
    }
  })
})
