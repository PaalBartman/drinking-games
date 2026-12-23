import { useReducer, useState } from 'react'
import { DrinkCallout } from '../../shared/DrinkCallout'
import { Icon } from '../../shared/Icon'
import { PassPhone } from '../../shared/PassPhone'
import { PlayingCard } from '../../shared/PlayingCard'
import { makeDeck, shuffle } from '../../shared/rng'
import { useSips } from '../../shared/sips'
import { s } from '../../shared/strings'
import type { GameProps } from '../types'
import { HOUSE, init, reduce, valuesFor } from './rules'
import type { Rules, State } from './rules'
import { t } from './strings'


export function FtdGame({ players, onExit, rules = HOUSE }: GameProps) {
  const [state, dispatch] = useReducer(reduce, players, (p) => init(p, shuffle(makeDeck(), Math.random), rules as Rules))
  const [ready, setReady] = useState(-1)
  const sips = useSips()
  const guess = (value: number) => {
    const next = reduce(state, { type: 'guess', value })
    dispatch({ type: 'guess', value })
    const o = next.outcome
    if (next.phase === 'result' && o) sips?.record([{ name: players[o.drinker], sips: o.sips }])
  }
  const dealer = players[state.dealer]

  if (state.phase === 'over')
    return (
      <section className="screen">
        <h1 className="screen-title">{t.gameOver}</h1>
        <p className="lead">{t.gameOverLead}</p>
        <CardTable state={state} />
        <div className="bottom">
          <button className="btn btn-primary" onClick={onExit}>
            {t.home}
          </button>
        </div>
      </section>
    )

  if (state.phase === 'result' && state.outcome) {
    const o = state.outcome
    return (
      <section className="screen">
        <h1 className="result-title">{o.kind === 'miss' ? t.kind.miss(s.card(o.guess), s.card(o.card), o.sips) : t.kind[o.kind]}</h1>
        <div className="stage">
          <PlayingCard value={o.card} />
        </div>
        <DrinkCallout names={[players[o.drinker]]} sips={o.sips} />
        <CardTable state={state} last={o.card} />
        {o.newDealer !== null && <p className="note note-strong">{t.newDealer(players[o.newDealer])}</p>}
        <div className="bottom">
          <button className="btn btn-primary" onClick={() => dispatch({ type: 'next' })}>
            {state.deck.length ? t.next : t.gameOver}
          </button>
        </div>
      </section>
    )
  }

  const guesser = players[state.guesser]
  if (ready !== state.deck.length)
    return <PassPhone name={guesser} note={t.isDealer(dealer)} onReady={() => setReady(state.deck.length)} />

  return (
    <section className="screen">
      <h1 className="screen-title">{guesser}</h1>
      <ul className="stats">
        <li>
          {t.dealer}: {dealer}
        </li>
        <li>{t.cardsLeft(state.deck.length)}</li>
        <li>{t.wrongStreak(state.wrongStreak, state.rules.missesToPass)}</li>
      </ul>
      {state.phase === 'guess2' && state.hint && state.firstGuess !== null ? (
        <div className="hint panel" role="status">
          <Icon name={state.hint === 'higher' ? 'up' : 'down'} size={56} />
          <span className="hint-word">{state.hint === 'higher' ? t.higher : t.lower}</span>
          <span className="hint-than">{t.than(s.card(state.firstGuess))}</span>
        </div>
      ) : (
        <p className="lead">{t.guessFirst}</p>
      )}
      <CardTable state={state} />
      <Played state={state} onGuess={guess} />
      {state.phase === 'guess1' && <p className="note">{t.rules}</p>}
    </section>
  )
}

function Played({ state, onGuess }: { state: State; onGuess?: (value: number) => void }) {
  return (
    <div className="value-grid">
      {valuesFor(state.rules).map((v) => {
        const n = state.played[v]
        const full = n >= 4
        return (
          <button
            key={v}
            type="button"
            className={`value${full ? ' is-full' : ''}`}
            disabled={!onGuess || full || (state.phase === 'guess2' && v === state.firstGuess)}
            aria-label={t.valueLabel(s.cardName(v), n)}
            onClick={() => onGuess?.(v)}
          >
            <span className="value-rank">{s.card(v)}</span>
          </button>
        )
      })}
    </div>
  )
}

/** The played cards, laid out on the table: one pile per rank, up to four cards each. */
function CardTable({ state, last }: { state: State; last?: number }) {
  return (
    <div className="card-table" role="img" aria-label={t.tableLabel(52 - state.deck.length)}>
      {valuesFor(state.rules).map((v) => {
        const n = state.played[v]
        return (
          <div key={v} className={`pile${n === 0 ? ' is-empty' : ''}`}>
            {n === 0 ? (
              <span className="pile-slot">{s.card(v)}</span>
            ) : (
              Array.from({ length: n }, (_, i) => (
                <span
                  key={i}
                  className={`mini-card${v === last && i === n - 1 ? ' is-last' : ''}`}
                  style={{ top: `calc(${i} * var(--fan))` }}
                >
                  {s.card(v)}
                </span>
              ))
            )}
          </div>
        )
      })}
    </div>
  )
}
