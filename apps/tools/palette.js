import { t } from '../../js/localization.js'
import { $, btn, copy, handle, icon, notify, options } from '../../js/ui.js'
import { studio, canvasSheet, localImage, pinButton } from './studio.js'
import {
  validHex,
  rgbOf,
  formatColor,
  contrast,
  bestPair,
  onColor,
  harmonize,
  schemes,
  moods,
  extract,
} from './colors.js'
import { tone } from '../../js/audio.js'

function sheet(colors) {
  const width = 1260,
    ctx = canvasSheet(width, 750, 'PALETTE')
  const step = (width - 108) / colors.length
  colors.forEach((c, i) => {
    const left = 54 + i * step
    ctx.fillStyle = c
    ctx.fillRect(Math.floor(left), 134, Math.ceil(step), 452)
    ctx.fillStyle = onColor(c)
    ctx.font = '600 24px monospace'
    ctx.fillText('0' + (i + 1), left + 17, 177)
    ctx.fillStyle = '#141418'
    ctx.font = '700 27px monospace'
    ctx.fillText(c, left + 2, 646, step - 7)
    ctx.font = '500 17px monospace'
    ctx.fillText(rgbOf(c).join(' / '), left + 2, 682, step - 10)
  })
  return ctx.canvas
}
export function mount(root, { state: s }) {
  if (!s.colors) {
    Object.assign(s, {
      colors: ['#202037', '#7754E8', '#FE6035', '#D4F951', '#FFF2DB'],
      locks: Array(5).fill(false),
      scheme: 'mixed',
      mood: 'balanced',
      format: 'HEX',
      pair: [0, 4],
    })
  }
  root.classList.add('lab-tool')
  const snapshot = () => s.colors.slice()
  function restore(colors) {
    s.colors = colors.slice()
    s.locks = colors.map(() => false)
    s.pair = bestPair(colors)
    s.edit = null
  }
  const bar = studio(root, s, 'palette', {
    snapshot,
    restore,
    draw,
    capture: () => ({
      colors: snapshot(),
      locks: s.locks.slice(),
      pair: s.pair.slice(),
      scheme: s.scheme,
      mood: s.mood,
    }),
    rewind: (entry) => Object.assign(s, entry, { edit: null }),
    asPng: () => sheet(s.colors),
    valid: (x) => Array.isArray(x) && x.length >= 3 && x.length <= 8 && x.every(validHex),
    asCss: () =>
      ':root {\n' +
      s.colors.map((c, i) => '  --color-' + (i + 1) + ': ' + c + ';').join('\n') +
      '\n}\n',
    asText: () => s.colors.map((c) => formatColor(c, s.format)).join('\n'),
    summary: (colors) =>
      '<span class="mini-palette">' +
      colors.map((c) => '<i style="background:' + c + '"></i>').join('') +
      '</span>',
  })
  function swatch(c, i) {
    return `<div class="swatch" style="--paint:${c};--type:${onColor(c)}">
    <div class="swatch-tools"><span>0${i + 1}</span>${pinButton(i, s.locks[i])}</div>
    <button class="color-value ${s.format === 'HEX' ? '' : 'numeric'}" data-color="${c}" title="${t('copy')} · ${formatColor(c, s.format)}"><span>${formatColor(c, s.format).replace('(', '(<wbr>')}</span></button>
    ${btn('edit', t('editSwatch') + ' ' + c, 'data-edit-color="' + i + '" aria-pressed="' + (s.edit === i) + '"', 16)}
   </div>`
  }
  function contrastPanel() {
    const [a, b] = s.pair,
      ink = s.colors[a],
      bg = s.colors[b],
      ratio = contrast(ink, bg)
    const grade = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : t('fails')
    const large = ratio >= 4.5 ? 'AAA' : ratio >= 3 ? 'AA' : t('fails')
    const select = (key, i) =>
      `<label>${t(key)}<select name="${key}">${options(
        s.colors.map((_, j) => j),
        i,
        (j) => s.colors[j],
      )}</select></label>`
    return `<div class="proof" style="background:${bg};color:${ink}">Aa</div>
   <div class="proof-info"><strong>${(Math.floor(ratio * 100) / 100).toFixed(2)}:1</strong><span>WCAG 2.2</span>
    <small>${t('normalText')} · ${grade}<br>${t('largeText')} · ${large}</small></div>
   <div class="proof-pair">${select('ink', a)}${select('surface', b)}</div>`
  }
  function editor() {
    if (s.edit == null) return ''
    const c = s.colors[s.edit]
    return `<form class="color-editor">
    <input aria-label="${t('editSwatch')}" name="picker" type="color" value="${c}">
    <input name="hex" aria-label="HEX" spellcheck="false" maxlength="7" value="${c}">
    ${btn('check', t('change'), 'data-apply')}
    <div>${['RGB', 'HSL'].map((fmt) => `<button type="button" data-fmt="${fmt}">${formatColor(c, fmt)} ${icon('copy', 14)}</button>`).join('')}</div>
    ${btn('close', t('close'), 'data-hide-editor')}
   </form>`
  }
  function draw() {
    root.innerHTML = `<div class="studio">
   <div class="studio-head">
    <label>${t('scheme')}<select name="scheme">${options(Object.keys(schemes), s.scheme, t)}</select></label>
    <label>${t('mood')}<select name="mood">${options(Object.keys(moods), s.mood, t)}</select></label>
    <label>${t('quantity')}<select name="quantity">${options([3, 4, 5, 6, 7, 8], s.colors.length)}</select></label>
    ${bar.history()}
   </div>
   <div class="colors ${s.gray ? 'gray' : ''}" style="--n:${s.colors.length}">${s.colors.map(swatch).join('')}</div>
   ${editor()}
   <div class="generate-row">
   <button class="btn primary" data-new>${icon('shuffle', 17)}${t(s.locks.every(Boolean) ? 'unpinAll' : 'random')}</button>
   <button class="btn soft" data-photo>${icon('image', 18)}${t('fromPhoto')}</button>
   <input type="file" accept="image/*" hidden>
   <button class="icon-btn" title="${t('gray')}" aria-label="${t('gray')}" aria-pressed="${!!s.gray}" data-gray>${icon('contrast', 18)}</button>
   <i class="spacer"></i>
   <select name="notation" aria-label="HEX / RGB / HSL">${options(['HEX', 'RGB', 'HSL'], s.format)}</select>
   </div>
   <p class="studio-note">${t('editHint')}</p>
   <section class="color-proof" aria-label="${t('ratio')}">${contrastPanel()}</section>
   ${bar.footer()}</div>`
    const hex = $('[name=hex]', root)
    if (hex) {
      $('.color-editor', root).onsubmit = (ev) => {
        ev.preventDefault()
        applyEdit()
      }
      $('[name=picker]', root).oninput = (ev) => {
        hex.value = ev.target.value.toUpperCase()
        previewEdit()
      }
      hex.oninput = previewEdit
      hex.onkeydown = (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault()
          applyEdit()
        }
      }
    }
  }
  function edited() {
    const v = $('[name=hex]', root).value.trim().replace(/^#/, '').toUpperCase()
    return '#' + (v.length === 3 ? [...v].map((k) => k + k).join('') : v)
  }
  function previewEdit() {
    const c = edited()
    if (!validHex(c)) return
    $('[name=picker]', root).value = c
    const swatch = root.querySelectorAll('.swatch')[s.edit]
    swatch.style.setProperty('--paint', c)
    swatch.style.setProperty('--type', onColor(c))
    const label = $('[data-color]', swatch)
    label.dataset.color = c
    label.title = t('copy') + ' · ' + formatColor(c, s.format)
    $('span', label).innerHTML = formatColor(c, s.format).replace('(', '(<wbr>')
    for (const el of root.querySelectorAll('[data-fmt]'))
      el.firstChild.textContent = formatColor(c, el.dataset.fmt) + ' '
  }
  function applyEdit() {
    const c = edited()
    if (!validHex(c)) {
      notify(t('badHex'))
      return
    }
    bar.remember()
    s.colors[s.edit] = c
    s.locks[s.edit] = true
    s.edit = null
    draw()
  }
  function generate(change) {
    if (s.locks.every(Boolean)) {
      s.locks.fill(false)
      draw()
      return
    }
    bar.remember()
    if (change) s[change.name] = change.value
    s.colors = harmonize(s.colors, s.locks, s.scheme, s.mood)
    s.edit = null
    draw()
    tone('tick')
  }
  handle(root, '[data-new]', () => {
    generate()
    $('[data-new]', root).focus({ preventScroll: true })
  })
  handle(root, '[data-color]', (el) => copy(formatColor(el.dataset.color, s.format)))
  handle(root, '[data-fmt]', (el) => {
    if (validHex(edited())) copy(formatColor(edited(), el.dataset.fmt))
  })
  handle(root, '[data-pin]', (el) => {
    const i = +el.dataset.pin
    s.locks[i] = !s.locks[i]
    draw()
    $('[data-pin="' + i + '"]', root).focus({ preventScroll: true })
  })
  handle(root, '[data-gray]', () => {
    s.gray = !s.gray
    draw()
  })
  handle(root, '[data-edit-color]', (el) => {
    const i = +el.dataset.editColor
    s.edit = s.edit === i ? null : i
    draw()
    $('.color-editor', root)?.scrollIntoView({ block: 'nearest' })
  })
  handle(root, '[data-hide-editor]', () => {
    s.edit = null
    draw()
  })
  handle(root, '[data-apply]', applyEdit)
  handle(
    root,
    '[name=notation]',
    (el) => {
      s.format = el.value
      draw()
    },
    'change',
  )
  handle(
    root,
    '[name=ink],[name=surface]',
    (el) => {
      s.pair[el.name === 'ink' ? 0 : 1] = +el.value
      $('.color-proof', root).innerHTML = contrastPanel()
      $('[name=' + el.name + ']', root).focus({ preventScroll: true })
    },
    'change',
  )
  handle(
    root,
    '[name=mood],[name=scheme]',
    (el) => {
      if (s.locks.every(Boolean)) s[el.name] = el.value
      else generate(el)
    },
    'change',
  )
  handle(
    root,
    '[name=quantity]',
    (el) => {
      const count = +el.value
      if (s.locks.filter(Boolean).length > count) {
        notify(t('lockedHint'))
        draw()
        return
      }
      bar.remember()
      while (s.colors.length > count) {
        const j = s.locks.lastIndexOf(false)
        s.colors.splice(j, 1)
        s.locks.splice(j, 1)
      }
      if (count > s.colors.length) {
        const n = count - s.colors.length
        const next = s.colors.concat(Array(n).fill('#000000'))
        s.colors = harmonize(
          next,
          next.map((_, i) => i < s.colors.length),
          s.scheme,
          s.mood,
        )
        s.locks.push(...Array(n).fill(false))
      }
      s.pair = bestPair(s.colors)
      s.edit = null
      draw()
    },
    'change',
  )
  handle(root, '[data-photo]', () => {
    if (s.locks.every(Boolean)) {
      notify(t('lockedHint'))
      return
    }
    $('input[type=file]', root).click()
  })
  handle(
    root,
    'input[type=file]',
    async (el) => {
      if (!el.files.length) return
      if (s.locks.every(Boolean)) {
        notify(t('lockedHint'))
        return
      }
      const trigger = $('[data-photo]', root)
      trigger.textContent = t('working')
      trigger.disabled = true
      try {
        const photo = await localImage(el.files[0])
        if (!el.isConnected) return
        const sample = document.createElement('canvas')
        const factor = Math.min(1, 128 / Math.max(photo.naturalWidth, photo.naturalHeight))
        sample.width = Math.max(1, Math.round(photo.naturalWidth * factor))
        sample.height = Math.max(1, Math.round(photo.naturalHeight * factor))
        const ctx = sample.getContext('2d')
        ctx.drawImage(photo, 0, 0, sample.width, sample.height)
        const colors = extract(
          ctx.getImageData(0, 0, sample.width, sample.height).data,
          s.locks.filter((x) => !x).length,
        )
        if (!colors.length) {
          notify(t('photoEmpty'))
          return
        }
        bar.remember()
        let k = 0
        s.colors = s.colors.map((c, i) => (s.locks[i] ? c : colors[k++ % colors.length]))
        s.edit = null
        s.gray = false
        s.pair = bestPair(s.colors)
        notify(t('extracted'))
      } catch {
        notify(t('photoError'))
      } finally {
        if (el.isConnected) draw()
      }
    },
    'change',
  )
  draw()
}
