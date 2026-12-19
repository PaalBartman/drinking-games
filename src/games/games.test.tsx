import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { makeDeck, shuffle } from '../shared/rng'
import { s } from '../shared/strings'
import { DertigenGame } from './dertigen/DertigenGame'
import { FtdGame } from './fuck-the-dealer/FtdGame'
import { MexxenGame } from './mexxen/MexxenGame'

const players = ['Ann', 'Bob', 'Cat']
const btn = (name: string | RegExp) => screen.getByRole('button', { name })

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('game smoke tests', () => {
  it('Mexxen: one round, lowest drinks', async () => {
    const user = userEvent.setup()
    let clock = 0
    vi.spyOn(Date, 'now').mockImplementation(() => (clock += 1000)) // throws are seconds apart, not double taps
    const r = vi.spyOn(Math, 'random')
    // Ann 3,2 = 32; Bob 6,5; Cat 6,5
    for (const v of [0.4, 0.2, 0.9, 0.7, 0.9, 0.7]) r.mockReturnValueOnce(v)
    render(<MexxenGame players={players} onExit={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Ann' })).toBeInTheDocument()
    await user.click(btn("I'm ready"))
    await user.click(btn('Throw'))
    expect(screen.getByText('32')).toBeInTheDocument()
    await user.click(btn('Stop, this is my score'))
    expect(screen.getByText('Ann threw')).toBeInTheDocument()
    expect(screen.getByText('32')).toBeInTheDocument()
    await user.click(btn("I'm ready"))
    await user.click(btn('Throw'))
    expect(screen.getByText('Bob threw')).toBeInTheDocument()
    expect(screen.getByText('65')).toBeInTheDocument()
    await user.click(btn("I'm ready"))
    await user.click(btn('Throw'))
    expect(screen.getByRole('status')).toHaveTextContent('Ann drinks 2 sips')
    await user.click(btn('Next round'))
    expect(screen.getByRole('heading', { name: 'Ann' })).toBeInTheDocument()
  })

  it('Mexxen: a double tap on Throw counts as one throw', async () => {
    const user = userEvent.setup()
    vi.spyOn(Math, 'random').mockReturnValue(0.99) // 6-6: a random MEXX! or 31 would end or repeat the throw
    render(<MexxenGame players={players} onExit={() => {}} />)
    await user.click(btn("I'm ready"))
    await user.dblClick(btn('Throw'))
    expect(screen.getByText('1 of 3 thrown')).toBeInTheDocument()
  })

  it('Fuck the Dealer: right first time, dealer drinks 4', async () => {
    const user = userEvent.setup()
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const card = shuffle(makeDeck(), () => 0.5)[0]
    render(<FtdGame players={players} onExit={() => {}} />)
    expect(screen.getByText('Ann is the dealer')).toBeInTheDocument()
    await user.click(btn("I'm ready"))
    await user.click(btn(new RegExp(`^${s.cardName(card)},`)))
    expect(screen.getByRole('status')).toHaveTextContent('Ann drinks 4 sips')
    await user.click(btn('Next card'))
    expect(screen.getByRole('heading', { name: 'Cat' })).toBeInTheDocument()
  })

  it('Dertigen Duiken: six 1s hands out 40 sips', async () => {
    const user = userEvent.setup()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    render(<DertigenGame players={players} onExit={() => {}} />)
    await user.click(btn("I'm ready"))
    await user.click(btn('Throw 6 dice'))
    for (const d of screen.getAllByRole('button', { name: 'Die showing 1' })) await user.click(d)
    await user.click(btn('Set aside 6'))
    expect(screen.getByRole('status')).toHaveTextContent('Ann hands out 40 sips')
  })

  it('Dertigen: set aside throws the rest at once; the last die is kept for you', async () => {
    const user = userEvent.setup()
    vi.spyOn(Math, 'random').mockReturnValue(0.7) // every die shows 5
    render(<DertigenGame players={players} onExit={() => {}} />)
    await user.click(btn("I'm ready"))
    await user.click(btn('Throw 6 dice'))
    await user.click(screen.getAllByRole('button', { name: 'Die showing 5' })[0])
    await user.click(btn('Set aside 1, throw 5'))
    expect(screen.getAllByRole('button', { name: 'Die showing 5' })).toHaveLength(5)
    for (const d of screen.getAllByRole('button', { name: 'Die showing 5' }).slice(0, 4)) await user.click(d)
    await user.click(btn('Set aside 4, throw last die'))
    expect(screen.getByText('Last die!')).toBeInTheDocument()
    expect(screen.getByText('Exactly 30')).toBeInTheDocument()
  })

  it('Dertigen: Stop right after going over 30, nobody drinks', async () => {
    const user = userEvent.setup()
    vi.spyOn(Math, 'random').mockReturnValue(0.99)
    render(<DertigenGame players={players} onExit={() => {}} />)
    await user.click(btn("I'm ready"))
    await user.click(btn('Throw 6 dice'))
    for (const die of screen.getAllByRole('button', { name: 'Die showing 6' })) await user.click(die)
    await user.click(btn('Set aside 6'))
    await user.click(btn('Stop here'))
    expect(screen.getByRole('status')).toHaveTextContent('Nobody drinks')
  })

  it('Dertigen: 36 then six 6s, next player drinks 6 x 6', async () => {
    const user = userEvent.setup()
    vi.spyOn(Math, 'random').mockReturnValue(0.99)
    render(<DertigenGame players={players} onExit={() => {}} />)
    await user.click(btn("I'm ready"))
    await user.click(btn('Throw 6 dice'))
    expect(btn('Pick at least one die')).toBeDisabled()
    for (const die of screen.getAllByRole('button', { name: 'Die showing 6' })) await user.click(die)
    await user.click(btn('Set aside 6'))
    expect(screen.getByText('6', { selector: '.target-num' })).toBeInTheDocument()
    await user.click(btn('Continue: throw 6 dice'))
    expect(screen.getByRole('status')).toHaveTextContent('Bob drinks 36 sips')
    await user.click(btn('Next turn'))
    expect(screen.getByRole('heading', { name: 'Bob' })).toBeInTheDocument()
  })
})
