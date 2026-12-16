import { t } from '../../js/localization.js'
import { read, store } from '../../js/settings.js'
import { $, icon, btn, handle, notify, e } from '../../js/ui.js'
import { tone } from '../../js/audio.js'
import {
  modes,
  create,
  defaults,
  tick,
  advance,
  clamp,
  duration,
  nextPhase,
  pause,
  play,
  reset,
  timeLabel,
  orderOf,
} from './clock.js'
import { referencePanel, bindReferences } from './references.js'

const presets = [15, 30, 60, 120, 300, 600]
const pretty = (seconds) =>
  seconds < 60
    ? seconds + ' ' + t('secs')
    : seconds % 60
      ? timeLabel(seconds)
      : seconds / 60 + ' ' + t('mins')
const playButton = () => '<button class="btn primary" data-play></button>'
const resetButton = () =>
  `<button class="btn soft" data-reset>${icon('refresh', 16)}${t('stop')}</button>`
function number(name, value, label, min, max) {
  return `<label>${label}<input type="number" name="${name}" min="${min}" max="${max}" step="1" inputmode="numeric" value="${value}"></label>`
}
function check(key, value) {
  return `<label class="timer-check"><input type="checkbox" name="${key}" ${value ? 'checked' : ''}>${t(key)}</label>`
}
function durationForm(c) {
  const quick = c.mode === 'quick',
    seconds = quick ? c.seconds : c.duration
  return `<h3>${t(quick ? 'perSketch' : 'duration')}</h3>
 <div class="presets">${presets.map((value) => `<button data-seconds="${value}" aria-pressed="${value === seconds}">${pretty(value)}</button>`).join('')}</div>
 <div class="timer-fields">${number('minutes', Math.floor(seconds / 60), t('minutes'), 0, quick ? 60 : 180)}${number('seconds', seconds % 60, t('seconds'), 0, 59)}</div>`
}
const roundText = (c) => t('round') + ' ' + c.round + ' / ' + c.cycles
const phaseText = (c) =>
  t('completed') + ' · ' + c.completed + '   /   ' + t('nextPhase') + ' · ' + t(nextPhase(c))
function normal(c) {
  const pomo = c.mode === 'pomodoro'
  return `<div class="clock-layout practice">
  <div class="clock-panel">
    <div class="dial" data-phase="${c.phase}">
     <div class="dial-label">${pomo ? t(c.phase) : icon('timer', 25)}</div>
     <output role="timer" aria-live="off"></output>
     <small>${pomo ? roundText(c) : t('clockMode')}</small>
    </div>
    <div class="timer-controls">${playButton()}${resetButton()}${pomo ? btn('skip', t('skipPhase'), 'data-skip') : ''}</div>
    ${pomo ? `<div class="phase-info">${phaseText(c)}</div>` : ''}
  </div>
  <div class="clock-settings">
  ${
    pomo
      ? `<h3>${t('pomodoro')}</h3>
  <div class="timer-fields">${['focus', 'rest', 'longRest'].map((key) => number(key, c[key], t(key) + ' · ' + t('mins'), 1, 180)).join('')}${number('cycles', c.cycles, t('cycles'), 1, 12)}</div>
  ${check('autoNext', c.autoNext)}`
      : durationForm(c)
  }
  <p class="studio-note">${t('modeHint')}</p>
  </div>
 </div>`
}
function setup(s, c) {
  const count = s.files.length * c.passes
  return `<div class="clock-layout quick-setup">
  ${referencePanel(s.files, s.loading)}
  <div class="clock-settings">${durationForm(c)}
    <div class="pass-setting">${number('passes', c.passes, t('passes'), 1, 5)}${check('shuffle', c.shuffle)}</div>
    <div class="series-length">${t('timeTotal')}<b>${timeLabel(count * c.seconds)}</b></div>
    <button class="btn primary" data-begin ${!count || s.loading ? 'disabled' : ''}>${icon('play', 16)}${t('sessionStart')}</button>
  </div>
 </div>`
}
function session(s, c, url) {
  if (c.done)
    return `<div class="session-done">${icon('check', 48)}
 <h2>${t('sessionDone')}</h2>
 <p>${t('refs')} · ${c.order.length} &nbsp; / &nbsp; ${pretty(c.seconds)}</p>
 <div class="timer-controls"><button class="btn primary" data-begin>${icon('refresh', 17)}${t('repeat')}</button>
 <button class="btn soft" data-setup>${t('endSession')}</button></div></div>`
  const toggles = [
    ['flip', 'flip'],
    ['gray', 'contrast'],
    ['thirds', 'grid'],
  ]
  return `<div class="sketch-stage">
  <div class="session-top">${btn('back', t('endSession'), 'data-setup')}
  <span>${c.index + 1} / ${c.order.length}</span><i class="spacer"></i>
  ${toggles.map(([key, symbol]) => btn(symbol, t(key), 'data-filter="' + key + '" aria-pressed="' + !!s[key] + '"')).join('')}</div>
  <div class="reference-view">
   <div class="ref-image">
    <img class="${s.flip ? 'flip' : ''} ${s.gray ? 'gray' : ''}" src="${url}" alt="${e(s.files[c.order[c.index]].file.name)}">
    <i class="thirds" ${s.thirds ? '' : 'hidden'}></i>
   </div>
  </div>
  <progress value="0" max="1"></progress>
  <div class="timer-controls">
   <output role="timer" aria-live="off"></output>
   ${btn('prev', t('prev'), 'data-prev ' + (c.index === 0 ? 'disabled' : ''))}
   ${playButton()}
   ${btn(c.index === c.order.length - 1 ? 'check' : 'next', t(c.index === c.order.length - 1 ? 'finish' : 'next'), 'data-skip')}
   ${btn('refresh', t('stop'), 'data-reset', 17)}
  </div>
 </div>`
}

export function mount(root, { state: s }) {
  root.classList.add('lab-tool', 'timer-tool')
  s.mode ??= 'clockMode'
  s.files ??= []
  s.clocks ??= Object.fromEntries(
    modes.map((mode) => [mode, create(mode, read('timer.' + mode, {}))]),
  )
  const current = () => s.clocks[s.mode]
  const practicing = () => s.mode === 'quick' && s.started
  let imageUrl,
    loop,
    observer,
    wake,
    pending = false,
    disposed = false
  function saved() {
    const c = current()
    store(
      'timer.' + c.mode,
      Object.fromEntries(Object.keys(defaults[c.mode]).map((key) => [key, c[key]])),
    )
  }
  function releasePhoto() {
    observer?.disconnect()
    if (imageUrl) URL.revokeObjectURL(imageUrl)
    imageUrl = undefined
  }
  function draw() {
    if (disposed) return
    releasePhoto()
    const c = current()
    root.classList.toggle('in-session', !!practicing())
    if (practicing()) {
      if (!c.done) imageUrl = URL.createObjectURL(s.files[c.order[c.index]].file)
      root.innerHTML = session(s, c, imageUrl)
      if (!c.done) {
        const view = $('.reference-view', root),
          photo = $('.ref-image img', root)
        // Fit the overlay to the photograph itself, excluding letterboxing.
        const fit = () => {
          if (!photo.naturalWidth) return
          const scale = Math.min(
            view.clientWidth / photo.naturalWidth,
            view.clientHeight / photo.naturalHeight,
          )
          photo.width = Math.floor(scale * photo.naturalWidth)
          photo.height = Math.floor(scale * photo.naturalHeight)
        }
        photo.onload = fit
        observer = new ResizeObserver(fit)
        observer.observe(view)
      }
    } else {
      root.innerHTML = `<div class="timer-workspace">
     <div class="timer-tabs">${modes.map((key) => `<button data-mode="${key}" aria-pressed="${s.mode === key}">${t(key)}</button>`).join('')}</div>
     ${s.mode === 'quick' ? setup(s, c) : normal(c)}</div>`
    }
    sync()
  }
  function paint() {
    const c = current(),
      time = $('output', root)
    if (!time) return
    const left = timeLabel(Math.ceil(c.left / 1000))
    if (left !== time.textContent) time.textContent = left
    time.classList.toggle('hours', left.length > 5)
    const dial = $('.dial', root)
    if (dial) dial.style.setProperty('--left', (c.left / duration(c)) * 360 + 'deg')
    const bar = $('progress', root)
    if (bar) bar.value = c.left / duration(c)
  }
  function sync() {
    clearInterval(loop)
    const c = current(),
      playBtn = $('[data-play]', root)
    if (playBtn) {
      const label = t(
        c.end ? 'pause' : c.done ? 'repeat' : c.left < duration(c) ? 'resume' : 'start',
      )
      if (playBtn.getAttribute('aria-label') !== label)
        playBtn.innerHTML = icon(c.end ? 'pause' : 'play', 15) + '<span>' + label + '</span>'
      playBtn.setAttribute('aria-label', label)
      for (const el of root.querySelectorAll(
        '.clock-settings input:not([type=checkbox]),[data-seconds]',
      ))
        el.disabled = !!c.end
    }
    paint()
    if (c.end) loop = setInterval(update, 200)
    screen()
  }
  function update() {
    const c = current()
    if (tick(c)) {
      tone('done')
      if (c.mode !== 'quick' || c.done)
        notify(t(c.done ? (c.mode === 'quick' ? 'sessionDone' : 'done') : c.phase))
      draw()
    } else paint()
  }
  function switchPlay() {
    const c = current()
    if (c.end) {
      const changed = tick(c)
      pause(c)
      if (changed) {
        draw()
        return
      }
    } else play(c)
    tone('tick')
    sync()
  }
  function goSetup() {
    pause(current())
    s.started = false
    reset(current())
    current().order = []
    draw()
    root.scrollTop = 0
  }
  function setting(el) {
    const c = current()
    if (el.type === 'checkbox') {
      c[el.name] = el.checked
      saved()
      return
    }
    if (c.end) return
    const val = clamp(el.value, +el.min, +el.max)
    if (el.name === 'minutes' || el.name === 'seconds') {
      const minutes = el.name === 'minutes' ? val : +$('[name=minutes]', root).value
      const secs = el.name === 'seconds' ? val : +$('[name=seconds]', root).value
      const quick = c.mode === 'quick'
      c[quick ? 'seconds' : 'duration'] = clamp(minutes * 60 + secs, 1, quick ? 3600 : 10800)
    } else c[el.name] = val
    reset(c)
    saved()
    // Keep the pressed button in place when an input blurs during a click.
    if (c.mode === 'pomodoro') {
      el.value = val
      $('.dial', root).dataset.phase = c.phase
      $('.dial-label', root).textContent = t(c.phase)
      $('.dial small', root).textContent = roundText(c)
      $('.phase-info', root).textContent = phaseText(c)
      sync()
    } else {
      const seconds = c.mode === 'quick' ? c.seconds : c.duration
      $('[name=minutes]', root).value = Math.floor(seconds / 60)
      $('[name=seconds]', root).value = seconds % 60
      for (const b of root.querySelectorAll('[data-seconds]'))
        b.setAttribute('aria-pressed', String(+b.dataset.seconds === seconds))
      if (c.mode === 'quick') {
        $('[name=passes]', root).value = c.passes
        $('.series-length b', root).textContent = timeLabel(s.files.length * c.passes * c.seconds)
      }
      sync()
    }
  }
  const disposeRefs = bindReferences(root, s, draw)
  handle(root, '[data-mode]', (el) => {
    if (s.mode === el.dataset.mode) return
    tick(current())
    pause(current())
    s.mode = el.dataset.mode
    draw()
    root.scrollTop = 0
  })
  handle(root, '[data-seconds]', (el) => {
    const c = current()
    c[c.mode === 'quick' ? 'seconds' : 'duration'] = +el.dataset.seconds
    reset(c)
    saved()
    draw()
  })
  handle(root, '.clock-settings input', setting, 'change')
  handle(root, '[data-play]', switchPlay)
  handle(root, '[data-reset]', () => {
    const c = current()
    if (practicing()) {
      c.left = duration(c)
      if (c.end) play(c)
    } else reset(c)
    draw()
  })
  handle(root, '[data-skip]', () => {
    advance(current())
    draw()
  })
  handle(root, '[data-prev]', () => {
    const c = current()
    if (c.index) {
      c.index--
      c.left = duration(c)
      if (c.end) play(c)
      draw()
    }
  })
  handle(root, '[data-setup]', goSetup)
  handle(root, '[data-begin]', () => {
    const c = reset(current())
    if (!s.files.length || s.loading) return
    c.order = orderOf(s.files.length, c.passes, c.shuffle)
    s.started = true
    play(c)
    draw()
    root.scrollTop = 0
    tone()
  })
  handle(root, '[data-filter]', (el) => {
    const key = el.dataset.filter
    s[key] = !s[key]
    el.setAttribute('aria-pressed', s[key])
    if (key === 'thirds') $('.thirds', root).hidden = !s[key]
    else $('.ref-image img', root).classList.toggle(key, s[key])
  })
  function visible() {
    return (
      !disposed &&
      document.visibilityState === 'visible' &&
      root.closest('.window')?.classList.contains('active')
    )
  }
  async function screen() {
    if (!current().end || !visible()) {
      wake?.release().catch(() => {})
      wake = null
      return
    }
    if (!navigator.wakeLock || wake || pending) return
    pending = true
    try {
      const lock = await navigator.wakeLock.request('screen')
      if (!visible() || !current().end) await lock.release()
      else {
        wake = lock
        lock.onrelease = () => {
          if (wake === lock) wake = null
        }
      }
    } catch {
      /* Power saving and embedded browsers can deny this. */
    } finally {
      pending = false
    }
  }
  function visibility() {
    if (practicing() && !visible() && current().end) {
      pause(current())
      sync()
    } else if (visible() && current().end) update()
    screen()
  }
  function keys(ev) {
    if (
      !visible() ||
      ev.altKey ||
      ev.metaKey ||
      ev.ctrlKey ||
      ev.repeat ||
      document.querySelector('dialog[open]') ||
      ev.target.closest('select,input,textarea,[contenteditable]')
    )
      return
    if (ev.code === 'Space' && !ev.target.closest('button,a') && $('[data-play]', root)) {
      ev.preventDefault()
      switchPlay()
    }
    if (!practicing() || current().done) return
    if (ev.key === 'ArrowLeft') $('[data-prev]', root).click()
    if (ev.key === 'ArrowRight') $('[data-skip]', root).click()
  }
  document.addEventListener('keydown', keys)
  document.addEventListener('visibilitychange', visibility)
  document.addEventListener('windows', visibility)
  tick(current())
  draw()
  return () => {
    disposed = true
    clearInterval(loop)
    releasePhoto()
    disposeRefs()
    screen()
    document.removeEventListener('keydown', keys)
    document.removeEventListener('visibilitychange', visibility)
    document.removeEventListener('windows', visibility)
  }
}
