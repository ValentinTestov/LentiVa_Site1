// Store time in milliseconds. Ticks only update the view. Deadlines, not
// interval counts, are authoritative when the event loop is busy.
export const modes = ['clockMode', 'pomodoro', 'quick']
export const defaults = {
  clockMode: { duration: 300 },
  pomodoro: { focus: 25, rest: 5, longRest: 15, cycles: 4, autoNext: true },
  quick: { seconds: 60, passes: 1, shuffle: true },
}
export const clamp = (value, min, max) => Math.max(min, Math.min(max, Math.floor(+value || min)))
export function timeLabel(seconds) {
  const hours = Math.floor(seconds / 3600)
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60]
  if (hours) parts.unshift(hours)
  return parts.map((x) => String(x).padStart(2, '0')).join(':')
}
export function duration(clock) {
  if (clock.mode === 'pomodoro') return clock[clock.phase] * 60000
  return (clock.mode === 'quick' ? clock.seconds : clock.duration) * 1000
}
export function reset(clock) {
  Object.assign(clock, { phase: 'focus', round: 1, completed: 0, index: 0, end: 0, done: false })
  clock.left = duration(clock)
  return clock
}
export function create(mode, saved = {}) {
  const options = { ...defaults[mode] }
  for (const [key, v] of Object.entries(options)) {
    if (typeof v === 'boolean') {
      if (typeof saved?.[key] === 'boolean') options[key] = saved[key]
    } else if (Number.isInteger(saved?.[key]))
      options[key] = clamp(
        saved[key],
        1,
        { duration: 10800, passes: 5, cycles: 12, seconds: 3600 }[key] || 180,
      )
  }
  return reset({ mode, ...options })
}
export function orderOf(count, passes, shuffle) {
  const order = []
  for (let n = 0; n < passes; n++) {
    const indices = Array.from({ length: count }, (_, i) => i)
    if (shuffle) {
      for (let i = count - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        const swap = indices[i]
        indices[i] = indices[j]
        indices[j] = swap
      }
      if (count > 1 && order[order.length - 1] === indices[0]) indices.unshift(indices.pop())
    }
    order.push(...indices)
  }
  return order
}
export function nextPhase(c) {
  return c.phase === 'focus' ? (c.round >= c.cycles ? 'longRest' : 'rest') : 'focus'
}
export function pause(c, now = Date.now()) {
  if (c.end) c.left = Math.max(0, c.end - now)
  c.end = 0
}
export function play(c, now = Date.now()) {
  if (c.done) reset(c)
  c.end = now + c.left
}
export function advance(c, expired = false) {
  const deadline = c.end
  if (c.mode === 'pomodoro') {
    const next = nextPhase(c)
    if (c.phase === 'focus' && expired) c.completed++
    if (next === 'focus') c.round = c.phase === 'longRest' ? 1 : c.round + 1
    c.phase = next
  } else if (c.mode === 'quick' && c.index < c.order.length - 1) c.index++
  else {
    c.left = 0
    c.done = true
    c.end = 0
    return
  }
  c.left = duration(c)
  c.end =
    deadline && (c.mode === 'quick' || c.autoNext || !expired)
      ? (expired ? deadline : Date.now()) + c.left
      : 0
}
export function tick(c, now = Date.now()) {
  let changed = false
  while (c.end && c.end <= now) {
    advance(c, true)
    changed = true
  }
  if (c.end) c.left = c.end - now
  return changed
}
