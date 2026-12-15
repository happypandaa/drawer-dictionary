import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'
import type { Speed } from './prefs'

// WebKit only lets audio start from a click, and the click is over by the time speech has been generated.
// Playing this moment of silence during the click keeps the same element allowed to play afterwards.
const silence = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA=='

export type SpeechState = { id: string; phase: 'loading' | 'playing' } | null
export interface Speech { state: SpeechState; toggle: (id: string, text: string) => void; stop: () => void }

export function useSpeech(speed: Speed, onError: (error: unknown) => void): Speech {
  const [state, setState] = useState<SpeechState>(null)
  const audio = useRef<HTMLAudioElement>(null)
  const pending = useRef<AbortController>(null)
  const url = useRef('')

  const stop = useCallback(() => {
    pending.current?.abort()
    pending.current = null
    if (audio.current) {
      audio.current.onended = audio.current.onerror = null
      audio.current.pause()
    }
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = ''
    setState(null)
  }, [])
  useEffect(() => stop, [stop])

  const toggle = async (id: string, text: string) => {
    const wasActive = state?.id === id
    stop()
    if (wasActive) return
    const player = audio.current ??= new Audio()
    player.src = silence
    player.play().catch(() => {})
    const request = pending.current = new AbortController()
    setState({ id, phase: 'loading' })
    try {
      const sound = await api.speech(text, speed, request.signal)
      if (request.signal.aborted) return
      url.current = URL.createObjectURL(sound)
      player.src = url.current
      player.onended = stop
      player.onerror = () => { stop(); onError(new Error('声音已生成，但播放失败，请再点一次。')) }
      await player.play()
      if (!request.signal.aborted) setState({ id, phase: 'playing' })
    } catch (error) {
      if (request.signal.aborted) return
      stop()
      onError(error instanceof DOMException ? new Error('声音已生成，但系统没有允许播放，请再点一次。') : error)
    }
  }
  return { state, toggle, stop }
}
