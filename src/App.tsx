import { useEffect, useState } from 'react'
import { GameBar } from './shared/GameBar'
import { Home } from './games/Home'
import { findGame } from './games/registry'
import { PlayerSetup } from './shared/PlayerSetup'
import { RulesScreen } from './shared/RulesScreen'
import type { RuleSet } from './shared/rules'
import { SipsContext, loadLog, merge, saveLog } from './shared/sips'
import type { Entry, Sips } from './shared/sips'
import { Tally } from './shared/Tally'
import { MIN_PLAYERS, loadPlayers } from './shared/players'

type Screen = { kind: 'home' } | { kind: 'setup'; then?: string } | { kind: 'game'; id: string }

function parse(hash: string): Screen {
  const [, page, id] = hash.replace(/^#\/?/, '/').split('/')
  if (page === 'setup') return { kind: 'setup', then: id && findGame(id) ? id : undefined }
  if (page === 'play' && id && findGame(id)) return { kind: 'game', id }
  return { kind: 'home' }
}

const tallyOpen = () => history.state?.tally === true

/** The sip counter around everything: it runs across games, and the tally opens over any screen. */
export default function App() {
  const [log, setLog] = useState(() => loadLog(localStorage))
  const [open, setOpen] = useState(tallyOpen)

  // The tally is a step in the history, so the phone's Back closes it and not the game under it.
  useEffect(() => {
    const onPop = () => setOpen(tallyOpen())
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])

  const save = (next: Entry[]) => {
    setLog(next)
    saveLog(localStorage, next)
  }
  const record: Sips['record'] = (drinks) => {
    const entry = merge(drinks)
    if (entry.length) save([...log, entry])
  }
  const openTally = () => {
    history.pushState({ tally: true }, '')
    setOpen(true)
  }
  return (
    <SipsContext value={{ log, record, openTally }}>
      <div inert={open}>
        <Screens />
      </div>
      {open && (
        <Tally
          players={loadPlayers(localStorage)}
          log={log}
          onUndo={() => save(log.slice(0, -1))}
          onNewNight={() => save([])}
          onClose={() => history.back()}
        />
      )}
    </SipsContext>
  )
}

function Screens() {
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
    const rules = picked?.id === game.meta.id ? picked.rules : null
    const started = rules !== null
    return (
      <main className="app">
        <GameBar title={game.meta.title} started={started} onHome={() => go('#/')} />
        {rules ? (
          <game.Component key={game.meta.id} players={players} rules={rules} onExit={() => go('#/')} />
        ) : (
          <RulesScreen game={game} storage={localStorage} onPlay={(rules) => setPicked({ id: game.meta.id, rules })} />
        )}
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
