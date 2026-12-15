import type { ReactNode } from 'react'
import { api, type Status } from './api'
import { Segmented, Switch } from './controls'
import { Icon } from './icons'
import { keyHelp, langs, shortName } from './language'
import type { Prefs } from './prefs'

const retentionNames: Record<number, string> = { 7: '7 天', 30: '30 天', 90: '90 天', 0: '一直保留' }

function Row({ name, note, children }: { name: string; note?: string; children: ReactNode }) {
  return <div className="setting"><div><span>{name}</span>{note && <small>{note}</small>}</div>{children}</div>
}

const KeyState = ({ ready }: { ready: boolean }) => <span className={ready ? 'key-state ready' : 'key-state'}>{ready ? 'Key 已填写' : '未填写'}</span>

export function Settings({ prefs, setPrefs, status, setStatus, onError, onCleared }: {
  prefs: Prefs; setPrefs: (change: Partial<Prefs>) => void
  status?: Status; setStatus: (status: Status) => void; onError: (error: unknown) => void; onCleared: () => void
}) {
  const changeRetention = async (days: number) => {
    if (!status) return
    const shorter = days !== 0 && (status.retentionDays === 0 || days < status.retentionDays)
    if (shorter && !confirm(`改为保留 ${days} 天后，更早的历史记录会立刻删除，收藏会保留。继续吗？`)) return
    try { setStatus({ ...status, ...await api.setRetention(days) }) } catch (error) { onError(error) }
  }
  const clear = async () => {
    if (!confirm('清空全部历史记录？收藏夹里的内容会保留。')) return
    try { await api.clearHistory(); onCleared() } catch (error) { onError(error) }
  }
  return <>
    <h2>翻译</h2>
    <div className="card list rise">
      <Row name="默认目标语言"><Segmented label="默认目标语言" value={prefs.target} options={langs.map(lang => [lang, shortName[lang]] as const)} onChange={target => setPrefs({ target })} /></Row>
      <Row name="自动识别原文语种"><Switch label="自动识别原文语种" checked={prefs.autoDetect} onChange={autoDetect => setPrefs({ autoDetect })} /></Row>
      <Row name="显示读音" note="日语假名、韩语罗马音"><Switch label="显示读音" checked={prefs.showReading} onChange={showReading => setPrefs({ showReading })} /></Row>
    </div>
    <h2>外观与朗读</h2>
    <div className="card list rise">
      <Row name="主题"><Segmented label="主题" value={prefs.theme} options={[['system', '跟随系统'], ['light', '浅色'], ['dark', '深色']]} onChange={theme => setPrefs({ theme })} /></Row>
      <Row name="朗读语速"><Segmented label="朗读语速" value={prefs.speed} options={[['slow', '慢'], ['normal', '正常'], ['fast', '快']]} onChange={speed => setPrefs({ speed })} /></Row>
    </div>
    <h2>AI 服务</h2>
    <div className="card list rise">
      <Row name="DeepSeek" note="必填，用于翻译和词典">{status && <KeyState ready={status.deepseek} />}</Row>
      <Row name="Fish Audio" note="选填，用于朗读（免费模型）">{status && <KeyState ready={status.fish} />}</Row>
    </div>
    <p className="help">{keyHelp}</p>
    <h2>历史记录</h2>
    <div className="card list rise">
      <Row name="保留时间"><div className="row">
        <label className="select boxed"><select aria-label="保留时间" value={status?.retentionDays ?? 30} disabled={!status} onChange={event => void changeRetention(Number(event.target.value))}>
          {[7, 30, 90, 0].map(days => <option key={days} value={days}>{retentionNames[days]}</option>)}
        </select><Icon name="down" size={12} /></label>
        <button type="button" className="plain-button" onClick={clear}>清除</button>
      </div></Row>
    </div>
    <p className="foot">抽屉小词典 v0.2 · 中英日韩互译</p>
  </>
}
