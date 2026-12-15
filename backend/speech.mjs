import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rename, rm, stat, utimes, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { AppError, callProvider, providerError } from './errors.mjs'

const endpoint = 'https://api.fish.audio/v1/tts'
// The free tier. Fish falls back to the paid s3-pro when this header is missing or misspelled.
const model = 's3-pro-free'
const service = 'Fish Audio'
const speeds = { slow: 0.8, normal: 1, fast: 1.25 }
const maxCachedFiles = 200

const cacheDir = () => join(process.env.APP_CACHE_DIR, 'speech')

async function trimCache() {
  const files = await Promise.all((await readdir(cacheDir())).map(async name => {
    const path = join(cacheDir(), name)
    return { path, usedAt: (await stat(path)).mtimeMs }
  }))
  files.sort((a, b) => b.usedAt - a.usedAt)
  await Promise.all(files.slice(maxCachedFiles).map(file => rm(file.path, { force: true })))
}

async function saveToCache(path, audio) {
  try {
    await mkdir(cacheDir(), { recursive: true })
    const partial = `${path}.${process.hrtime.bigint()}.part`
    await writeFile(partial, audio)
    await rename(partial, path)
    await trimCache()
  } catch (error) {
    console.error('朗读缓存没有写入：', error.code ?? error.name)
  }
}

export const isSpeed = value => Object.hasOwn(speeds, value)

/** Returns MP3 bytes. The same text at the same speed is only requested once while it stays cached. */
export async function speak(text, speed, clientSignal) {
  const path = join(cacheDir(), createHash('sha256').update(JSON.stringify([model, speed, text])).digest('hex') + '.mp3')
  const cached = await readFile(path).catch(() => null)
  if (cached) {
    const now = new Date()
    await utimes(path, now, now).catch(() => {})
    return cached
  }
  const key = process.env.FISH_API_KEY?.trim()
  if (!key) throw new AppError(400, 'FISH_KEY_MISSING', '朗读需要 Fish Audio Key（选填），现在还没有填写。翻译不受影响。')
  const audio = await callProvider(service, 60, clientSignal, async signal => {
    const response = await fetch(endpoint, {
      method: 'POST',
      redirect: 'error',
      signal,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', model },
      body: JSON.stringify({ text, format: 'mp3', mp3_bitrate: 64, prosody: { speed: speeds[speed] } }),
    })
    if (!response.ok) {
      await response.body?.cancel()
      throw providerError(service, response.status)
    }
    return Buffer.from(await response.arrayBuffer())
  })
  if (!audio.length) throw new AppError(502, 'BAD_REPLY', 'Fish Audio 没有返回声音，请再试一次。')
  await saveToCache(path, audio)
  return audio
}
