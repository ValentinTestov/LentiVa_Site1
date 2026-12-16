import { t } from '../../js/localization.js'
import { $, icon, notify } from '../../js/ui.js'
import { tone } from '../../js/audio.js'
export function mount(root, { state }) {
  state.minutes ??= 5
  root.innerHTML = `<div class="practice">${icon('timer', 46)}<output></output>
 <label>${t('minutes')} <input type="number" min="1" max="180" value="${state.minutes}"></label>
 <div><button class="btn primary"></button> <button class="btn soft">${t('stop')}</button></div></div>`
  const field = $('input', root),
    play = $('.primary', root),
    stop = $('.soft', root)
  let loop
  function update() {
    if (state.end) {
      state.left = Math.max(0, Math.ceil((state.end - Date.now()) / 1000))
      if (!state.left) {
        state.end = 0
        clearInterval(loop)
        tone('done')
        notify(t('done'))
      }
    }
    const s = state.left ?? state.minutes * 60
    $('output', root).textContent = [Math.floor(s / 60), s % 60]
      .map((n) => String(n).padStart(2, '0'))
      .join(':')
    play.textContent = t(state.end ? 'pause' : 'start')
    field.disabled = !!state.end
  }
  function start() {
    loop = setInterval(update, 250)
  }
  field.onchange = () => {
    state.minutes = Math.min(180, Math.max(1, Math.floor(+field.value || 1)))
    field.value = state.minutes
    state.left = null
    update()
  }
  play.onclick = () => {
    if (state.end) {
      state.end = 0
      clearInterval(loop)
    } else {
      state.end = Date.now() + (state.left || state.minutes * 60) * 1000
      start()
    }
    update()
  }
  stop.onclick = () => {
    state.left = null
    state.end = 0
    clearInterval(loop)
    update()
  }
  if (state.end) start()
  update()
  return () => clearInterval(loop)
}
