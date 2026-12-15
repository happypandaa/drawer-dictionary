import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { api, ApiError, errorText, type Entry, type Lang, type SentenceEntry, type Status } from './api'
import { Segmented, SpeakButton } from './controls'
import { Icon, Logo } from './icons'
import { guessLang, keyHelp, langs, longName, shortName } from './language'
import { Favorites, History, Recent } from './Lists'
import { usePrefs } from './prefs'
import { Sentence, Word } from './Result'
import { Settings } from './Settings'
import { useSpeech } from './useSpeech'

type View = 'main' | 'history' | 'favorites' | 'settings'
type SentenceOrigin = {
  entry: SentenceEntry
  text: string
  source: Lang | 'auto'
  target: Lang
  scrollTop: number
  wordIndex: number
}
const maxLength = 1000

export default function App() {
  const [prefs, setPrefs] = usePrefs()
  const [view, setView] = useState<View>('main')
  const [status, setStatus] = useState<Status>()
  const [text, setText] = useState('')
  const [source, setSource] = useState<Lang | 'auto'>(prefs.autoDetect ? 'auto' : 'zh')
  const [target, setTarget] = useState<Lang>(prefs.target)
  const [entry, setEntry] = useState<Entry>()
  const [origin, setOrigin] = useState<SentenceOrigin>()
  const restoring = useRef<SentenceOrigin | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>()
  const pending = useRef<AbortController>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const speech = useSpeech(prefs.speed, setError)

  // Speech can be started from far down the page, while messages appear at the top.
  useEffect(() => { if (error !== undefined) document.querySelector('main')?.scrollTo({ top: 0 }) }, [error])

  const loadStatus = useCallback(() => { api.status().then(setStatus, setError) }, [])
  useEffect(loadStatus, [loadStatus])

  useLayoutEffect(() => {
    if (view !== 'main' || !input.current) return
    input.current.style.height = 'auto'
    input.current.style.height = `${Math.min(input.current.scrollHeight, 160)}px`
  }, [text, view])
  useEffect(() => { if (view === 'main') input.current?.focus() }, [view])
  useLayoutEffect(() => {
    if (!restoring.current) return
    const { scrollTop, wordIndex } = restoring.current
    restoring.current = null
    const main = input.current?.closest('main')
    main?.scrollTo({ top: scrollTop })
    main?.querySelectorAll<HTMLButtonElement>('.words .tile')[wordIndex]?.focus({ preventScroll: true })
  }, [entry])

  const go = useCallback((next: View) => {
    speech.stop()
    setError(undefined)
    setView(next)
  }, [speech.stop])
  const cancel = useCallback(() => {
    pending.current?.abort()
    pending.current = null
    setBusy(false)
  }, [])

  const returnToSentence = useCallback(() => {
    if (!origin) return
    cancel()
    go('main')
    restoring.current = origin
    setText(origin.text)
    setSource(origin.source)
    setTarget(origin.target)
    setEntry(origin.entry)
    setOrigin(undefined)
  }, [origin, cancel, go])

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return
      if (view !== 'main') go('main')
      else returnToSentence()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [view, go, returnToSentence])

  const run = async (value: string, from: Lang | 'auto', to: Lang) => {
    const clean = value.trim()
    if (!clean) return
    cancel()
    speech.stop()
    const request = pending.current = new AbortController()
    setBusy(true)
    setError(undefined)
    try {
      const reply = await api.translate(clean, from === 'auto' ? null : from, to, request.signal)
      if (request.signal.aborted) return
      setEntry(reply.entry)
    } catch (cause) {
      if (request.signal.aborted) return
      setEntry(undefined)
      setError(cause)
    }
    pending.current = null
    setBusy(false)
  }

  // A result on screen belongs to this exact text, so its language is known even when the script alone is ambiguous.
  const submit = () => void run(text, source === 'auto' && entry && entry.source !== target ? entry.source : source, target)

  /** Look up a word whose language is already known. 天気 on its own would otherwise be taken for Chinese. */
  const lookUp = (word: string, lang: Lang, wordIndex: number) => {
    if (entry?.kind !== 'sentence') return
    const main = input.current?.closest('main')
    edit(word, { entry, text, source, target, wordIndex, scrollTop: main?.scrollTop ?? 0 })
    main?.scrollTo({ top: 0 })
    const to = target === lang ? 'zh' : target
    setSource(prefs.autoDetect ? 'auto' : lang)
    setTarget(to)
    void run(word, lang, to)
  }

  const edit = (value: string, fromSentence?: SentenceOrigin) => {
    cancel()
    setOrigin(fromSentence)
    setText(value)
    setEntry(undefined)
    setError(undefined)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // keyCode 229 covers WebKit, where the Enter that confirms an input-method candidate arrives after composition ends.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    if (!busy) submit()
  }

  const chooseSource = (next: Lang | 'auto') => {
    const to = next === target ? langs.find(lang => lang !== next)! : target
    setSource(next)
    setTarget(to)
    if (entry || busy) void run(text, next, to)
  }

  const chooseTarget = (next: Lang) => {
    const from = source === next ? 'auto' : source
    const usable = from === 'auto' && !prefs.autoDetect ? target : from
    setTarget(next)
    setSource(usable)
    // A dictionary entry already holds every language, so it is only reordered.
    if ((entry?.kind === 'sentence' && entry.target !== next) || busy) void run(text, usable, next)
  }

  const swap = () => {
    const from = entry?.source ?? (source === 'auto' ? guessLang(text) : source) ?? (target === 'zh' ? 'en' : 'zh')
    const to = entry?.kind === 'sentence' ? entry.target : target
    if (from === to) return
    const value = entry?.kind === 'sentence' ? entry.result.translation : entry?.result.translations[to]?.[0]?.text
    setSource(prefs.autoDetect ? 'auto' : to)
    setTarget(from)
    if (!value) return
    edit(value)
    void run(value, to, from)
  }

  const open = (chosen: Entry) => {
    cancel()
    setOrigin(undefined)
    setText(chosen.text)
    setEntry(chosen)
    setSource(prefs.autoDetect ? 'auto' : chosen.source)
    if (chosen.kind === 'sentence' || target === chosen.source) setTarget(chosen.target)
    go('main')
  }

  const toggleFavorite = async (item: Entry) => {
    try {
      const { entry: saved } = await api.setFavorite(item.id, !item.favorite)
      setEntry(current => (current?.id === saved.id ? saved : current))
      if (saved.kind === 'sentence') setOrigin(current => current?.entry.id === saved.id ? { ...current, entry: saved } : current)
    } catch (cause) { setError(cause) }
  }

  // Cleared entries no longer exist, so the result still on screen must not offer to save them.
  const onCleared = () => {
    setEntry(current => (current?.favorite ? current : undefined))
    setOrigin(current => (current?.entry.favorite ? current : undefined))
  }

  const guessed = entry?.source ?? guessLang(text)
  const count = [...text.trim()].length
  const note = busy ? '正在翻译…' : entry ? (entry.kind === 'word' ? '单词 · 词典释义' : `句子 · ${count} 字`) : count ? `${count} 字` : 'Shift + ↵ 换行'
  const missingKey = error instanceof ApiError && ['DEEPSEEK_KEY_MISSING', 'FISH_KEY_MISSING'].includes(error.code)
  const switched = entry?.kind === 'sentence' && entry.target !== target

  return <div className="app" data-lang={target}>
    <div className="glow" aria-hidden="true" />
    {view === 'settings'
      ? <header className="bar settings-bar rise"><button type="button" className="icon-button" aria-label="返回" onClick={() => go('main')}><Icon name="back" size={18} /></button><h1>设置</h1></header>
      : <header className="bar rise">
        <button type="button" className="brand" onClick={() => go('main')}><Logo />抽屉小词典</button>
        <nav>{([['history', 'clock', '历史记录'], ['favorites', 'star', '收藏夹'], ['settings', 'gear', '设置']] as const).map(([name, icon, label]) =>
          <button key={name} type="button" className="icon-button" aria-label={label} title={label} aria-current={view === name ? 'page' : undefined}
            onClick={() => go(view === name ? 'main' : name)}><Icon name={icon} size={18} /></button>)}</nav>
      </header>}
    <main key={view}>
      {view === 'main' && <>
        <div className="row languages rise">
          <label className="select boxed source"><span>{source === 'auto' ? <>自动{guessed && <> · <b>{longName[guessed]}</b></>}</> : <b>{longName[source]}</b>}</span><Icon name="down" size={12} />
            <select aria-label="原文语言" value={source} onChange={event => chooseSource(event.target.value as Lang | 'auto')}>
              {prefs.autoDetect && <option value="auto">自动识别</option>}
              {langs.map(lang => <option key={lang} value={lang}>{longName[lang]}</option>)}
            </select></label>
          <button type="button" className="icon-button" aria-label="交换语言" title="交换语言" onClick={swap}><Icon name="swap" /></button>
          <Segmented large label="目标语言" value={target} options={langs.map(lang => [lang, shortName[lang]] as const)} onChange={chooseTarget} />
        </div>
        <div className="input-box rise">
          <textarea ref={input} rows={1} aria-label="输入文字或单词" placeholder="输入一句话或一个词" maxLength={maxLength} value={text}
            onChange={event => edit(event.target.value)} onKeyDown={onKeyDown} />
          <div className="row spread">
            <span className={origin ? 'sr-only' : 'hint'} role="status">{note}</span>
            {origin && <button type="button" className="text-button return-sentence" title="返回原句 (Esc)" onClick={returnToSentence}>
              <Icon name="back" size={14} />返回原句
            </button>}
            <div className="row tight">
              <span className={speech.state?.phase === 'playing' ? 'peek fast' : 'peek'} aria-hidden="true"><Logo size={34} /></span>
              <SpeakButton speech={speech} id="source" text={text.trim()} label="朗读原文" size={16} />
              <button type="button" className="icon-button" aria-label="清空" disabled={!text} onClick={() => { speech.stop(); edit(''); input.current?.focus() }}><Icon name="close" /></button>
              <button type="button" className="go" disabled={!count || busy} onClick={submit}>↵ 翻译</button>
            </div>
          </div>
        </div>
      </>}
      {error !== undefined && <div className="card notice" role="alert">
        <p>{errorText(error)}</p>
        {missingKey && <p className="hint">{keyHelp}</p>}
      </div>}
      {view === 'main' && <>
        {busy && <div className="card result loading" aria-hidden="true"><span className="tag">{longName[target]}</span><i /><i /><i /></div>}
        {!busy && switched && <p className="help">原文就是{longName[target]}，已改为译成{longName[entry.target]}。</p>}
        {!busy && entry?.kind === 'sentence' && <Sentence key={entry.id} entry={entry} speech={speech} showReading={prefs.showReading} onFavorite={() => void toggleFavorite(entry)} onError={setError} onLookUp={lookUp} />}
        {!busy && entry?.kind === 'word' && <Word entry={entry} target={target} speech={speech} showReading={prefs.showReading} onFavorite={() => void toggleFavorite(entry)} />}
        {!busy && !entry && error === undefined && status && !status.deepseek && <div className="card notice">
          <p>先填好 Key 就能用了</p>
          <p className="hint">DeepSeek Key 必填，用于翻译。Fish Audio Key 选填，填了才能朗读。{keyHelp}</p>
        </div>}
        {!busy && <Recent current={entry} onOpen={open} />}
      </>}
      {view === 'history' && <History onOpen={open} onError={setError} onFavorite={toggleFavorite} onCleared={onCleared} />}
      {view === 'favorites' && <Favorites onOpen={open} onError={setError} speech={speech} showReading={prefs.showReading} />}
      {view === 'settings' && <Settings prefs={prefs} status={status} setStatus={setStatus} onError={setError} onCleared={onCleared} setPrefs={change => {
        setPrefs(change)
        if (change.target) { setTarget(change.target); if (source === change.target) setSource(prefs.autoDetect ? 'auto' : langs.find(lang => lang !== change.target)!) }
        if (change.autoDetect === true) setSource('auto')
        if (change.autoDetect === false && source === 'auto') setSource(target === 'zh' ? 'en' : 'zh')
      }} />}
    </main>
  </div>
}
