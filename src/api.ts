export type Lang = 'zh' | 'en' | 'ja' | 'ko'
export interface Item { text: string; kana: string; roman: string }
export interface WordResult {
  headword: Item
  senses: { pos: string; def: string }[]
  translations: Partial<Record<Lang, Item[]>>
  example: { text: string; translations: Partial<Record<Lang, string>> } | null
}
export type KeyWord = Item & { meaning: string }
/** words is missing from sentences saved before version 0.2. */
export interface SentenceResult { translation: string; segments: { t: string; r: string }[]; roman: string; words?: KeyWord[] }
interface EntryBase { id: number; text: string; source: Lang; target: Lang; createdAt: number; favorite: boolean }
export type WordEntry = EntryBase & { kind: 'word'; result: WordResult }
export type SentenceEntry = EntryBase & { kind: 'sentence'; result: SentenceResult }
export type Entry = WordEntry | SentenceEntry
export interface Status { deepseek: boolean; fish: boolean; retentionDays: number }
export interface EntryList { total: number; entries: Entry[] }

export class ApiError extends Error {
  code: string
  constructor(message: string, code: string) {
    super(message)
    this.code = code
  }
}

async function request(path: string, body?: unknown, signal?: AbortSignal) {
  let response: Response
  try {
    response = await fetch(path, body === undefined ? { signal } : {
      method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError('连不上应用后台，请点窗口上的「重新加载」。', 'OFFLINE')
  }
  if (response.ok) return response
  const detail = await response.json().catch(() => null)
  throw new ApiError(typeof detail?.error === 'string' ? detail.error : `应用后台出错（HTTP ${response.status}）。`, detail?.code ?? 'UNKNOWN')
}
const json = async <T>(path: string, body?: unknown, signal?: AbortSignal) => (await request(path, body, signal)).json() as Promise<T>

export const api = {
  status: () => json<Status>('/api/status'),
  translate: (text: string, source: Lang | null, target: Lang, signal: AbortSignal) =>
    json<{ entry: Entry }>('/api/translate', { text, source, target }, signal),
  list: (which: 'history' | 'favorites', query: string, signal: AbortSignal) =>
    json<EntryList>(`/api/${which}?q=${encodeURIComponent(query)}`, undefined, signal),
  recent: (count: number, signal: AbortSignal) => json<EntryList>(`/api/history?limit=${count}`, undefined, signal),
  allFavorites: () => json<{ entries: Entry[] }>('/api/favorites/all'),
  setFavorite: (id: number, favorite: boolean) => json<{ entry: Entry }>('/api/favorite', { id, favorite }),
  clearHistory: () => json('/api/history/clear', {}),
  setRetention: (days: number) => json<{ retentionDays: number }>('/api/retention', { days }),
  speech: async (text: string, speed: string, signal: AbortSignal) => (await request('/api/speech', { text, speed }, signal)).blob(),
}

export const errorText = (error: unknown) => (error instanceof Error ? error.message : '出错了，请重试。')
