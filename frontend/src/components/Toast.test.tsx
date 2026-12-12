import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider, useToast } from './Toast'

function Trigger() {
  const toast = useToast()
  return (
    <>
      <button onClick={() => toast.success('Event saved')}>ok</button>
      <button onClick={() => toast.error('Could not delete')}>fail</button>
    </>
  )
}

afterEach(() => {
  vi.useRealTimers()
})

describe('toasts', () => {
  it('announces success politely and errors assertively', async () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'ok' }))
    await userEvent.click(screen.getByRole('button', { name: 'fail' }))

    expect(screen.getByRole('status')).toHaveTextContent('Event saved')
    expect(screen.getByRole('alert')).toHaveTextContent('Could not delete')
  })

  it('can be dismissed', async () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'ok' }))

    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))

    expect(screen.queryByText('Event saved')).not.toBeInTheDocument()
  })

  it('disappears on its own after a few seconds', () => {
    vi.useFakeTimers()
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )

    act(() => screen.getByRole('button', { name: 'ok' }).click())
    expect(screen.getByText('Event saved')).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(5000))
    expect(screen.queryByText('Event saved')).not.toBeInTheDocument()
  })
})
