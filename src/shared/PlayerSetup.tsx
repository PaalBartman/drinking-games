import { useState } from 'react'
import type { FormEvent } from 'react'
import { MAX_PLAYERS, MIN_PLAYERS, addPlayer, loadPlayers, movePlayer, removePlayer, savePlayers } from './players'
import { Icon } from './Icon'
import { s } from './strings'

export function PlayerSetup({ onDone }: { onDone: (players: string[]) => void }) {
  const [players, setPlayers] = useState(() => loadPlayers(localStorage))
  const [name, setName] = useState('')

  const update = (next: string[]) => {
    setPlayers(next)
    savePlayers(localStorage, next)
  }

  const add = (e: FormEvent) => {
    e.preventDefault()
    const next = addPlayer(players, name)
    if (next !== players) {
      update(next)
      setName('')
    }
  }

  const missing = MIN_PLAYERS - players.length

  return (
    <section className="setup">
      <h1 className="screen-title">{s.setupTitle}</h1>
      <p className="lead">{s.setupHint}</p>
      <form className="add-row" onSubmit={add}>
        <input
          aria-label={s.nameLabel}
          placeholder={s.namePlaceholder}
          value={name}
          maxLength={20}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => setName(e.target.value)}
          disabled={players.length >= MAX_PLAYERS}
        />
        <button className="btn" type="submit" disabled={players.length >= MAX_PLAYERS}>
          {s.add}
        </button>
      </form>
      <ol className="player-list">
        {players.map((p, i) => (
          <li key={p}>
            <span className="seat" aria-hidden="true">{i + 1}</span>
            <span className="player-name">{p}</span>
            <button className="icon-btn" aria-label={s.moveUp(p)} disabled={i === 0} onClick={() => update(movePlayer(players, i, -1))}>
              <Icon name="up" />
            </button>
            <button className="icon-btn" aria-label={s.moveDown(p)} disabled={i === players.length - 1} onClick={() => update(movePlayer(players, i, 1))}>
              <Icon name="down" />
            </button>
            <button className="icon-btn" aria-label={s.remove(p)} onClick={() => update(removePlayer(players, i))}>
              <Icon name="x" />
            </button>
          </li>
        ))}
      </ol>
      <div className="bottom">
        <button className="btn btn-primary" disabled={missing > 0} onClick={() => onDone(players)}>
          {missing > 0 ? s.needMore(missing) : s.start}
        </button>
      </div>
    </section>
  )
}
