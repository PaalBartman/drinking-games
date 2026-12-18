import { useState } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Die } from './Die'
import { DrinkCallout } from './DrinkCallout'
import { PlayerSetup } from './PlayerSetup'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('PlayerSetup', () => {
  it('enables Start after 2 players and restores them on remount', async () => {
    const user = userEvent.setup()
    const onDone = vi.fn()
    const { unmount } = render(<PlayerSetup onDone={onDone} />)
    const input = screen.getByLabelText('Player name')
    await user.type(input, 'Ann{Enter}')
    expect(screen.getByRole('button', { name: /add 1 more/i })).toBeDisabled()
    await user.type(input, 'Bob{Enter}')
    await user.click(screen.getByRole('button', { name: 'Move Bob up' }))
    await user.click(screen.getByRole('button', { name: 'Start' }))
    expect(onDone).toHaveBeenCalledWith(['Bob', 'Ann'])
    unmount()
    render(<PlayerSetup onDone={onDone} />)
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      expect.stringContaining('Bob'),
      expect.stringContaining('Ann'),
    ])
    expect(screen.getByRole('button', { name: 'Start' })).toBeEnabled()
  })
})

describe('DrinkCallout', () => {
  it('states zero sips explicitly', () => {
    render(<DrinkCallout names={['Bob']} sips={0} />)
    expect(screen.getByRole('status')).toHaveTextContent('Bob drinks 0 sips')
  })

  it('handles several drinkers and singular', () => {
    render(<DrinkCallout names={['Ann', 'Bob']} sips={1} />)
    expect(screen.getByRole('status')).toHaveTextContent('Ann and Bob drink 1 sip')
  })
})

describe('Die', () => {
  it('toggles aria-pressed', async () => {
    const user = userEvent.setup()
    function Harness() {
      const [on, setOn] = useState(false)
      return <Die value={6} selected={on} onToggle={() => setOn(!on)} />
    }
    render(<Harness />)
    const die = screen.getByRole('button', { name: 'Die showing 6' })
    expect(die).toHaveAttribute('aria-pressed', 'false')
    await user.click(die)
    expect(die).toHaveAttribute('aria-pressed', 'true')
  })
})
