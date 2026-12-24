import { useState } from 'react'
import { useSips } from './sips'
import { s } from './strings'

/**
 * The bar above every game, on every screen of it (the pass-the-phone screen too).
 * Home asks "Leave?" only while the game hasn't started yet; once it has, Home leaves at once.
 * (Bart's rule, 2026-12-18. CONFIRM_WHEN flips it, should he want the opposite.)
 */
export const CONFIRM_WHEN: 'notStarted' | 'started' = 'notStarted'

type Props = { title: string; started: boolean; onHome: () => void }

export function GameBar({ title, started, onHome }: Props) {
  const [asking, setAsking] = useState(false)
  const sips = useSips()
  const confirm = CONFIRM_WHEN === 'started' ? started : !started
  return (
    <header className="game-bar">
      {!asking && <span className="game-name">{title}</span>}
      {asking ? (
        <div className="leave" role="group" aria-label={s.leaveAsk}>
          <span className="leave-ask">{s.leaveAsk}</span>
          <button className="quit" onClick={() => setAsking(false)}>
            {s.leaveNo}
          </button>
          <button className="quit quit-yes" onClick={onHome}>
            {s.leaveYes}
          </button>
        </div>
      ) : (
        <div className="bar-buttons">
          {sips && (
            <button className="quit" onClick={sips.openTally}>
              {s.sipsButton}
            </button>
          )}
          <button className="quit" onClick={() => (confirm ? setAsking(true) : onHome())}>
            {s.home}
          </button>
        </div>
      )}
    </header>
  )
}
