import { useState } from 'react'
import { luckiest, totals } from './sips'
import type { Entry } from './sips'
import { s } from './strings'

type Props = { players: string[]; log: Entry[]; onUndo: () => void; onNewNight: () => void; onClose: () => void }

/** Lies over the game, so the game carries on where it was. */
export function Tally({ players, log, onUndo, onNewNight, onClose }: Props) {
  const [asking, setAsking] = useState(false)
  const all = totals(players, log)
  const lucky = luckiest(all)
  const last = log[log.length - 1]
  return (
    <div className="app tally" role="dialog" aria-modal="true" aria-label={s.sipsTonight}>
      <section className="screen">
        <h1 className="screen-title">{s.sipsTonight}</h1>
        {all.length === 0 && <p className="lead">{s.noSips}</p>}
        <ul className="results">
          {all.map((d) => (
            <li key={d.name}>
              <span className="result-name">{d.name}</span>
              <span className="leader" aria-hidden="true" />
              <span className="result-score">{d.sips}</span>
            </li>
          ))}
        </ul>
        {lucky.length > 0 && (
          <div className="callout panel">
            <p className="lucky">{s.lucky(lucky.map((d) => d.name))}</p>
            <p className="callout-text">{s.soFar(lucky[0].sips)}</p>
          </div>
        )}
        {last && <p className="note">{s.last(last)}</p>}
        <div className="bottom">
          {asking ? (
            <>
              <p className="note-strong">{s.newNightAsk}</p>
              <div className="btn-row">
                <button className="btn" onClick={() => setAsking(false)}>
                  {s.cancel}
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    onNewNight()
                    setAsking(false)
                  }}
                >
                  {s.newNightYes}
                </button>
              </div>
            </>
          ) : (
            <div className="btn-row">
              <button className="btn" disabled={!last} onClick={onUndo}>
                {s.undoLast}
              </button>
              <button className="btn" disabled={!last} onClick={() => setAsking(true)}>
                {s.newNight}
              </button>
            </div>
          )}
          <button className="btn btn-primary" autoFocus onClick={onClose}>
            {s.back}
          </button>
        </div>
      </section>
    </div>
  )
}
