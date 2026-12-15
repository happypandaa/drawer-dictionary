import { createServer } from 'node:http'
import { createInterface } from 'node:readline'
import { AppError } from './errors.mjs'
import { codes } from './languages.mjs'
import { isSpeed, speak } from './speech.mjs'
import { listLimit, openStore, retentionChoices } from './store.mjs'
import { maxTextLength, translate } from './translate.mjs'

const maxBodyBytes = 16 * 1024
let identity
let store
let server
let stopping = false

// stdout carries platform control messages only. Everything else goes to stderr.
function sendControl(type, fields = {}) {
  process.stdout.write(JSON.stringify({ type, protocolVersion: 1, instanceId: identity.instanceId, ...fields }) + '\n')
}

function send(res, status, type, body) {
  if (res.destroyed || res.writableEnded) return
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' })
  res.end(body)
}
const reply = (res, status, body) => send(res, status, 'application/json; charset=utf-8', JSON.stringify(body))
const invalid = message => new AppError(400, 'INVALID', message)

async function readBody(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') throw invalid('请求必须是 JSON。')
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBodyBytes) throw invalid('内容太长。')
    chunks.push(chunk)
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (body && typeof body === 'object') return body
  } catch {}
  throw invalid('请求内容无效。')
}

function readText(value) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (!text) throw invalid('请先输入文字。')
  if (text.length > maxTextLength) throw invalid(`一次最多 ${maxTextLength} 字，请分段。`)
  return text
}

const routes = {
  'GET /api/status': () => ({
    deepseek: Boolean(process.env.DEEPSEEK_API_KEY?.trim()),
    fish: Boolean(process.env.FISH_API_KEY?.trim()),
    retentionDays: store.getRetention(),
  }),
  'POST /api/translate': async ({ body, signal }) => {
    const text = readText(body.text)
    if (!codes.includes(body.target) || (body.source !== null && !codes.includes(body.source))) throw invalid('语言选项无效。')
    if (body.source === body.target) throw invalid('原文和译文是同一种语言，请换一个目标语言。')
    const reply = await translate({ text, source: body.source, target: body.target }, signal)
    return { entry: store.save(text, reply) }
  },
  'GET /api/history': ({ query }) => {
    const limit = Number(query.get('limit') ?? listLimit)
    if (!Number.isInteger(limit) || limit < 1 || limit > listLimit) throw invalid('数量无效。')
    return store.list('history', query.get('q') ?? '', limit)
  },
  'GET /api/favorites': ({ query }) => store.list('favorites', query.get('q') ?? ''),
  'GET /api/favorites/all': () => ({ entries: store.allFavorites() }),
  'POST /api/favorite': ({ body }) => {
    if (!Number.isSafeInteger(body.id) || typeof body.favorite !== 'boolean') throw invalid('收藏请求无效。')
    const entry = store.setFavorite(body.id, body.favorite)
    if (!entry) throw new AppError(404, 'NOT_FOUND', '这条记录已经被清除，请重新翻译后再收藏。')
    return { entry }
  },
  'POST /api/history/clear': () => {
    store.clearHistory()
    return { ok: true }
  },
  'POST /api/retention': ({ body }) => {
    if (!retentionChoices.includes(body.days)) throw invalid('保留时间无效。')
    store.setRetention(body.days)
    return { retentionDays: store.getRetention() }
  },
}

async function handle(req, res) {
  if (req.headers.authorization !== 'Bearer ' + identity.token) return reply(res, 401, { error: '应用会话无效。' })
  const url = new URL(req.url, 'http://localhost')
  if (req.method === 'GET' && url.pathname === '/_platform/health') {
    return reply(res, 200, { protocolVersion: 1, instanceId: identity.instanceId, status: 'ok' })
  }
  if (stopping) throw new AppError(503, 'STOPPING', '应用正在关闭。')

  const name = `${req.method} ${url.pathname}`
  const isSpeech = name === 'POST /api/speech'
  const route = Object.hasOwn(routes, name) ? routes[name] : null
  if (!route && !isSpeech) throw new AppError(404, 'NOT_FOUND', '找不到这个接口。')

  const body = req.method === 'POST' ? await readBody(req) : null
  const closed = new AbortController()
  res.on('close', () => { if (!res.writableEnded) closed.abort() })
  if (isSpeech) {
    const text = readText(body.text)
    if (!isSpeed(body.speed)) throw invalid('语速选项无效。')
    return send(res, 200, 'audio/mpeg', await speak(text, body.speed, closed.signal))
  }
  reply(res, 200, await route({ body, query: url.searchParams, signal: closed.signal }))
}

function initialize(message) {
  if (identity || message.protocolVersion !== 1 || !message.instanceId || !message.token) throw new Error('平台初始化消息无效')
  identity = { instanceId: message.instanceId, token: message.token }
  store = openStore()
  server = createServer((req, res) => {
    handle(req, res).catch(error => {
      if (error instanceof AppError) return reply(res, error.status, { error: error.message, code: error.code })
      console.error('请求失败：', error.code ?? error.name)
      reply(res, 500, { error: '应用内部出错，请查看应用日志。', code: 'INTERNAL' })
    })
  })
  server.on('error', error => {
    console.error('监听失败：', error.code)
    process.exit(1)
  })
  const host = process.env.APP_HOST
  server.listen(Number(process.env.APP_PORT), host, () => sendControl('ready', { host, port: server.address().port }))
}

function shutdown() {
  if (stopping) return
  stopping = true
  const exit = () => {
    store?.close()
    process.exit(0)
  }
  if (!server?.listening) return exit()
  server.close(exit)
  server.closeIdleConnections()
  // The platform allows 5 seconds. Requests still waiting on a provider are dropped; nothing is half-saved.
  setTimeout(exit, 2500).unref()
}

const control = createInterface({ input: process.stdin })
control.on('line', line => {
  try {
    const message = JSON.parse(line)
    if (message.type === 'initialize') return initialize(message)
    if (!identity || message.instanceId !== identity.instanceId || message.protocolVersion !== 1) return
    if (message.type === 'ping') sendControl('pong', { requestId: message.requestId })
    if (message.type === 'shutdown') {
      sendControl('stopping', { requestId: message.requestId })
      shutdown()
    }
  } catch (error) {
    console.error('后台启动或控制消息出错：', error.code ?? error.message)
    process.exit(1)
  }
})
control.on('close', shutdown)
