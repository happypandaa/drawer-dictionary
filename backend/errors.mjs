/** An error whose message is written for the person using the app and is safe to show. */
export class AppError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

/** Turn a failed provider response into a message. The provider's own body is never shown or logged. */
export function providerError(service, status) {
  if (status === 401 || status === 403) {
    return new AppError(502, 'KEY_REJECTED', `${service} 没有接受这个 Key（HTTP ${status}），请在小抽屉的应用配置里检查。`)
  }
  if (status === 402) return new AppError(502, 'NO_BALANCE', `${service} 账户余额不足（HTTP 402）。`)
  if (status === 429) return new AppError(502, 'RATE_LIMITED', `${service} 请求太频繁，请稍等几秒再试。`)
  return new AppError(502, 'PROVIDER_ERROR', `${service} 暂时不可用（HTTP ${status}），请稍后再试。`)
}

/** Run one provider call with a time limit, and stop it when the page gives up. */
export async function callProvider(service, seconds, clientSignal, run) {
  const timeout = AbortSignal.timeout(seconds * 1000)
  try {
    return await run(AbortSignal.any([timeout, clientSignal]))
  } catch (error) {
    if (error instanceof AppError) throw error
    if (clientSignal.aborted) throw new AppError(499, 'CANCELLED', '已取消。')
    if (timeout.aborted) throw new AppError(504, 'TIMEOUT', `${service} 超过 ${seconds} 秒没有完成，请重试。`)
    console.error(`${service} 连接失败：`, error.cause?.code ?? error.name)
    throw new AppError(502, 'NETWORK', `连不上 ${service}，请检查网络。`)
  }
}
