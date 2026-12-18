import { s } from './strings'

export function PlayingCard({ value }: { value: number }) {
  return (
    <span className="card" role="img" aria-label={s.cardName(value)}>
      <span className="card-corner" aria-hidden="true">{s.card(value)}</span>
      <span className="card-rank" aria-hidden="true">{s.card(value)}</span>
    </span>
  )
}
