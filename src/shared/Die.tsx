import { s } from './strings'

// Which of the 9 grid cells (row-major) carry a pip for each face.
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

type Props = { value: number; selected?: boolean; onToggle?: () => void; hit?: boolean }

export function Die({ value, selected = false, onToggle, hit = false }: Props) {
  const face = (
    <span className="die-face" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={PIPS[value].includes(i) ? 'pip' : undefined} />
      ))}
    </span>
  )
  const cls = `die${selected ? ' is-selected' : ''}${hit ? ' is-hit' : ''}`
  if (!onToggle)
    return (
      <span className={cls} role="img" aria-label={s.die(value)}>
        {face}
      </span>
    )
  return (
    <button type="button" className={cls} aria-pressed={selected} aria-label={s.die(value)} onClick={onToggle}>
      {face}
      {selected && <span className="die-mark" aria-hidden="true">✓</span>}
    </button>
  )
}
