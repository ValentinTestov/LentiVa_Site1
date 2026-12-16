import { t } from '../../js/localization.js'
import { read, store } from '../../js/settings.js'
import { $, btn, handle, icon, copy, notify } from '../../js/ui.js'

export const pinButton = (i, locked) =>
  btn(
    locked ? 'lock' : 'unlock',
    t(locked ? 'unpin' : 'pin'),
    `data-pin="${i}" aria-pressed="${locked}"`,
    17,
  )

export function saveFile(blob, name) {
  if (!blob) {
    notify(t('exportError'))
    return
  }
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}

export function canvasSheet(width, height, label) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#f6f5f2'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#ff540d'
  for (let i = 0; i < 2; i++) {
    const x = 54 + i * 20
    ctx.beginPath()
    ctx.moveTo(x, 85)
    ctx.lineTo(x + 17, 51)
    ctx.lineTo(x + 31, 51)
    ctx.lineTo(x + 14, 85)
    ctx.fill()
  }
  ctx.fillStyle = '#171719'
  ctx.font = '750 32px Inter, sans-serif'
  ctx.fillText('LentiVa OS', 122, 80)
  ctx.font = '600 25px monospace'
  ctx.textAlign = 'right'
  ctx.fillText('LAB  /  ' + label, width - 54, 78)
  ctx.textAlign = 'left'
  return ctx
}

// Share the same history, favourites and exports between both generators.
export function studio(root, s, name, config) {
  const storage = 'tools.' + name
  const { snapshot, restore, draw, summary, asText, asPng, asCss, valid } = config
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  const capture = config.capture || snapshot,
    rewind = config.rewind || restore
  if (!s.favorites) {
    const saved = read(storage, [])
    s.favorites = Array.isArray(saved) ? saved.filter(valid) : []
  }
  s.past ??= []
  s.future ??= []
  function remember() {
    s.past.push(capture())
    if (s.past.length > 50) s.past.shift()
    s.future = []
  }
  function history() {
    return `<div class="trail">${btn('prev', t('prev'), 'data-step="past" ' + (s.past.length ? '' : 'disabled'))}${btn('next', t('next'), 'data-step="future" ' + (s.future.length ? '' : 'disabled'))}</div>`
  }
  function footer() {
    const saved = s.favorites.some((item) => same(item, snapshot()))
    return `<div class="studio-actions">
    <button class="btn soft" data-fav aria-pressed="${saved}">${icon('heart', 17)}${t(saved ? 'favoriteOn' : 'favoriteOff')}</button>
    <button class="btn soft" data-library aria-expanded="${!!s.library}">${t('favorites')} · ${s.favorites.length}</button>
    <div class="file-actions">
    ${btn('copy', t('copyAll'), 'data-file="copy"', 18)}
    ${['png', 'txt', ...(asCss ? ['css'] : [])].map((ext) => `<button class="btn soft" data-file="${ext}" aria-label="${t('export')} ${ext.toUpperCase()}">${icon('export', 15)}${ext.toUpperCase()}</button>`).join('')}
    </div>
   </div>
   ${s.library ? `<div class="tool-library">${s.favorites.map((item, i) => `<div><button data-load="${i}">${summary(item)}</button>${btn('close', t('forget'), 'data-forget="' + i + '"')}</div>`).join('') || '<p>' + t('favoritesEmpty') + '</p>'}</div>` : ''}`
  }
  function save() {
    if (!store(storage, s.favorites)) notify(t('noStorage'))
    draw()
  }
  handle(root, '[data-step]', (button) => {
    const past = button.dataset.step === 'past'
    const from = past ? s.past : s.future
    if (!from.length) return
    ;(past ? s.future : s.past).push(capture())
    rewind(from.pop())
    draw()
  })
  handle(root, '[data-fav]', () => {
    const entry = snapshot(),
      i = s.favorites.findIndex((x) => same(x, entry))
    if (i !== -1) s.favorites.splice(i, 1)
    else s.favorites.unshift(entry)
    save()
  })
  handle(root, '[data-library]', () => {
    s.library = !s.library
    draw()
    $('.tool-library', root)?.scrollIntoView({ block: 'nearest' })
  })
  handle(root, '[data-load]', (button) => {
    remember()
    restore(s.favorites[button.dataset.load])
    s.library = false
    draw()
    root.scrollTop = 0
  })
  handle(root, '[data-forget]', (button) => {
    s.favorites.splice(+button.dataset.forget, 1)
    save()
  })
  handle(root, '[data-file]', (button) => {
    const type = button.dataset.file
    const file = 'LentiVa-' + name + '.' + type
    if (type === 'copy') {
      copy(asText())
      return
    }
    if (type === 'png') {
      try {
        asPng().toBlob((blob) => saveFile(blob, file), 'image/png')
      } catch {
        notify(t('exportError'))
      }
    } else
      saveFile(
        new Blob([type === 'css' ? asCss() : '\ufeff' + asText()], {
          type: type === 'css' ? 'text/css;charset=utf-8' : 'text/plain;charset=utf-8',
        }),
        file,
      )
  })
  return { remember, history, footer }
}

export async function localImage(file) {
  if (!file || !/^image\/(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/i.test(file.type))
    throw new Error('Unsupported image')
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    if (!image.naturalWidth) throw new Error('Empty image')
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}
