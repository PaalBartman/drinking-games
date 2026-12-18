import { joinNames, s } from './strings'

export function DrinkCallout({ names, sips }: { names: string[]; sips: number }) {
  return (
    <div className="callout panel" role="status" aria-live="polite">
      <div className="price-line" aria-hidden="true">
        <span className="price-name">{joinNames(names)}</span>
        <span className="leader" />
        <span className="price">
          <span className="price-num">{sips}</span>
          <span className="price-unit">{s.sips(sips)}</span>
        </span>
      </div>
      <p className="callout-text">
        {s.drinks(names, sips)}
        {sips === 0 && <> {s.luckyZero}</>}
      </p>
    </div>
  )
}
