import type { Entry, Item, Lang } from './api'

export const langs: Lang[] = ['zh', 'en', 'ja', 'ko']
export const longName: Record<Lang, string> = { zh: '中文', en: '英语', ja: '日语', ko: '韩语' }
export const shortName: Record<Lang, string> = { zh: '中', en: '英', ja: '日', ko: '韩' }
export const htmlLang: Record<Lang, string> = { zh: 'zh-CN', en: 'en', ja: 'ja', ko: 'ko' }

/** A quick guess for the label while typing. The backend makes the real decision. */
export function guessLang(text: string): Lang | null {
  if (/[぀-ヿㇰ-ㇿｦ-ﾝ]/.test(text)) return 'ja'
  if (/[ᄀ-ᇿ㄰-㆏가-힯]/.test(text)) return 'ko'
  if (/[㐀-鿿]/.test(text)) return 'zh'
  return /[a-z]/i.test(text) ? 'en' : null
}

export const keyHelp = '在熊猫小抽屉主窗口点这个应用的「更多操作」→「查看详情」，在「应用配置」一行点「修改」。填好保存后，重新加载应用生效。'

export const joinItems = (items: Item[]) => items.map(item => item.text).join(' · ')

export function reading(lang: Lang, items: Item[], showReading: boolean) {
  const forms = lang === 'ja' || lang === 'ko' ? (showReading ? items : []) : items
  return forms.map(item => [item.kana !== item.text && item.kana, item.roman].filter(Boolean).join(' · ')).filter(Boolean).join(lang === 'ja' ? ' ／ ' : ' · ')
}

/** Kana is spoken instead of kanji, because a lone 約束 gives the voice no hint that it is Japanese. */
export const spokenItems = (items: Item[]) => items.map(item => item.kana || item.text).join(', ')

export const spokenSource = (entry: Entry) => (entry.kind === 'word' ? spokenItems([entry.result.headword]) : entry.text)

export const summary = (entry: Entry) => (entry.kind === 'sentence'
  ? entry.result.translation
  : langs.flatMap(lang => entry.result.translations[lang]?.[0]?.text ?? []).join(' · '))
