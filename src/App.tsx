import { useEffect, useState } from 'react'
import { Home } from './games/Home'
import { findGame } from './games/registry'
import { PlayerSetup } from './shared/PlayerSetup'
import { RulesScreen } from './shared/RulesScreen'
import type { RuleSet } from './shared/rules'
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
  // The rules picked for the game being played; asked again every time a game starts.
  const [picked, setPicked] = useState<{ id: string; rules: RuleSet } | null>(null)

  useEffect(() => {
    const onChange = () => {
      setHash(location.hash)
      if (!location.hash.startsWith('#/play/')) setPicked(null)
      setPlayers(loadPlayers(localStorage)) // setup saves as you edit; Back must not leave a stale list
    }
    addEventListener('hashchange', onChange)
    return () => removeEventListener('hashchange', onChange)
  }, [])

  const go = (h: string) => {
    location.hash = h
    setHash(h)
    if (!h.startsWith('#/play/')) setPicked(null)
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
    if (picked?.id !== game.meta.id)
      return (
        <main className="app">
          <header className="game-bar">
            <span className="game-name">{game.meta.title}</span>
            <button className="quit" onClick={() => go('#/')}>
              {s.quit}
            </button>
          </header>
          <RulesScreen game={game} storage={localStorage} onPlay={(rules) => setPicked({ id: game.meta.id, rules })} />
        </main>
      )
    return (
      <main className="app">
        <header className="game-bar">
          <span className="game-name">{game.meta.title}</span>
          <button className="quit" onClick={() => go('#/')}>
            {s.quit}
          </button>
        </header>
        <game.Component key={game.meta.id} players={players} rules={picked.rules} onExit={() => go('#/')} />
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
