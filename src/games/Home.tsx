import { useSips } from '../shared/sips'
import { s } from '../shared/strings'
import { games } from './registry'

export function Home({ playerCount, onPick, onPlayers }: { playerCount: number; onPick: (id: string) => void; onPlayers: () => void }) {
  const sips = useSips()
  return (
    <section className="home">
      <h1 className="app-title">{s.appName}</h1>
      <p className="lead">{s.homeLead}</p>
      <ul className="tiles">
        {games.map(({ meta }) => (
          <li key={meta.id}>
            <button className="tile panel" onClick={() => onPick(meta.id)}>
              <span className="tile-head">
                <span className="tile-title">{meta.title}</span>
                <span className="leader" aria-hidden="true" />
                <span className="tile-gear">{meta.gear}</span>
              </span>
              <span className="tile-text">{meta.tile}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="bottom">
        {sips && (
          <button className="btn" onClick={sips.openTally}>
            {s.sipsTonight}
          </button>
        )}
        <button className="btn" onClick={onPlayers}>
          {s.players(playerCount)}
        </button>
      </div>
    </section>
  )
}
