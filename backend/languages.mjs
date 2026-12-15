export const languages = { zh: '中文', en: '英语', ja: '日语', ko: '韩语' }
export const codes = Object.keys(languages)

/** Language that the script alone proves, or null when only a reader can tell (Chinese characters may be Japanese). */
export function detectByScript(text) {
  if (/[぀-ヿㇰ-ㇿｦ-ﾝ]/.test(text)) return 'ja'
  if (/[ᄀ-ᇿ㄰-㆏가-힯]/.test(text)) return 'ko'
  if (/[㐀-鿿]/.test(text)) return null
  return /[a-z]/i.test(text) ? 'en' : null
}

/** Text that cannot be one dictionary entry. Anything shorter is left for the model to classify. */
export function isClearlySentence(text) {
  return text.length > 40 || /[。！？!?\n；;，,]/.test(text) || text.split(/\s+/).length > 5
}
