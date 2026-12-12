import { describe, expect, it } from 'vitest'
import { availability, categoryTheme } from './theme'

describe('categoryTheme', () => {
  it('gives known categories their own colour, ignoring case and spaces', () => {
    expect(categoryTheme('Music').name).toBe('violet')
    expect(categoryTheme('  music ').name).toBe('violet')
    expect(categoryTheme('Comedy').name).toBe('amber')
    expect(categoryTheme('Sports').name).toBe('emerald')
  })

  it('gives an unknown category a colour that is the same every time', () => {
    const first = categoryTheme('Pottery')
    expect(categoryTheme('pottery')).toEqual(first)
    expect(first.chip).toBeTruthy()
  })
})

describe('availability', () => {
  it.each([
    [0, 'sold-out', 0],
    [1, 'few', 1],
    [10, 'few', 1],
    [11, 'limited', 2],
    [50, 'limited', 2],
    [51, 'plenty', 3],
  ])('%i seats is %s (%i of 3 bars)', (seats, level, bars) => {
    expect(availability(seats)).toMatchObject({ level, bars })
  })
})
