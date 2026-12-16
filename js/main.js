import { load, db, t, appTitle, social } from './localization.js'
import { settings, set } from './settings.js'
import { $, e, icon, btn, go, external, handle, share, notify } from './ui.js'
import { primary, symbol } from './app-registry.js'
import {
  openWindow,
  toggle,
  initWindows,
  minimizeAll,
  running,
  refreshWindows,
} from './window-manager.js'
import { search } from './search.js'
import { tone } from './audio.js'

const boot = $('#boot'),
  wall = $('#wall'),
  desk = $('#desktop'),
  dock = $('#dock'),
  bar = $('#bar')
function skip() {
  boot.hidden = true
}
boot.onclick = skip
document.addEventListener('keydown', skip, { once: true })
$('#boot button').textContent = settings.lang === 'en' ? 'Skip' : 'Пропустить'

function clock() {
  const now = new Date(),
    locale = settings.lang === 'ru' ? 'ru-RU' : 'en-GB'
  const date = now
    .toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(/\.$/, '')
  if ($('#clock'))
    $('#clock').innerHTML =
      `<span>${date}</span><b>${now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false })}</b>`
}
function drawBar() {
  const online = navigator.onLine
  const sound = settings.sound
  bar.innerHTML = `<button id="home" data-action="desktop" title="${t('desktop')}">${icon('logo', 32)}${e(db.system.name)}</button>
 <i class="line"></i>
 <button class="presence" data-go="core/history"><i class="led ${online ? '' : 'offline'}"></i>${t(online ? 'online' : 'offline')}</button>
 <i class="spacer"></i>
 <button class="lang" data-action="language" title="${t('lang')}">${icon('globe', 17)}${settings.lang.toUpperCase()}</button>
 ${btn(sound ? 'sound' : 'mute', t(sound ? 'off' : 'on'), 'data-action="sound"', 19)}
 ${btn('sliders', t('settings'), 'data-go="settings"', 19)}
 <i class="line"></i><time id="clock"></time>`
  clock()
}
function drawDock() {
  const list = running()
  const prefs = list.find((w) => w.key === 'settings')
  const apps = list.filter((w) => w.key !== 'settings').sort((a, b) => a.key.localeCompare(b.key))
  const link = (id) => {
    const x = social(id)
    return x ? external(x.url, icon(x.icon, 23), 'icon-btn', x.title) : ''
  }
  dock.innerHTML = `${btn('grid', t('launch'), 'data-action="launch"', 24)}${btn('search', t('command') + ' · Ctrl / ⌘ K', 'data-action="search"', 25)}
 <i class="line"></i>
 ${apps.length ? apps.map((w) => `<button class="task ${w.el.classList.contains('active') ? 'current' : ''}" data-toggle="${e(w.key)}" aria-label="${e(w.title)}" title="${e(w.title)}">${symbol(w.icon, 32)}</button>`).join('') : '<div class="social-dock">' + ['telegram', 'instagram', 'artstation', 'github'].map(link).join('') + '</div>'}
 <i class="line"></i>${prefs ? btn('settings', t('settings'), 'data-toggle="settings"', 25) : btn('settings', t('settings'), 'data-go="settings"', 25)}`
  if (prefs?.el.classList.contains('active'))
    $('[data-toggle=settings]', dock).classList.add('current')
}
function drawDesktop() {
  const { system } = db
  const [first, ...tail] = system.name.split(' ')
  const walls = system.wallpapers
  const index = walls.indexOf(settings.wallpaper)
  const number = (n) => String(n).padStart(2, '0')
  wall.innerHTML = `<div class="paper"></div><div class="print"></div><div class="shine"></div>`
  desk.innerHTML = `<div class="marks" aria-hidden="true"><i></i><i></i><i></i></div>
 <div id="identity">
 <div class="edition"><i></i>${e(system.edition)}<span>v${e(system.version)}</span></div>
 <h1>${e(first)} <em>${e(tail.join(' '))}</em></h1>
 <div class="shortcuts">${primary.map((id) => go(id, `<div>${symbol(id, 128)}</div><b>${e(appTitle(id))}</b><span>${t(id)}</span>`, 'shortcut')).join('')}</div>
 </div>
 <div class="wall-control">${btn('image', t('wallpaper'), 'data-go="settings/wallpaper"')}${btn('prev', t('prev'), 'data-wall-step="-1"', 16)}
 <span aria-live="polite">${number(index + 1)} <i>/</i> ${number(walls.length)}</span>
 ${btn('next', t('next'), 'data-wall-step="1"', 16)}</div>
 <button class="expand" data-action="fullscreen" aria-label="${t('view')}" title="${t('view')}">${icon(document.fullscreenElement || document.body.classList.contains('zen') ? 'restore' : 'view', 19)}</button>`
  desk.querySelectorAll('.shortcut').forEach((button) => {
    button.onpointermove = (ev) => {
      if (document.documentElement.dataset.motion === 'off' || ev.pointerType === 'touch') return
      const r = button.getBoundingClientRect()
      button.style.setProperty('--tilt', ((ev.clientX - r.x - r.width / 2) / r.width) * 20 + 'deg')
    }
  })
}
function changeWall(step) {
  const list = db.system.wallpapers
  set('wallpaper', list[(list.indexOf(settings.wallpaper) + step + list.length) % list.length])
}
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else if (document.fullscreenEnabled)
    document.documentElement.requestFullscreen().catch(() => {
      document.body.classList.toggle('zen')
      drawDesktop()
    })
  else {
    document.body.classList.toggle('zen')
    drawDesktop()
  }
}
function bind() {
  const actions = {
    desktop: minimizeAll,
    launch: () => search(true),
    search: () => search(),
    language: () => set('lang', settings.lang === 'ru' ? 'en' : 'ru'),
    sound: () => set('sound', !settings.sound),
    fullscreen,
  }
  handle(document, '[data-action]', (el) => actions[el.dataset.action]())
  handle(document, '[data-go]', (el, ev) => {
    ev.preventDefault()
    openWindow(el.dataset.go)
  })
  handle(document, '[data-toggle]', (el) => toggle(el.dataset.toggle))
  handle(document, '[data-wall-step]', (el) => changeWall(Number(el.dataset.wallStep)))
  handle(document, '[data-share]', (el) => share(el.dataset.share))
  document.addEventListener('windows', drawDock)
  document.addEventListener('fullscreenchange', drawDesktop)
  document.addEventListener('preference', (ev) => {
    const { key, ok } = ev.detail
    if (key !== 'effects') {
      drawBar()
      if (key !== 'sound') drawDesktop()
      if (['lang', 'reset'].includes(key)) refreshWindows()
      else refreshSettings()
      tone('tick')
    }
    if (!ok) notify(t('storage'))
  })
  function refreshSettings() {
    const win = running().find((w) => w.key === 'settings')
    if (win) win.state.update?.()
  }
  window.addEventListener('online', drawBar)
  window.addEventListener('offline', drawBar)
  let code = ''
  document.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault()
      if ($('#command').open) $('#command').close()
      else if (!$('#viewer').open) search()
    }
    if (ev.key === 'Escape' && document.body.classList.contains('zen')) {
      document.body.classList.remove('zen')
      drawDesktop()
    }
    if (ev.target.matches('input,textarea,select') || document.querySelector('dialog[open]')) return
    code = (code + ev.key.toLowerCase()).slice(-7)
    if (code === 'lentiva') {
      document.body.classList.toggle('secret')
      notify('✦ LentiVa ✦')
    }
  })
  let frame
  window.addEventListener('pointermove', (ev) => {
    if (
      frame ||
      ev.pointerType !== 'mouse' ||
      document.documentElement.dataset.motion === 'off' ||
      document.body.classList.contains('busy')
    )
      return
    frame = requestAnimationFrame(() => {
      wall.style.setProperty('--x', ev.clientX / innerWidth - 0.5)
      wall.style.setProperty('--y', ev.clientY / innerHeight - 0.5)
      frame = 0
    })
  })
}
function metrics(id) {
  if (!Number.isSafeInteger(id) || id <= 0) return
  window.ym =
    window.ym ||
    function () {
      ;(window.ym.a = window.ym.a || []).push(arguments)
    }
  window.ym.l = Date.now()
  const script = document.createElement('script')
  script.src = 'https://mc.yandex.ru/metrika/tag.js'
  script.async = true
  document.head.append(script)
  window.ym(id, 'init', { trackHash: true, webvisor: false })
}
try {
  await load()
  drawBar()
  drawDesktop()
  drawDock()
  bind()
  initWindows()
  setInterval(clock, 1000 * 10)
  metrics(db.system.metrikaId)
  if (document.documentElement.dataset.motion === 'off') skip()
  else {
    boot.classList.add('ready')
    setTimeout(skip, 350)
  }
} catch (err) {
  skip()
  console.error(err)
  desk.innerHTML =
    '<div class="failure">Не удалось загрузить систему. <button>Обновить / Reload</button></div>'
  $('button', desk).onclick = () => location.reload()
}
