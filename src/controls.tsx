import { useState, type CSSProperties } from 'react'
import { Icon } from './icons'
import type { Speech } from './useSpeech'

export function SpeakButton({ speech, id, text, label, className = 'icon-button', size = 15, caption }: {
  speech: Speech; id: string; text: string; label: string; className?: string; size?: number; caption?: string
}) {
  const phase = speech.state?.id === id ? speech.state.phase : null
  return <button type="button" className={phase === 'playing' ? `${className} on` : className} aria-label={phase ? '停止朗读' : label} aria-busy={phase === 'loading'}
    disabled={!text} onClick={() => speech.toggle(id, text)}>
    {phase === 'loading' ? <span className="spinner" />
      : phase === 'playing' ? <span className="wave" aria-hidden="true"><i /><i /><i /><i /></span>
        : <Icon name="speaker" size={size} />}
    {caption && (phase === 'playing' ? '朗读中' : caption)}
  </button>
}

/** The star only bounces when it has just been clicked, not whenever a saved entry is shown. */
export function StarButton({ active, onClick, size = 18, className = 'icon-button', caption = false }: {
  active: boolean; onClick: () => void; size?: number; className?: string; caption?: boolean
}) {
  const [clicked, setClicked] = useState(false)
  const state = active ? (caption ? ' on' : ' accent') : ''
  return <button type="button" className={className + state} aria-label={active ? '取消收藏' : '收藏'} aria-pressed={active}
    onClick={() => { setClicked(true); onClick() }}>
    <span key={String(active)} className={active && clicked ? 'star bounce' : 'star'}><Icon name="star" size={size} filled={active} /></span>
    {caption && (active ? '已收藏' : '收藏')}
  </button>
}

export function Segmented<T extends string>({ label, value, options, onChange, large = false }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void; large?: boolean
}) {
  const position = { '--count': options.length, '--index': options.findIndex(([option]) => option === value) } as CSSProperties
  return <div role="group" aria-label={label} className={large ? 'segmented large' : 'segmented'} style={position}>
    <span className="thumb" aria-hidden="true" />
    {options.map(([option, name]) => <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>{name}</button>)}
  </div>
}

export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <button type="button" role="switch" className="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}><span /></button>
}
