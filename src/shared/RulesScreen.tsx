import { useState } from 'react'
import type { GameModule } from '../games/types'
import { changed, clean, loadRules, saveRules, valueText } from './rules'
import type { RuleOption, RuleSet, RuleValue } from './rules'
import { s } from './strings'

type Props = { game: GameModule; storage: Storage; onPlay: (rules: RuleSet) => void }

/**
 * Before every game: the player's own saved rules come first, then the game's presets
 * (standard first). Changing rules is optional; a changed set is saved for next time.
 */
export function RulesScreen({ game, storage, onPlay }: Props) {
  const { options, presets, meta } = game
  const standard = presets[0].rules
  const [saved, setSaved] = useState(() => loadRules(storage, meta.id, options, standard))
  const [draft, setDraft] = useState<RuleSet | null>(null)

  if (draft) {
    const set = (key: string, v: RuleValue) => setDraft({ ...draft, [key]: v })
    return (
      <section className="screen">
        <h1 className="screen-title">{s.changeRules}</h1>
        <p className="lead">{s.changeRulesLead}</p>
        <ul className="rule-list">
          {options.map((o) => (
            <li key={o.key} className="rule-row">
              <div className="rule-text">
                <span className="rule-label">{o.label}</span>
                {o.help && <span className="rule-help">{o.help}</span>}
              </div>
              <RuleControl option={o} value={draft[o.key]} onChange={(v) => set(o.key, v)} />
            </li>
          ))}
        </ul>
        <div className="bottom">
          <button
            className="btn btn-primary"
            onClick={() => {
              const rules = clean(options, standard, draft)
              saveRules(storage, meta.id, options, standard, rules)
              setSaved(loadRules(storage, meta.id, options, standard))
              onPlay(rules)
            }}
          >
            {s.saveAndPlay}
          </button>
          <button className="btn" onClick={() => setDraft({ ...standard })}>
            {s.resetToStandard}
          </button>
          <button className="btn btn-quiet" onClick={() => setDraft(null)}>
            {s.cancel}
          </button>
        </div>
      </section>
    )
  }

  const mine = saved ? changed(options, saved, standard) : []
  return (
    <section className="screen">
      <h1 className="screen-title">{s.rules}</h1>
      {saved ? (
        <div className="panel rules-panel">
          <p className="rules-panel-title">{s.yourRules}</p>
          <ul className="rule-summary">
            {mine.map((o) => (
              <li key={o.key}>
                {o.label}: <strong>{valueText(o, saved[o.key])}</strong>{' '}
                <span className="rule-was">({s.standardWas(valueText(o, standard[o.key]))})</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="panel rules-panel">
          <p className="rules-panel-title">{s.standardRules}</p>
          <ul className="rule-summary">
            {options.map((o) => (
              <li key={o.key}>
                {o.label}: <strong>{valueText(o, standard[o.key])}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="bottom">
        {saved && (
          <button className="btn btn-primary" onClick={() => onPlay(saved)}>
            {s.playMine}
          </button>
        )}
        {presets.map((p, i) => (
          <button key={p.id} className={!saved && i === 0 ? 'btn btn-primary' : 'btn'} onClick={() => onPlay(p.rules)}>
            {s.playPreset(p.label)}
          </button>
        ))}
        <button className="btn btn-quiet" onClick={() => setDraft({ ...(saved ?? standard) })}>
          {s.changeRules}
        </button>
      </div>
    </section>
  )
}

function RuleControl({ option: o, value, onChange }: { option: RuleOption; value: RuleValue; onChange: (v: RuleValue) => void }) {
  if (o.kind === 'toggle')
    return (
      <button className="seg" aria-pressed={value === true} aria-label={o.label} onClick={() => onChange(!value)}>
        {value ? s.on : s.off}
      </button>
    )
  if (o.kind === 'number') {
    const n = value as number
    return (
      <div className="stepper" role="group" aria-label={o.label}>
        <button className="seg" aria-label={s.less(o.label)} disabled={n <= o.min} onClick={() => onChange(n - 1)}>
          −
        </button>
        <span className="stepper-value">{n}</span>
        <button className="seg" aria-label={s.more(o.label)} disabled={n >= o.max} onClick={() => onChange(n + 1)}>
          +
        </button>
      </div>
    )
  }
  return (
    <div className="choices" role="group" aria-label={o.label}>
      {o.choices.map((c) => (
        <button key={c.value} className="seg" aria-pressed={value === c.value} onClick={() => onChange(c.value)}>
          {c.label}
        </button>
      ))}
    </div>
  )
}
