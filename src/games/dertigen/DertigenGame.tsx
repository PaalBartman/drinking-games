import { useReducer, useState } from 'react'
import { Die } from '../../shared/Die'
import { DrinkCallout } from '../../shared/DrinkCallout'
import { PassPhone } from '../../shared/PassPhone'
import { rollDice } from '../../shared/rng'
import { useSips } from '../../shared/sips'
import type { Drink } from '../../shared/sips'
import { SplitSips } from '../../shared/SplitSips'
import { s } from '../../shared/strings'
import type { GameProps } from '../types'
import { DICE, HOUSE, diceToRoll, init, reduce, sum } from './rules'
import type { Action, Rules } from './rules'
import { t } from './strings'

export function DertigenGame({ players, rules = HOUSE }: GameProps) {
  const [state, dispatch] = useReducer(reduce, players, (p) => init(p, 0, rules as Rules))
  const [turnNo, setTurnNo] = useState(0)
  const [ready, setReady] = useState(-1)
  const [picked, setPicked] = useState<number[]>([])
  const [handed, setHanded] = useState<Drink[] | null>(null)
  const sips = useSips()
  const name = players[state.turn]
  const nextName = players[(state.turn + 1) % players.length]
  const total = sum(state.keptValues)
  /** Plays the actions of one tap and counts the sips when they end the turn. */
  const play = (...actions: Action[]) => {
    actions.forEach(dispatch)
    const o = actions.reduce(reduce, state).outcome
    if (o && 'drinker' in o) sips?.record([{ name: players[o.drinker], sips: o.sips }])
  }
  const roll = () => play({ type: 'roll', dice: rollDice(diceToRoll(state), Math.random) })
  const next = () => {
    dispatch({ type: 'next' })
    setHanded(null)
    setTurnNo(turnNo + 1)
  }

  if (ready !== turnNo) return <PassPhone name={name} onReady={() => setReady(turnNo)} />

  const kept = (
    <div className="kept">
      <p className="status">{t.total(total, state.keptValues.length)}</p>
      <div className="dice-row dice-small" aria-label={t.keptLabel}>
        {state.keptValues.map((d, i) => (
          <Die key={i} value={d} />
        ))}
      </div>
    </div>
  )

  if (state.phase === 'collect')
    return (
      <section className="screen">
        <h1 className="screen-title">{name}</h1>
        {state.keptValues.length === 0 && <p className="note">{t.goal}</p>}
        {state.keptValues.length > 0 && kept}
        <div className="stage">
          {state.needsRoll ? null : (
            <>
              <p className="lead">{t.pick}</p>
              <div className="dice-row dice-big">
                {state.rolled.map((d, i) => (
                  <Die
                    key={`${state.keptValues.length}-${i}`}
                    value={d}
                    selected={picked.includes(i)}
                    onToggle={() => setPicked(picked.includes(i) ? picked.filter((p) => p !== i) : [...picked, i])}
                  />
                ))}
              </div>
            </>
          )}
        </div>
        <div className="bottom">
          {state.needsRoll ? (
            <button className="btn btn-primary" onClick={roll}>
              {t.throwN(diceToRoll(state))}
            </button>
          ) : (
            <button
              className="btn btn-primary"
              disabled={picked.length === 0}
              onClick={() => {
                // Setting dice aside throws the rest straight away.
                const left = DICE - state.keptValues.length - picked.length
                const keep: Action = { type: 'keep', indices: picked }
                if (left > 0) play(keep, { type: 'roll', dice: rollDice(left, Math.random) })
                else play(keep)
                setPicked([])
              }}
            >
              {t.setAsideThrow(picked.length, DICE - state.keptValues.length - picked.length)}
            </button>
          )}
        </div>
      </section>
    )

  const o = state.outcome
  // Shown on the turn's result: the sixth die was thrown alone and set aside for you.
  const lastDie = state.lastDie !== null && state.collected === 0 && state.rolled.length === 0 && (
    <div className="last-die">
      <span className="last-die-label">{t.lastDie}</span>
      <Die value={state.lastDie} />
    </div>
  )
  const lastThrow = state.rolled.length > 0 && (
    <div className="dice-row dice-big">
      {state.rolled.map((d, i) => (
        <Die key={`${state.collected}-${state.targetLeft}-${i}`} value={d} hit={d === (state.poweredUp ? state.target! - 1 : state.target)} />
      ))}
    </div>
  )

  if (state.phase === 'target' || o?.kind === 'target')
    return (
      <section className="screen">
        <h1 className="screen-title">{name}</h1>
        <p className="status">{t.over(total)}</p>
        {lastDie}
        <div className="target panel">
          <span className="target-label">{t.target}</span>
          <span className="target-num">{state.target}</span>
        </div>
        <p className="lead">{t.collected(state.collected)}</p>
        <div className="stage">{lastThrow}</div>
        {o?.kind === 'target' ? (
          <>
            <p className="note-strong">{t.targetSum(o.collectedValues)}</p>
            {o.sips > 0 ? (
              <DrinkCallout names={[players[o.drinker]]} sips={o.sips} />
            ) : (
              <div className="callout panel" role="status" aria-live="polite">
                <p className="callout-text">{s.nobodyDrinks}</p>
              </div>
            )}
          </>
        ) : (
          <p className={state.poweredUp ? 'note-strong' : 'note'}>
            {state.poweredUp ? t.powerUp(state.target!) : t.targetRule(state.target!, nextName, state.rules)}
          </p>
        )}
        <div className="bottom">
          {o ? (
            <button className="btn btn-primary" onClick={next}>
              {t.nextTurn}
            </button>
          ) : (
            <>
              <button className="btn btn-primary" onClick={roll}>
                {state.rules.stop ? t.continueHunt(diceToRoll(state)) : t.throwN(diceToRoll(state))}
              </button>
              {state.rules.stop && (
                <button className="btn" onClick={() => play({ type: 'stop' })}>
                  {t.stopHunt}
                </button>
              )}
            </>
          )}
        </div>
      </section>
    )

  return (
    <section className="screen">
      <h1 className="screen-title">{name}</h1>
      {kept}
      {lastDie}
      <p className="verdict">{o?.kind === 'exact' ? t.exact(total) : o?.kind === 'dive' ? t.dive(total) : t.under(total)}</p>
      {o?.kind === 'dive' ? (
        <div className="callout panel" role="status" aria-live="polite">
          <p className="callout-text">{t.diveGive(players[o.giver], o.sips)}</p>
          <p className="note-strong">{t.diveRule(total, o.sips)}</p>
          {handed && <p className="callout-text">{handed.map((d) => s.drinks([d.name], d.sips)).join(', ')}</p>}
        </div>
      ) : o?.kind === 'under' ? (
        <DrinkCallout names={[players[o.drinker]]} sips={o.sips} />
      ) : (
        <div className="callout panel" role="status" aria-live="polite">
          <p className="callout-text">{s.nobodyDrinks}</p>
        </div>
      )}
      {o?.kind === 'dive' && !handed ? (
        <SplitSips
          sips={o.sips}
          to={players.filter((_, i) => i !== o.giver)}
          onDone={(drinks) => {
            setHanded(drinks.filter((d) => d.sips > 0))
            sips?.record(drinks)
          }}
        />
      ) : (
        <div className="bottom">
          <button className="btn btn-primary" onClick={next}>
            {t.nextTurn}
          </button>
        </div>
      )}
    </section>
  )
}
