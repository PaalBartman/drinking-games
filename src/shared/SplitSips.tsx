import { useState } from 'react'
import type { Drink } from './sips'
import { s } from './strings'

type Props = { sips: number; to: string[]; onDone: (drinks: Drink[]) => void }

/** Hand out sips: one sip is one tap on a name, more are split with the steppers. */
export function SplitSips({ sips, to, onDone }: Props) {
  const [given, setGiven] = useState(() => to.map(() => (to.length === 1 ? sips : 0)))
  const left = sips - given.reduce((a, b) => a + b, 0)

  if (sips === 1)
    return (
      <div className="split-names" role="group" aria-label={s.whoDrinks}>
        {to.map((name) => (
          <button key={name} className="btn" onClick={() => onDone([{ name, sips }])}>
            {name}
          </button>
        ))}
      </div>
    )

  const add = (i: number, n: number) => setGiven(given.map((g, j) => (j === i ? g + n : g)))
  return (
    <>
      <ul className="split">
        {to.map((name, i) => (
          <li key={name}>
            <span className="split-name">{name}</span>
            <span className="split-num">{given[i]}</span>
            <button className="icon-btn" aria-label={s.takeFrom(name)} disabled={given[i] === 0} onClick={() => add(i, -1)}>
              −1
            </button>
            <button className="icon-btn" aria-label={s.giveTo(name, 1)} disabled={left === 0} onClick={() => add(i, 1)}>
              +1
            </button>
            <button className="icon-btn" aria-label={s.giveTo(name, 5)} disabled={left < 5} onClick={() => add(i, 5)}>
              +5
            </button>
          </li>
        ))}
      </ul>
      <div className="bottom">
        <button className="btn" disabled={left === sips} onClick={() => setGiven(to.map(() => 0))}>
          {s.startOver}
        </button>
        <button className="btn btn-primary" disabled={left > 0} onClick={() => onDone(to.map((name, i) => ({ name, sips: given[i] })))}>
          {left > 0 ? s.leftToGive(left) : s.done}
        </button>
      </div>
    </>
  )
}
