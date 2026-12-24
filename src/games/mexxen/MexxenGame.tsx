import { useReducer, useRef, useState } from 'react'
import { Die } from '../../shared/Die'
import { DrinkCallout } from '../../shared/DrinkCallout'
import { PassPhone } from '../../shared/PassPhone'
import { useSips } from '../../shared/sips'
import type { Drink } from '../../shared/sips'
import { SplitSips } from '../../shared/SplitSips'
import { s as shared } from '../../shared/strings'
import { rollDice } from '../../shared/rng'
import type { GameProps } from '../types'
import { HOUSE, MEX, SIP, canHold, init, label, reduce, score } from './rules'
import type { Action, Event, Rules } from './rules'
import { t } from './strings'

/** What the last throw set off: 31, doubles and the knight. */
function Events({ events, players, compact = false }: { events: Event[]; players: string[]; compact?: boolean }) {
  return events.map((e, i) => {
    if (compact) return <p key={i} className="note-strong">{eventText(e, players)}</p>
    switch (e.kind) {
      case 'give':
        return <p key={i} className="note-strong">{t.give(players[e.seat])}</p>
      case 'newKnight':
        return <p key={i} className="note-strong">{t.newKnight(players[e.seat])}</p>
      case 'knightDrinks':
        return (
          <div key={i}>
            <p className="note-strong">{t.doubleKnight}</p>
            <DrinkCallout names={[players[e.knight]]} sips={SIP} />
          </div>
        )
      case 'allButKnight':
        return (
          <div key={i}>
            <p className="note-strong">{t.allButKnight(players[e.knight])}</p>
            <DrinkCallout names={players.filter((_, s) => s !== e.knight)} sips={SIP} />
          </div>
        )
    }
  })
}

/** Who drinks right away because of a throw. A 31 is not here: its thrower picks who drinks. */
function drinksOf(events: Event[], players: string[]): Drink[] {
  return events.flatMap((e) => {
    if (e.kind === 'knightDrinks') return [{ name: players[e.knight], sips: SIP }]
    if (e.kind === 'allButKnight') return players.filter((_, seat) => seat !== e.knight).map((name) => ({ name, sips: SIP }))
    return []
  })
}

/** One line per event, for the pass screen. */
function eventText(e: Event, players: string[]): string {
  switch (e.kind) {
    case 'give':
      return t.give(players[e.seat])
    case 'newKnight':
      return t.newKnight(players[e.seat])
    case 'knightDrinks':
      return `${t.doubleKnight}: ${shared.drinks([players[e.knight]], SIP)}`
    case 'allButKnight':
      return `${t.allButKnight(players[e.knight])}: ${shared.drinks(players.filter((_, s) => s !== e.knight), SIP)}`
  }
}

export function MexxenGame({ players, rules = HOUSE }: GameProps) {
  const [state, dispatch] = useReducer(reduce, players, (p) => init(p, 0, null, rules as Rules))
  const [round, setRound] = useState(0)
  const [ready, setReady] = useState('')
  const lastRoll = useRef(0)
  // The die left on the table keeps its place: it must not tumble again as if it were thrown.
  const [stayed, setStayed] = useState<number | null>(null)
  const sips = useSips()
  // A 31: waiting for a name, then who got the sip.
  const [give, setGive] = useState<'pick' | { to: string } | null>(null)
  /** Plays a throw or a stop, and counts the sips it leads to. */
  const play = (action: Action) => {
    const next = reduce(state, action)
    dispatch(action)
    const events = action.type === 'roll' ? next.events : []
    setGive(events.some((e) => e.kind === 'give') ? 'pick' : null)
    const o = next.outcome
    sips?.record([...drinksOf(events, players), ...(o ? o.losers.map((i) => ({ name: players[i], sips: o.sips })) : [])])
  }
  const roll = () => {
    // A double tap must not count as two throws.
    const now = Date.now()
    if (now - lastRoll.current < 600) return
    lastRoll.current = now
    setStayed(state.held)
    play({ type: 'roll', dice: rollDice(2, Math.random) as [number, number] })
  }
  const key = `${round}:${state.results.length}`
  const last = state.results[state.results.length - 1]

  if (state.phase === 'roundOver' && state.outcome) {
    const { losers, sips } = state.outcome
    const mexes = state.results.filter((r) => r.score === MEX).length
    return (
      <section className="screen">
        <h1 className="screen-title">{t.roundOver}</h1>
        <ol className="results">
          {state.results.map((r) => (
            <li key={r.seat} className={losers.includes(r.seat) ? 'is-loser' : undefined}>
              <span className="result-name">{players[r.seat]}</span>
              {losers.includes(r.seat) && <span className="tag">{t.lowest}</span>}
              <span className="leader" aria-hidden="true" />
              <span className="result-score">{label(r.score)}</span>
            </li>
          ))}
        </ol>
        <Events events={state.events} players={players} />
        <DrinkCallout names={losers.map((i) => players[i])} sips={sips} />
        {mexes > 0 && state.rules.mexDoubles && <p className="note">{t.mexDoubles(mexes)}</p>}
        <div className="bottom">
          <button
            className="btn btn-primary"
            onClick={() => {
              dispatch({ type: 'nextRound' })
              setRound(round + 1)
            }}
          >
            {t.nextRound}
          </button>
        </div>
      </section>
    )
  }

  const name = players[state.order[state.turn]]
  if (ready !== key)
    return (
      <PassPhone name={name} onReady={() => setReady(key)}>
        {last && (
          <>
            <p className="pass-label">{t.playerThrew(players[last.seat])}</p>
            <div className="dice-row dice-big">
              {last.dice.map((d, i) => (
                <Die key={i} value={d} />
              ))}
            </div>
            <p className="pass-score">{label(last.score)}</p>
            <Events events={state.events} players={players} compact />
          </>
        )}
      </PassPhone>
    )

  const n = state.throwsThisTurn
  return (
    <section className="screen">
      <h1 className="screen-title">{name}</h1>
      <p className="status">{n === 0 ? t.upTo(state.maxThrows) : t.thrownOf(n, state.maxThrows)}</p>
      <p className="note">
        {state.turn === 0 ? t.firstSets : t.maxSet(players[state.order[0]], state.maxThrows)}
        {state.knight !== null && <> · {t.knightIs(players[state.knight])}</>}
      </p>
      <div className="stage">
        <div className="dice-row dice-big">
          {state.dice ? (
            state.dice.map((d, i) => (
              <Die
                key={state.held === i || stayed === i ? `stay-${i}` : `${n}-${i}`}
                value={d}
                selected={state.held === i}
                onToggle={canHold(state, i as 0 | 1) ? () => dispatch({ type: 'hold', index: i as 0 | 1 }) : undefined}
              />
            ))
          ) : (
            <p className="placeholder">{t.noThrow}</p>
          )}
        </div>
        {state.dice && <p className="big-label">{label(score(...state.dice))}</p>}
        {state.dice && <Events events={state.events} players={players} />}
        {state.dice && state.rules.keep !== 'off' && (
          <p className="note">{state.held !== null
              ? t.holding
              : state.holdUsed.some(Boolean) && !canHold(state, 0) && !canHold(state, 1)
                ? t.holdUsedUp
                : t.holdHint(state.rules.keep)}</p>
        )}
      </div>
      {give === 'pick' && (
        <SplitSips
          sips={SIP}
          to={players.filter((p) => p !== name)}
          onDone={(drinks) => {
            setGive({ to: drinks[0].name })
            sips?.record(drinks)
          }}
        />
      )}
      {give !== null && give !== 'pick' && <DrinkCallout names={[give.to]} sips={SIP} />}
      <div className="bottom">
        {n > 0 && give === null && (
          <button className="btn" onClick={() => play({ type: 'stop' })}>
            {t.stop}
          </button>
        )}
        <button className="btn btn-primary" disabled={give === 'pick'} onClick={roll}>
          {n === 0 ? t.throw : n === state.maxThrows - 1 ? t.lastThrow : t.throwAgain}
        </button>
      </div>
    </section>
  )
}
