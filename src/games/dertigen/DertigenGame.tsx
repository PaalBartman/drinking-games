import { useReducer, useState } from 'react'
import { Die } from '../../shared/Die'
import { DrinkCallout } from '../../shared/DrinkCallout'
import { PassPhone } from '../../shared/PassPhone'
import { rollDice } from '../../shared/rng'
import { s } from '../../shared/strings'
import type { GameProps } from '../types'
import { DICE, HOUSE, diceToRoll, init, reduce, sum } from './rules'
import type { Rules } from './rules'
import { t } from './strings'

export function DertigenGame({ players, rules = HOUSE }: GameProps) {
  const [state, dispatch] = useReducer(reduce, players, (p) => init(p, 0, rules as Rules))
  const [turnNo, setTurnNo] = useState(0)
  const [ready, setReady] = useState(-1)
  const [picked, setPicked] = useState<number[]>([])
  const name = players[state.turn]
  const nextName = players[(state.turn + 1) % players.length]
  const total = sum(state.keptValues)
  const roll = () => dispatch({ type: 'roll', dice: rollDice(diceToRoll(state), Math.random) })
  const next = () => {
    dispatch({ type: 'next' })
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
                dispatch({ type: 'keep', indices: picked })
                // Setting dice aside throws the rest straight away.
                const left = DICE - state.keptValues.length - picked.length
                if (left > 0) dispatch({ type: 'roll', dice: rollDice(left, Math.random) })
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
                <button className="btn" onClick={() => dispatch({ type: 'stop' })}>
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
        </div>
      ) : o?.kind === 'under' ? (
        <DrinkCallout names={[players[o.drinker]]} sips={o.sips} />
      ) : (
        <div className="callout panel" role="status" aria-live="polite">
          <p className="callout-text">{s.nobodyDrinks}</p>
        </div>
      )}
      <div className="bottom">
        <button className="btn btn-primary" onClick={next}>
          {t.nextTurn}
        </button>
      </div>
    </section>
  )
}
