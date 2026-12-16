import { db, t, l } from '../../js/localization.js'
import { $, handle, icon, btn, options, tr, e } from '../../js/ui.js'
import { tone } from '../../js/audio.js'
import { canvasSheet, pinButton, studio } from './studio.js'
import { settings } from '../../js/settings.js'

const fields = ['hero', 'action', 'place', 'lighting', 'challenge']
const symbols = ['user', 'spark', 'map', 'light', 'edit']
const accents = ['#FF6D31', '#CCB4FF', '#C4F417', '#FFD66B', '#8CD9F9']
const genres = ['any', 'urban', 'fantasy', 'future', 'nature']
const sentence = (rows) => rows.slice(0, 3).map(l).join(' ') + '.'
const valid = (rows) =>
  Array.isArray(rows) &&
  rows.length === fields.length &&
  rows.every((x) => typeof x?.ru === 'string' && typeof x?.en === 'string')

function printPrompt(rows) {
  const ctx = canvasSheet(1200, 1400, 'IDEAS')
  ctx.fillStyle = '#1c1c21'
  ctx.fillRect(54, 131, 1092, 196)
  ctx.fillStyle = '#d0ff25'
  ctx.font = '780 73px Inter,sans-serif'
  ctx.fillText(t('prompt'), 98, 250, 930)
  fields.forEach((key, i) => {
    const y = 390 + i * 188
    ctx.fillStyle = accents[i]
    ctx.beginPath()
    ctx.arc(100, y + 40, 41, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1c1c21'
    ctx.font = 'bold 28px monospace'
    ctx.fillText('0' + (i + 1), 83, y + 49)
    ctx.font = 'bold 24px monospace'
    ctx.fillText(t(key).toUpperCase(), 182, y + 10)
    ctx.font = '650 46px Inter,sans-serif'
    let line = '',
      dy = 70
    for (const word of l(rows[i]).split(' ')) {
      const next = line ? line + ' ' + word : word
      if (line && ctx.measureText(next).width > 945) {
        ctx.fillText(line, 182, y + dy, 945)
        dy += 53
        line = word
      } else line = next
    }
    ctx.fillText(line, 182, y + dy, 945)
    ctx.fillStyle = '#cecece'
    ctx.fillRect(54, y + 156, 1092, 2)
  })
  return ctx.canvas
}
export function mount(root, { state: s }) {
  root.classList.add('lab-tool')
  s.genre ??= 'any'
  s.locks ??= fields.map(() => false)
  const pool = (key) =>
    db.ideas[key].filter((x) => !x.genre || s.genre === 'any' || x.genre === s.genre)
  const pick = (key, old) => {
    const choices = pool(key).filter((el) => el.ru !== old?.ru)
    return choices[Math.floor(Math.random() * choices.length)] || old || pool(key)[0]
  }
  s.rows ??= fields.map((key) => pick(key))
  const bar = studio(root, s, 'ideas', {
    draw,
    valid,
    snapshot: () => s.rows.slice(),
    capture: () => ({ rows: s.rows.slice(), genre: s.genre, locks: s.locks.slice() }),
    rewind: (entry) => Object.assign(s, entry),
    restore: (rows) => {
      s.locks.fill(false)
      s.rows = rows.slice()
      const themes = [...new Set(rows.map((r) => r.genre).filter(Boolean))]
      s.genre = themes.length === 1 ? themes[0] : 'any'
    },
    asPng: () => printPrompt(s.rows),
    asText: () =>
      sentence(s.rows) + '\n\n' + fields.map((key, i) => t(key) + ' — ' + l(s.rows[i])).join('\n'),
    summary: (item) => e(sentence(item)),
  })
  function draw() {
    const locked = s.locks.every(Boolean)
    root.innerHTML = `<div class="studio ideas">
  <div class="idea-head">
    <h2>${t('roulette')}</h2>
    <select name="genre" aria-label="${t('genre')}">${options(genres, s.genre, t)}</select>
    ${bar.history()}
  </div>
  <div class="reels">${fields
    .map(
      (field, i) => `
    <div class="reel" style="--reel:${accents[i]}">
     <div class="reel-icon">${icon(symbols[i], 20)}</div>
     <div class="reel-copy"><small>${t(field)}</small>
      <div class="reel-slot"><div class="reel-tape"><strong>${tr(s.rows[i])}</strong></div></div>
     </div>
     ${btn('refresh', t('reroll') + ' · ' + t(field), 'data-roll="' + i + '" ' + (s.locks[i] ? 'disabled' : ''), 17)}
     ${pinButton(i, s.locks[i])}
    </div>`,
    )
    .join('')}
  </div>
  <div class="spin-row"><button class="btn primary" data-spin>${icon(locked ? 'unlock' : 'dice', 20)}${t(locked ? 'unpinAll' : 'roll')}</button>
  <p class="studio-note">${t('spinTip')}</p></div>
  <span class="sr-only" aria-live="polite">${e(sentence(s.rows))}</span>
  ${bar.footer()}</div>`
  }
  function spin(which = fields.map((_, i) => i), genre = s.genre) {
    const active = which.filter((i) => !s.locks[i])
    if (!active.length) {
      s.genre = genre
      return
    }
    bar.remember()
    s.genre = genre
    const old = s.rows.slice()
    for (const i of active) s.rows[i] = pick(fields[i], s.rows[i])
    draw()
    tone('tick')
    if (document.documentElement.dataset.motion === 'off') return
    const reels = root.querySelectorAll('.reel-tape')
    active.forEach((i, index) => {
      const tape = reels[i]
      if (!tape.animate) return
      // The last frame is the real selected value. No timer can overwrite a later spin.
      const marks = [old[i], ...Array.from({ length: 4 + index }, () => pick(fields[i]))]
      const ghost = document.createElement('div')
      ghost.className = 'reel-ghost'
      ghost.setAttribute('aria-hidden', 'true')
      ghost.innerHTML = marks.map((x) => '<strong>' + tr(x) + '</strong>').join('')
      tape.prepend(ghost)
      const anim = tape.animate(
        [{ transform: 'translateY(' + marks.length * 100 + '%)' }, { transform: 'translateY(0)' }],
        {
          duration: (440 + 95 * index) * (0.5 + (0.7 * settings.effects) / 100),
          easing: 'cubic-bezier(.12,.64,.16,1)',
        },
      )
      anim.onfinish = () => ghost.remove()
    })
  }
  handle(root, '[data-spin]', () => {
    if (s.locks.every(Boolean)) {
      s.locks.fill(false)
      draw()
    } else spin()
    $('[data-spin]', root).focus({ preventScroll: true })
  })
  handle(root, '[data-roll]', (button) => {
    spin([+button.dataset.roll])
    $('[data-roll="' + button.dataset.roll + '"]', root).focus({ preventScroll: true })
  })
  handle(root, '[data-pin]', (button) => {
    const i = +button.dataset.pin
    s.locks[i] = !s.locks[i]
    draw()
    $('[data-pin="' + i + '"]', root).focus({ preventScroll: true })
  })
  handle(
    root,
    '[name=genre]',
    (el) => {
      spin([0, 2], el.value)
    },
    'change',
  )
  draw()
}
