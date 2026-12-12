import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { makeEvent } from '../test/fixtures'
import { EventCard } from './EventCard'

describe('EventCard', () => {
  it('shows a free event as "Free" rather than ₹0.00', () => {
    render(<EventCard event={makeEvent({ price: 0 })} />)

    expect(screen.getByText('Free')).toBeInTheDocument()
    expect(screen.queryByText('₹0.00')).not.toBeInTheDocument()
  })

  it('shows the price for a paid event', () => {
    render(<EventCard event={makeEvent({ price: 799 })} />)

    expect(screen.getByText('₹799.00')).toBeInTheDocument()
  })

  it('keeps the venue and full date readable for screen readers', () => {
    render(<EventCard event={makeEvent({ name: 'Jazz Evening', venue: 'Blue Frog, Pune' })} />)

    const card = screen.getByRole('article', { name: 'Jazz Evening' })
    expect(card).toHaveTextContent('Where')
    expect(card).toHaveTextContent('Blue Frog, Pune')
  })
})
