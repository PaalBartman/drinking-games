import type { ReactNode } from 'react'
import { s } from './strings'

type Props = { name: string; onReady: () => void; note?: string; children?: ReactNode }

/** `children` shows big what just happened, before the phone moves on. */
export function PassPhone({ name, onReady, note, children }: Props) {
  return (
    <section className="pass">
      {note && <p className="pass-note">{note}</p>}
      {children && <div className="pass-last">{children}</div>}
      <div className="pass-main">
        <p className="pass-label">{s.passTo}</p>
        <h2 className="pass-name">{name}</h2>
      </div>
      <button className="btn btn-primary" onClick={onReady}>
        {s.imReady}
      </button>
    </section>
  )
}
