import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { makeDeck, shuffle } from './shared/rng'
import { s } from './shared/strings'

const btn = (name: string | RegExp) => screen.getByRole('button', { name })
const click = (name: string | RegExp) => userEvent.click(btn(name))
const log = () => JSON.parse(localStorage.getItem('dg.sips') ?? '[]')
const open = (game: string) => {
  location.hash = `#/play/${game}`
  render(<App />)
}
const dice = (...values: number[]) => {
  const r = vi.spyOn(Math, 'random')
  for (const v of values) r.mockReturnValueOnce((v - 0.5) / 6)
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('dg.players', JSON.stringify(['Ann', 'Bob', 'Cat']))
  history.replaceState(null, '', '#/')
  let clock = 0
  vi.spyOn(Date, 'now').mockImplementation(() => (clock += 1000))
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('sips are counted while playing', () => {
  it('Mexxen: knight sips at once, a 31 to the name you tap, the loser at the end', async () => {
    open('mexxen')
    await click('Play: House rules')
    // Ann 1-1 (knight), then 31, then 65. Bob 5-5 (knight drinks). Cat 4-2.
    dice(1, 1, 3, 1, 6, 5)
    await click("I'm ready")
    await click('Throw')
    expect(log()).toEqual([])
    await click('Throw again')
    expect(btn('Throw again')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Ann' })).toBeNull()
    await click('Cat')
    expect(log()).toEqual([[{ name: 'Cat', sips: 1 }]])
    expect(screen.getByRole('status')).toHaveTextContent('Cat drinks 1 sip. Tonight: 1.')
    await click('Throw again')
    expect(screen.queryByText(/Cat drinks/)).toBeNull()
    await click('Stop, this is my score')
    dice(5, 5, 6, 4, 4, 2, 4, 2)
    await click("I'm ready")
    await click('Throw')
    expect(log().at(-1)).toEqual([{ name: 'Ann', sips: 1 }])
    await click('Last throw')
    expect(log()).toHaveLength(2)
    await click("I'm ready")
    await click('Throw')
    await click('Stop, this is my score')
    expect(log()).toEqual([[{ name: 'Cat', sips: 1 }], [{ name: 'Ann', sips: 1 }], [{ name: 'Cat', sips: 2 }]])
    expect(screen.getByRole('status')).toHaveTextContent('Cat drinks 2 sips. Tonight: 3.')
  })

  it('Fuck the Dealer: every card counts once, also after an earlier result', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const deck = shuffle(makeDeck(), () => 0.5)
    open('fuck-the-dealer')
    await click('Play: Standard')
    await click("I'm ready")
    await click(new RegExp(`^${s.cardName(deck[0])},`))
    expect(log()).toEqual([[{ name: 'Ann', sips: 4 }]])
    await click('Next card')
    await click("I'm ready")
    const [a, b] = [1, 2, 3].filter((v) => v !== deck[1])
    await click(new RegExp(`^${s.cardName(a)},`))
    expect(log()).toHaveLength(1)
    await click(new RegExp(`^${s.cardName(b)},`))
    expect(log().at(-1)).toEqual([{ name: 'Cat', sips: Math.abs(deck[1] - b) }])
  })

  it('Dertigen: Duiken is split by the thrower and must add up', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0) // six 1s: 40 sips
    open('dertigen')
    await click('Play: House rules')
    await click("I'm ready")
    await click('Throw 6 dice')
    for (const d of screen.getAllByRole('button', { name: 'Die showing 1' })) await userEvent.click(d)
    await click('Set aside 6')
    expect(screen.queryByRole('button', { name: 'Next turn' })).toBeNull()
    for (let i = 0; i < 7; i++) await click('Give Bob 5 more')
    expect(btn('5 left to give')).toBeDisabled()
    await click('Give Cat 5 more')
    await click('Take 1 from Cat')
    await click('Give Bob 1 more')
    await click('Done')
    expect(log()).toEqual([[{ name: 'Bob', sips: 36 }, { name: 'Cat', sips: 4 }]])
    await click('Next turn')
  })

  it('Dertigen: the hunt counts for the next player, once', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99)
    open('dertigen')
    await click('Play: House rules')
    await click("I'm ready")
    await click('Throw 6 dice')
    for (const d of screen.getAllByRole('button', { name: 'Die showing 6' })) await userEvent.click(d)
    await click('Set aside 6')
    expect(log()).toEqual([])
    await click('Continue: throw 6 dice')
    expect(log()).toEqual([[{ name: 'Bob', sips: 36 }]])
  })

  it('tally: opens over a running game, undo, new night, and Back returns to the same turn', async () => {
    localStorage.setItem('dg.sips', JSON.stringify([[{ name: 'Ann', sips: 3 }], [{ name: 'Bob', sips: 2 }]]))
    open('mexxen')
    await click('Play: Standard')
    dice(6, 5)
    await click("I'm ready")
    await click('Throw')
    await click('Sips')
    expect(screen.getByRole('dialog')).toHaveTextContent('Cat is the lucky one')
    await click('Undo last')
    expect(log()).toEqual([[{ name: 'Ann', sips: 3 }]])
    await click('New night')
    await click('Cancel')
    expect(log()).toHaveLength(1)
    await click('New night')
    await click('Set to 0')
    expect(log()).toEqual([])
    await click('Back')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByText('1 of 3 thrown')).toBeInTheDocument()
  })
})
