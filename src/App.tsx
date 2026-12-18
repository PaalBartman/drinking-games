import { useEffect, useState } from 'react'
import { Home } from './games/Home'
import { findGame } from './games/registry'
import { PlayerSetup } from './shared/PlayerSetup'
import { MIN_PLAYERS, loadPlayers } from './shared/players'
import { s } from './shared/strings'

type Screen = { kind: 'home' } | { kind: 'setup'; then?: string } | { kind: 'game'; id: string }

function parse(hash: string): Screen {
  const [, page, id] = hash.replace(/^#\/?/, '/').split('/')
  if (page === 'setup') return { kind: 'setup', then: id && findGame(id) ? id : undefined }
  if (page === 'play' && id && findGame(id)) return { kind: 'game', id }
  return { kind: 'home' }
}

export default function App() {
  const [hash, setHash] = useState(location.hash)
  const [players, setPlayers] = useState(() => loadPlayers(localStorage))

  useEffect(() => {
    const onChange = () => {
      setHash(location.hash)
      setPlayers(loadPlayers(localStorage)) // setup saves as you edit; Back must not leave a stale list
    }
    addEventListener('hashchange', onChange)
    return () => removeEventListener('hashchange', onChange)
  }, [])

  const go = (h: string) => {
    location.hash = h
    setHash(h)
  }

  let screen = parse(hash)
  if (screen.kind === 'game' && players.length < MIN_PLAYERS) screen = { kind: 'setup', then: screen.id }

  if (screen.kind === 'setup') {
    const then = screen.then
    return (
      <main className="app">
        <PlayerSetup
          onDone={(list) => {
            setPlayers(list)
            go(then ? `#/play/${then}` : '#/')
          }}
        />
      </main>
    )
  }

  if (screen.kind === 'game') {
    const game = findGame(screen.id)!
    return (
      <main className="app">
        <header className="game-bar">
          <span className="game-name">{game.meta.title}</span>
          <button className="quit" onClick={() => go('#/')}>
            {s.quit}
          </button>
        </header>
        <game.Component key={game.meta.id} players={players} onExit={() => go('#/')} />
      </main>
    )
  }

  return (
    <main className="app">
      <Home
        playerCount={players.length}
        onPick={(id) => go(players.length < MIN_PLAYERS ? `#/setup/${id}` : `#/play/${id}`)}
        onPlayers={() => go('#/setup')}
      />
    </main>
  )
}
