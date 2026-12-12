import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { toLocalInput } from '../lib/datetime'
import { makeEvent } from '../test/fixtures'
import { EventForm } from './EventForm'

async function fill(label: string, value: string) {
  const input = screen.getByLabelText(label)
  await userEvent.clear(input)
  await userEvent.type(input, value)
}

describe('EventForm (create)', () => {
  it('submits typed values: numbers as numbers and the date as ISO', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<EventForm onSubmit={onSubmit} onCancel={vi.fn()} />)

    await fill('Code', 'ROCK-2027')
    await fill('Name', 'Rock Night')
    await fill('Venue', 'Town Hall, Pune')
    await fill('Category', 'Music')
    await fill('Starts at', '2027-03-01T19:30')
    await fill('Price (₹)', '499.50')
    await fill('Seats', '120')
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'ROCK-2027',
      name: 'Rock Night',
      description: '',
      venue: 'Town Hall, Pune',
      category: 'Music',
      startsAt: new Date('2027-03-01T19:30').toISOString(),
      price: 499.5,
      seatsAvailable: 120,
    })
  })

  it('shows API validation messages next to their fields', async () => {
    const error = new ApiError(400, 'Validation failed', [
      { field: 'price', message: 'Price cannot be negative' },
      { field: 'startsAt', message: 'Event must start in the future' },
    ])
    render(<EventForm onSubmit={vi.fn().mockRejectedValue(error)} onCancel={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    expect(await screen.findByText('Price cannot be negative')).toBeInTheDocument()
    expect(screen.getByText('Event must start in the future')).toBeInTheDocument()
    expect(screen.getByLabelText('Price (₹)')).toHaveAttribute('aria-invalid', 'true')
  })

  it('shows a conflict such as a duplicate code as a banner', async () => {
    render(
      <EventForm onSubmit={vi.fn().mockRejectedValue(new ApiError(409, 'An event with code ROCK already exists'))} onCancel={vi.fn()} />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('An event with code ROCK already exists')
  })
})

describe('EventForm (edit)', () => {
  it('starts with the event values and has no seats field (seats change via Add seats)', () => {
    const event = makeEvent({ name: 'Jazz Evening', price: 800 })
    render(<EventForm event={event} onSubmit={vi.fn()} onCancel={vi.fn()} />)

    expect(screen.getByLabelText('Name')).toHaveValue('Jazz Evening')
    expect(screen.getByLabelText('Price (₹)')).toHaveValue(800)
    expect(screen.getByLabelText('Starts at')).toHaveValue(toLocalInput(event.startsAt))
    expect(screen.queryByLabelText('Seats')).not.toBeInTheDocument()
  })

  it('sends only the fields that changed', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<EventForm event={makeEvent({ name: 'Jazz Evening', price: 800 })} onSubmit={onSubmit} onCancel={vi.fn()} />)

    await fill('Name', 'Jazz Night')
    await fill('Price (₹)', '850')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Jazz Night', price: 850 })
  })
})
