import { s } from './strings'

export function DrinkCallout({ names, sips }: { names: string[]; sips: number }) {
  return (
    <div className="callout" role="status" aria-live="polite">
      <p className="callout-num" aria-hidden="true">
        {sips}
      </p>
      <p className="callout-unit" aria-hidden="true">
        {s.sips(sips)}
      </p>
      <p className="callout-text">{s.drinks(names, sips)}</p>
      {sips === 0 && <p className="callout-note">{s.luckyZero}</p>}
    </div>
  )
}
