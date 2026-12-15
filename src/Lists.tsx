import { Fragment, useEffect, useState } from 'react'
import { api, type Entry, type EntryList } from './api'
import { SpeakButton, StarButton } from './controls'
import { Icon } from './icons'
import { htmlLang, joinItems, langs, longName, reading, shortName, spokenSource, summary } from './language'
import type { Speech } from './useSpeech'

interface Props { onOpen: (entry: Entry) => void; onError: (error: unknown) => void }

/** The last few look-ups, as shortcuts under the input. */
export function Recent({ current, onOpen }: { current?: Entry; onOpen: (entry: Entry) => void }) {
  const [entries, setEntries] = useState<Entry[]>([])
  useEffect(() => {
    const request = new AbortController()
    // These are only shortcuts. If the list cannot be read, the history page is where that is reported.
    api.recent(12, request.signal).then(list => setEntries(list.entries), () => {})
    return () => request.abort()
  }, [current?.id, current?.createdAt])
  // The same text translated into two languages is two entries, but one shortcut is enough.
  const shown = entries.filter((entry, index) => entry.text !== current?.text && entries.findIndex(other => other.text === entry.text) === index).slice(0, 4)
  if (!shown.length) return null
  return <section className="more rise" style={{ animationDelay: '.26s' }} aria-label="刚刚查过">
    <h2>刚刚查过</h2>
    <div className="recent">{shown.map(entry => <button key={entry.id} type="button" className="clip" onClick={() => onOpen(entry)}>
      {entry.kind === 'word' ? [entry.result.headword.text, summary(entry).split(' · ')[0]].join(' · ') : entry.text}
    </button>)}</div>
  </section>
}

function useEntries(which: 'history' | 'favorites', onError: (error: unknown) => void) {
  const [query, setQuery] = useState('')
  const [list, setList] = useState<EntryList>()
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const request = new AbortController()
    const timer = setTimeout(() => {
      api.list(which, query.trim(), request.signal).then(setList, error => { if (!request.signal.aborted) onError(error) })
    }, query ? 150 : 0)
    return () => { clearTimeout(timer); request.abort() }
  }, [which, query, version, onError])
  return { query, setQuery, list, refresh: () => setVersion(value => value + 1) }
}

function Search({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="search"><Icon name="search" size={14} /><input aria-label={label} placeholder={label} value={value} onChange={event => onChange(event.target.value)} /></label>
}

function Empty({ list, query, text }: { list?: EntryList; query: string; text: string }) {
  if (!list || list.entries.length) return null
  return <p className="empty">{query.trim() ? '没有找到' : text}</p>
}

function dayName(time: number) {
  const day = new Date(time)
  const today = new Date()
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (day.toDateString() === today.toDateString()) return '今天'
  if (day.toDateString() === yesterday.toDateString()) return '昨天'
  return day.toLocaleDateString('zh-CN', { year: day.getFullYear() === today.getFullYear() ? undefined : 'numeric', month: 'long', day: 'numeric' })
}

export function History({ onOpen, onError, onFavorite, onCleared }: Props & { onFavorite: (entry: Entry) => Promise<void>; onCleared: () => void }) {
  const { query, setQuery, list, refresh } = useEntries('history', onError)
  const groups: [string, Entry[]][] = []
  for (const entry of list?.entries ?? []) {
    const name = dayName(entry.createdAt)
    if (groups.at(-1)?.[0] === name) groups.at(-1)![1].push(entry)
    else groups.push([name, [entry]])
  }
  const clear = async () => {
    if (!confirm('清空全部历史记录？收藏夹里的内容会保留。')) return
    try { await api.clearHistory(); onCleared(); refresh() } catch (error) { onError(error) }
  }
  return <>
    <div className="row spread title"><h1>历史记录</h1>
      <button type="button" className="text-button" onClick={clear} disabled={!list?.total}><Icon name="trash" size={14} />清空</button></div>
    <Search label="搜索历史记录" value={query} onChange={setQuery} />
    <Empty list={list} query={query} text="还没有记录，翻译过的内容会出现在这里" />
    {groups.map(([name, entries]) => <Fragment key={name}>
      <h2>{name}</h2>
      <div className="card list rise">{entries.map(entry => <div key={entry.id} className="entry">
        <button type="button" className="entry-main" onClick={() => onOpen(entry)}>
          <span className="line"><span className="pill">{entry.kind === 'word' ? '查词' : `${shortName[entry.source]}→${shortName[entry.target]}`}</span>
            <span className="clip" lang={htmlLang[entry.source]}>{entry.text}</span></span>
          <span className="clip hint">{summary(entry)}</span>
        </button>
        <time>{new Date(entry.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })}</time>
        <StarButton active={entry.favorite} size={15} className="icon-button small" onClick={() => void onFavorite(entry).then(refresh)} />
      </div>)}</div>
    </Fragment>)}
    {list && !query.trim() && list.total > list.entries.length && <p className="empty">只显示最近 {list.entries.length} 条，更早的可以搜索</p>}
  </>
}

// A leading = + - or @ would run as a formula when the file is opened in a spreadsheet.
const csvCell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? "'" + value : value).replaceAll('"', '""')}"`

async function exportFavorites() {
  const { entries } = await api.allFavorites()
  const rows = [['原文', '原文语言', '读音', ...langs.map(lang => longName[lang])], ...entries.map(entry => [
    entry.kind === 'word' ? entry.result.headword.text : entry.text,
    longName[entry.source],
    entry.kind === 'word' ? reading(entry.source, [entry.result.headword], true) : '',
    ...langs.map(lang => {
      if (entry.kind === 'sentence') return lang === entry.target ? entry.result.translation : ''
      const items = entry.result.translations[lang]
      return items ? [joinItems(items), reading(lang, items, true)].filter(Boolean).join('  ') : ''
    }),
  ])]
  // The byte order mark makes Excel and Numbers read the file as UTF-8.
  const url = URL.createObjectURL(new Blob(['﻿' + rows.map(row => row.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = '抽屉小词典收藏.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export function Favorites({ onOpen, onError, speech, showReading }: Props & { speech: Speech; showReading: boolean }) {
  const { query, setQuery, list } = useEntries('favorites', onError)
  return <>
    <div className="row spread title"><h1>收藏夹 <small>{list?.total}</small></h1>
      <button type="button" className="text-button accent" disabled={!list?.total} onClick={() => exportFavorites().catch(onError)}>导出</button></div>
    <Search label="搜索收藏" value={query} onChange={setQuery} />
    <Empty list={list} query={query} text="还没有收藏" />
    {!!list?.entries.length && <div className="card list rise">{list.entries.map(entry => <div key={entry.id} className="entry favorite">
      <button type="button" className="entry-main" onClick={() => onOpen(entry)}>
        {entry.kind === 'word' ? <>
          <span className="line baseline"><b lang={htmlLang[entry.source]}>{entry.result.headword.text}</b><span className="clip hint">{reading(entry.source, [entry.result.headword], showReading)}</span></span>
          {langs.map(lang => entry.result.translations[lang] && <span key={lang} className="line meaning"><i>{shortName[lang]}</i>
            <span className="clip" lang={htmlLang[lang]}>{joinItems(entry.result.translations[lang]!)}
              {lang !== 'en' && <span className="hint"> {reading(lang, entry.result.translations[lang]!, showReading)}</span>}</span></span>)}
        </> : <>
          <b className="clip" lang={htmlLang[entry.source]}>{entry.text}</b>
          <span className="line meaning"><i>{shortName[entry.target]}</i><span className="clip" lang={htmlLang[entry.target]}>{entry.result.translation}</span></span>
        </>}
      </button>
      <SpeakButton speech={speech} id={`favorite-${entry.id}`} text={spokenSource(entry)} label="朗读" className="icon-button solid" />
    </div>)}</div>}
    <p className="foot">在结果里点星标，就会收到这里</p>
  </>
}
