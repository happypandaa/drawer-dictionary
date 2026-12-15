import { Icon } from './icons'
import type { Speech } from './useSpeech'

export function SpeakButton({ speech, id, text, label, className = 'icon-button', size = 15, caption }: {
  speech: Speech; id: string; text: string; label: string; className?: string; size?: number; caption?: string
}) {
  const phase = speech.state?.id === id ? speech.state.phase : null
  return <button type="button" className={className} aria-label={phase ? '停止朗读' : label} aria-busy={phase === 'loading'}
    disabled={!text} onClick={() => speech.toggle(id, text)}>
    {phase === 'loading' ? <span className="spinner" /> : <Icon name={phase ? 'stop' : 'speaker'} size={size} />}
    {caption && (phase ? '停止' : caption)}
  </button>
}

export function StarButton({ active, onClick, size = 18, className = 'icon-button' }: { active: boolean; onClick: () => void; size?: number; className?: string }) {
  return <button type="button" className={`${className} ${active ? 'accent' : ''}`} aria-label={active ? '取消收藏' : '收藏'} aria-pressed={active} onClick={onClick}>
    <Icon name="star" size={size} filled={active} />
  </button>
}

export function Segmented<T extends string>({ label, value, options, onChange, strong = false }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void; strong?: boolean
}) {
  return <div role="group" aria-label={label} className={strong ? 'segmented strong' : 'segmented'}>
    {options.map(([option, name]) => <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>{name}</button>)}
  </div>
}

export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <button type="button" role="switch" className="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}><span /></button>
}
