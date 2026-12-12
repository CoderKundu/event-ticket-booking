const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
const dateTime = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export const formatPrice = (amount: number) => currency.format(amount)

/** A price for display, with zero shown as "Free". */
export const priceOrFree = (amount: number) => (amount === 0 ? 'Free' : formatPrice(amount))

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))

const dayPart = new Intl.DateTimeFormat('en-IN', { day: 'numeric' })
const monthPart = new Intl.DateTimeFormat('en-IN', { month: 'short' })

/** "17" and "Dec" for a calendar-style date block, in the user's time zone. */
export const dayAndMonth = (iso: string) => ({ day: dayPart.format(new Date(iso)), month: monthPart.format(new Date(iso)) })

export function seatsLabel(seats: number): string {
  if (seats === 0) return 'Sold out'
  return seats === 1 ? '1 seat left' : `${seats} seats left`
}

/** An error's text for a banner, joining field messages when there is no overall message. */
export function errorText(fields: Record<string, string>, message: string | null): string {
  return message ?? Object.values(fields).join(' ')
}
