import { t, db } from './localization.js'
import { tone } from './audio.js'
import { $, e, btn, notify, safe } from './ui.js'
import { resolve, symbol } from './app-registry.js'

const windows = new Map()
const container = $('#windows')
let z = 0
export const small = matchMedia('(max-width: 720px), (max-height: 520px)')
export const running = () => [...windows.values()].sort((a, b) => a.z - b.z)
const front = () =>
  running()
    .reverse()
    .find((w) => !w.el.hidden)
function address(path = '', push = false) {
  const hash = path ? '#' + path : ''
  if (hash !== location.hash)
    history[push ? 'pushState' : 'replaceState'](
      null,
      '',
      location.pathname + location.search + hash,
    )
}
function sync(push = false, focus = false) {
  const w = front()
  for (const item of windows.values()) {
    const active = w === item
    item.el.classList.toggle('active', active)
    item.el.inert = small.matches && !active
    item.el.setAttribute('aria-modal', 'false')
    if (!active) item.el.querySelectorAll('video').forEach((v) => v.pause())
  }
  $('#desktop').inert = !!w && (small.matches || w.max)
  document.body.classList.toggle('busy', !!w)
  address(w?.path, push)
  document.title = w
    ? (w.pageTitle || w.title) + ' · ' + db.system.name
    : db.system.name + ' — ' + db.profile.name + ' · ' + db.system.edition
  document.dispatchEvent(new Event('windows'))
  if (focus) (w?.el || $('#home'))?.focus({ preventScroll: true })
}
function activate(w, push = false, focus = false) {
  w.el.hidden = false
  w.z = ++z
  w.el.style.zIndex = w.z
  sync(push, focus)
}
function place(w, x = w.x, y = w.y) {
  const rect = container.getBoundingClientRect()
  if (small.matches || w.max || w.el.hidden) return
  const right = Math.max(0, rect.width - w.el.offsetWidth),
    bottom = Math.max(0, rect.height - w.el.offsetHeight)
  const offset = ((windows.size - 1) % 4) * 21
  w.x = Math.round(Math.max(0, Math.min(right, x ?? right / 2 + offset)))
  w.y = Math.round(Math.max(0, Math.min(bottom, y ?? bottom / 2 + offset)))
  w.el.style.left = w.x + 'px'
  w.el.style.top = w.y + 'px'
}
function titlebar(w) {
  w.el.classList.toggle('max', !!w.max)
  w.el.setAttribute('aria-label', w.title)
  w.bar.innerHTML = `${symbol(w.icon, 24)}<b>${e(w.title)}</b><span>${e(w.subtitle)}</span>
 ${btn('min', t('min'), 'data-wm="min"', 17)}
 ${btn(w.max ? 'restore' : 'max', t(w.max ? 'restore' : 'max'), 'data-wm="max"', 17)}
 ${btn('close', t('close'), 'data-wm="close"', 17)}`
}
function maximize(w) {
  if (small.matches) return
  w.max = !w.max
  titlebar(w)
  place(w)
  sync()
}
function hide(w, close) {
  if (close) {
    if (w.guard && !w.guard()) return
    w.cleanup?.()
    w.el.remove()
    windows.delete(w.key)
  } else w.el.hidden = true
  tone('close')
  sync(false, true)
}
function wire(w) {
  const { bar, el } = w
  el.addEventListener(
    'pointerdown',
    () => {
      if (front() !== w) activate(w)
    },
    true,
  )
  el.addEventListener('focusin', () => {
    if (front() !== w) activate(w)
  })
  bar.onclick = (ev) => {
    const action = ev.target.closest('[data-wm]')?.dataset.wm
    if (action === 'max') maximize(w)
    if (action === 'close' || action === 'min') hide(w, action === 'close')
  }
  bar.ondblclick = (ev) => {
    if (!ev.target.closest('button')) maximize(w)
  }
  bar.onpointerdown = (ev) => {
    if (ev.button !== 0 || ev.target.closest('button') || small.matches || w.max) return
    const dx = ev.clientX - w.x,
      dy = ev.clientY - w.y
    bar.setPointerCapture(ev.pointerId)
    el.classList.add('drag')
    bar.onpointermove = (p) => place(w, p.clientX - dx, p.clientY - dy)
    bar.onlostpointercapture = () => {
      bar.onpointermove = null
      el.classList.remove('drag')
    }
  }
}
async function render(w, keep = false) {
  w.cleanup?.()
  w.cleanup = null
  w.guard = null
  const pos = keep ? w.content?.scrollTop : 0
  const content = document.createElement('div')
  content.className = 'content'
  content.tabIndex = 0
  w.content?.replaceWith(content)
  if (!w.content) w.el.append(content)
  w.content = content
  content.innerHTML = '<div class="spinner"></div>'
  w.pageTitle = ''
  titlebar(w)
  try {
    const mod = await w.load()
    if (!content.isConnected) return
    const result = mod.mount(content, {
      path: w.path,
      state: w.state,
      open: openWindow,
      refresh: () => render(w, true),
      guard: (fn) => (w.guard = fn),
      title: (value) => {
        w.pageTitle = value
        if (w === front()) document.title = value + ' · ' + db.system.name
      },
    })
    if (typeof result === 'function') w.cleanup = result
    content.scrollTop = pos || w.scroll[w.path] || 0
  } catch (err) {
    console.error(err)
    content.textContent = t('error')
  }
}
export function openWindow(path, push = true) {
  if (!path) {
    minimizeAll()
    return
  }
  const spec = resolve(path)
  if (!spec) {
    notify(t('routeError'))
    address(front()?.path)
    return
  }
  if ('url' in spec) {
    if (safe(spec.url, true)) window.open(spec.url, '_blank', 'noopener,noreferrer')
    address(front()?.path)
    return
  }
  let w = windows.get(spec.key)
  if (!w) {
    const el = document.createElement('section'),
      bar = document.createElement('div')
    el.className = 'window'
    el.tabIndex = -1
    el.setAttribute('role', 'dialog')
    el.dataset.app = spec.key.split('/')[0]
    bar.className = 'titlebar'
    el.append(bar)
    container.append(el)
    w = { ...spec, el, bar, state: {}, scroll: {} }
    windows.set(w.key, w)
    wire(w)
    render(w)
  } else if (path !== w.path) {
    if (w.guard && !w.guard()) return
    w.scroll[w.path] = w.content.scrollTop
    w.path = path
    render(w)
  }
  activate(w, push, true)
  place(w)
  tone()
}
export function toggle(key) {
  const w = windows.get(key)
  if (!w) return openWindow(key)
  if (w === front()) hide(w, false)
  else {
    activate(w, true, true)
    place(w)
    tone()
  }
}
export function minimizeAll() {
  for (const w of windows.values()) w.el.hidden = true
  sync(false, true)
}
export function refreshWindows(except = '') {
  for (const w of windows.values()) {
    if (w.key === except) continue
    const { title, subtitle } = resolve(w.path)
    Object.assign(w, { title, subtitle })
    render(w, true)
  }
  sync()
}
export function initWindows() {
  window.addEventListener('hashchange', () => openWindow(location.hash.slice(1), false))
  window.addEventListener('resize', () => running().forEach((w) => place(w)))
  small.addEventListener('change', () => sync())
  document.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || document.querySelector('dialog[open]')) return
    if (ev.key === 'Escape' && front()) hide(front(), true)
  })
  if (location.hash) openWindow(location.hash.slice(1), false)
}
