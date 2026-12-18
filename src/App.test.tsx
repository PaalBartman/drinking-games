import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'

beforeEach(() => {
  localStorage.clear()
  location.hash = ''
})
afterEach(cleanup)

describe('App', () => {
  it('shows the three tiles in order', () => {
    render(<App />)
    const tiles = screen.getAllByRole('button').filter((b) => b.classList.contains('tile'))
    expect(tiles.map((t) => t.querySelector('.tile-title')!.textContent)).toEqual(['Mexxen', 'Fuck the Dealer', 'Dertigen'])
  })

  it('tile → setup → 2 players → Start → Mexxen, Quit → home', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /^Mexxen/ }))
    expect(location.hash).toBe('#/setup/mexxen')
    const input = screen.getByLabelText('Player name')
    await user.type(input, 'Ann{Enter}Bob{Enter}')
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(location.hash).toBe('#/play/mexxen')
    expect(screen.getByText('Pass the phone to')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Ann' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Quit' }))
    expect(screen.getByRole('button', { name: 'Players (2)' })).toBeInTheDocument()
  })

  it('follows the hash: #/play/dertigen opens directly, #/ goes home', async () => {
    localStorage.setItem('dg.players', JSON.stringify(['Ann', 'Bob']))
    location.hash = '#/play/dertigen'
    render(<App />)
    expect(screen.getByText('Dertigen', { selector: '.game-name' })).toBeInTheDocument()
    await act(async () => {
      location.hash = '#/'
      dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(screen.getByRole('button', { name: 'Players (2)' })).toBeInTheDocument()
  })

  it('unknown hash goes home', () => {
    location.hash = '#/play/nope'
    render(<App />)
    expect(screen.getByRole('button', { name: 'Players (0)' })).toBeInTheDocument()
  })

  it('leaving setup with Back keeps edits made there (no stale player list)', async () => {
    const user = userEvent.setup()
    localStorage.setItem('dg.players', JSON.stringify(['Ann', 'Bob', 'Cat']))
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Players (3)' }))
    await user.click(screen.getByRole('button', { name: 'Remove Cat' }))
    await act(async () => {
      location.hash = '#/'
      dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(screen.getByRole('button', { name: 'Players (2)' })).toBeInTheDocument()
  })
})
