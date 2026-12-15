import { useEffect, useState } from 'react'
import type { Entry, Lang, SentenceEntry, WordEntry } from './api'
import { SpeakButton, StarButton } from './controls'
import { Icon } from './icons'
import { htmlLang, joinItems, langs, longName, reading, shortName, spokenItems } from './language'
import type { Speech } from './useSpeech'

const stagger = (index: number) => ({ animationDelay: `${index * 0.08}s` })

interface Props<T extends Entry> { entry: T; speech: Speech; showReading: boolean; onFavorite: () => void }

export function Sentence({ entry, speech, showReading, onFavorite, onError, onLookUp }: Props<SentenceEntry> & { onError: (error: unknown) => void; onLookUp: (word: string, lang: Lang, index: number) => void }) {
  const { translation, segments, roman, words = [] } = entry.result
  const wordLang = entry.target === 'zh' ? entry.source : entry.target
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1300)
    return () => clearTimeout(timer)
  }, [copied])
  const copy = () => navigator.clipboard.writeText(translation)
    .then(() => setCopied(true), () => onError(new Error('没能复制，请选中译文后按 ⌘C。')))
  const ruby = showReading && segments.length > 0

  return <><section className="card result rise" aria-label="翻译结果">
    <div className="row spread"><span className="tag">{longName[entry.target]}</span><span className="hint">AI 翻译</span></div>
    <div className="reveal">
    <p className={ruby ? 'translation with-ruby' : 'translation'} lang={htmlLang[entry.target]}>
      {ruby ? segments.map((part, index) => (part.r ? <ruby key={index}>{part.t}<rt>{part.r}</rt></ruby> : part.t)) : translation}
    </p>
    {showReading && roman && <p className="roman">{roman}</p>}
    </div>
    <div className="row actions">
      <SpeakButton speech={speech} id="target" text={translation} label="朗读译文" className="chip" size={14} caption="朗读" />
      <button type="button" className={copied ? 'chip on' : 'chip'} onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? '已复制' : '复制'}</button>
      <StarButton active={entry.favorite} onClick={onFavorite} size={14} className="chip" caption />
    </div>
  </section>
  {words.length > 0 && <section className="more" aria-label="句子里的词">
    <h2>句子里的词 · 点一下看释义</h2>
    <div className="words">{words.map((word, index) => <button key={index} type="button" className="tile rise" style={stagger(index + 1.25)} onClick={() => onLookUp(word.text, wordLang, index)}>
      <b lang={htmlLang[wordLang]}>{word.text}</b>
      <span className="hint">{reading(wordLang, [word], showReading)}</span>
      <span>{word.meaning}</span>
    </button>)}</div>
  </section>}</>
}

export function Word({ entry, speech, showReading, onFavorite, target }: Props<WordEntry> & { target: Lang }) {
  const { headword, senses, translations, example } = entry.result
  const others = langs.filter(lang => translations[lang]).sort((a, b) => Number(b === target) - Number(a === target))
  return <>
    <section className="card rise" aria-label="词典释义">
      <div className="row spread">
        <div className="headword reveal">
          <h1 lang={htmlLang[entry.source]}>{headword.text}</h1>
          <span className="reading">{reading(entry.source, [headword], showReading)}</span>
          <SpeakButton speech={speech} id="headword" text={spokenItems([headword])} label={`朗读${longName[entry.source]}`} className="icon-button accent" />
        </div>
        <StarButton active={entry.favorite} onClick={onFavorite} />
      </div>
      {senses.map((sense, index) => <p key={index} className="sense">{sense.pos && <span className="tag">{sense.pos}</span>}{sense.def}</p>)}
    </section>
    <section className="card list rise" style={stagger(1)} aria-label="其他语言">
      {others.map(lang => {
        const items = translations[lang]!
        const sound = reading(lang, items, showReading)
        return <div key={lang} className="word-row">
          <span className="lang">{shortName[lang]}</span>
          <div className="grow">
            <div className="word" lang={htmlLang[lang]}>{joinItems(items)}</div>
            {sound && <div className="hint">{sound}</div>}
          </div>
          <SpeakButton speech={speech} id={`word-${lang}`} text={spokenItems(items)} label={`朗读${longName[lang]}`} className="icon-button solid" />
        </div>
      })}
    </section>
    {example && <section className="card example rise" style={stagger(2)} aria-label="例句">
      <div className="row spread">
        <span className="tag">例句</span>
        <SpeakButton speech={speech} id="example" text={example.text} label="朗读例句" className="icon-button small accent" size={14} />
      </div>
      <p lang={htmlLang[entry.source]}>{example.text}</p>
      {others.map(lang => example.translations[lang] && <p key={lang} className="example-line" lang={htmlLang[lang]}>{example.translations[lang]}</p>)}
    </section>}
  </>
}
