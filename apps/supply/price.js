export const fees = ['portrait', 'half', 'full', 'sketch', 'color', 'detail', 'plain', 'scene']
export function money(amount, currency, lang) {
  if (!Number.isFinite(amount) || amount < 0) return ''
  try {
    return new Intl.NumberFormat(lang, {
      style: 'currency',
      currency: currency || 'RUB',
      maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return ''
  }
}
// Price per character = size + rendering fee. Background is paid once.
export function estimate(rates, order) {
  const { format, style, bg } = order
  const count = Number(order.count)
  if (!Number.isSafeInteger(count) || count < 1) return null
  const line = [rates?.[format], rates?.[style], bg === 'none' ? 0 : rates?.[bg]]
  if (!line.every((n) => Number.isFinite(n) && n >= 0)) return null
  return (line[0] + line[1]) * count + line[2]
}
