import { s } from './strings'

export function PassPhone({ name, onReady, note }: { name: string; onReady: () => void; note?: string }) {
  return (
    <section className="pass">
      {note && <p className="pass-note">{note}</p>}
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
