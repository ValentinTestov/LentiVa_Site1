// The practice journal only contains elapsed time and achievement records.
// The guest store can later be replaced without changing the timer or the PDF.
export const hour = 3600000
export const target = (level) => level.hours * hour
export const practiceKey = 'posePractice.v1'

// Anchor a monotonic clock to a common origin so two tabs can compare intervals.
export const practiceNow = () => Math.floor(performance.timeOrigin + performance.now())

export function consumePose(c, now) {
  if (c.mode !== 'quick' || !c.end || c.done) return 0
  const used = Math.max(0, c.left - Math.max(0, c.end - now))
  c.left -= used
  if (!c.left) c.end = 0
  return used
}

function dayOf(timestamp) {
  const date = new Date(timestamp)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
}

export function progressOf(raw, levels) {
  const ms = Number.isSafeInteger(raw?.ms) && raw.ms >= 0 ? raw.ms : 0
  const through = Number.isSafeInteger(raw?.through) && raw.through > 0 ? raw.through : 0
  const earned = {}
  for (const level of levels) {
    const mark = raw?.earned?.[level.id]
    if (
      ms >= target(level) &&
      typeof mark?.day === 'string' &&
      /^\d{4}-\d\d-\d\d$/.test(mark.day) &&
      typeof mark?.number === 'string' &&
      /^[0-9A-F]{8}$/.test(mark.number)
    ) {
      earned[level.id] = { day: mark.day, number: mark.number }
    }
  }
  return { ms, through, earned }
}

function serial() {
  return crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0').toUpperCase()
}

export function recordInterval(progress, elapsed, until, levels, makeNumber = serial) {
  // Count overlapping active intervals from two tabs only once.
  const credited = Math.max(0, Math.min(elapsed, until - progress.through))
  const awards = []
  if (credited) {
    progress.ms += credited
    progress.through = until
    for (const level of levels) {
      if (progress.ms >= target(level) && !progress.earned[level.id]) {
        progress.earned[level.id] = {
          day: dayOf(until - Math.min(credited, progress.ms - target(level))),
          number: makeNumber(),
        }
        awards.push(level)
      }
    }
  }
  return { credited, awards }
}

export function createJournal(levels, read, store) {
  let memory,
    unsaved = false
  function get() {
    return progressOf(unsaved ? memory : read(practiceKey, null), levels)
  }
  function record(elapsed, until) {
    const progress = get()
    const result = recordInterval(progress, elapsed, until, levels)
    if (result.credited || unsaved) {
      memory = progress
      unsaved = !store(practiceKey, progress)
    }
    return result
  }
  return {
    get,
    record,
    get unsaved() {
      return unsaved
    },
  }
}
