import { useLayoutEffect, useState } from 'react'
import type { Lang } from './api'
import { langs } from './language'

export type Theme = 'system' | 'light' | 'dark'
export type Speed = 'slow' | 'normal' | 'fast'
export interface Prefs { target: Lang; autoDetect: boolean; showReading: boolean; theme: Theme; speed: Speed }

const key = 'dictionary.prefs'
const defaults: Prefs = { target: 'en', autoDetect: true, showReading: true, theme: 'system', speed: 'normal' }

function load(): Prefs {
  let saved: Partial<Prefs> = {}
  try { saved = JSON.parse(localStorage.getItem(key) ?? '{}') ?? {} } catch { /* unreadable preferences fall back to the defaults */ }
  return {
    target: langs.includes(saved.target!) ? saved.target! : defaults.target,
    autoDetect: typeof saved.autoDetect === 'boolean' ? saved.autoDetect : defaults.autoDetect,
    showReading: typeof saved.showReading === 'boolean' ? saved.showReading : defaults.showReading,
    theme: ['system', 'light', 'dark'].includes(saved.theme!) ? saved.theme! : defaults.theme,
    speed: ['slow', 'normal', 'fast'].includes(saved.speed!) ? saved.speed! : defaults.speed,
  }
}

export function usePrefs() {
  const [prefs, setPrefs] = useState(load)
  useLayoutEffect(() => {
    localStorage.setItem(key, JSON.stringify(prefs))
    const system = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => { document.documentElement.dataset.theme = prefs.theme === 'system' ? (system.matches ? 'dark' : 'light') : prefs.theme }
    apply()
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [prefs])
  return [prefs, (change: Partial<Prefs>) => setPrefs(current => ({ ...current, ...change }))] as const
}
