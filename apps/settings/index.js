import { db, t, canManage } from '../../js/localization.js'
import { settings, set, reduced } from '../../js/settings.js'
import { $, icon, handle, go } from '../../js/ui.js'
export function mount(root, { state, path }) {
  const choices = (key, values, show) =>
    `<div class="choices">${values.map((value) => `<button data-set="${key}" data-value="${value}" aria-pressed="${settings[key] === value}">${show(value)}</button>`).join('')}</div>`
  function draw() {
    root.innerHTML = `<div class="prefs">
   <div><h4>${t('theme')}</h4>${choices('theme', ['brand', 'light', 'dark'], (v) => icon(v === 'brand' ? 'logo' : v, 18) + t(v))}</div>
   <div class="wall-options"><h4>${t('wallpaper')}</h4>${choices('wallpaper', db.system.wallpapers, (v) => `<img alt="${v}" src="./assets/wallpapers/${v}.${v === 'signal' ? 'webp' : 'svg'}">`)}</div>
   <div><label for="fx">${t('effects')}</label>
   <input type="range" min="0" max="100" id="fx" value="${settings.effects}" ${reduced.matches ? 'disabled' : ''}>
   ${reduced.matches ? '<small>' + t('motion') + '</small>' : ''}</div>
   <div><h4>${t('sound')}</h4><button class="switch" role="switch" aria-label="${t('sound')}" aria-checked="${settings.sound}" data-action="sound"></button></div>
   <div><h4>${t('lang')}</h4>${choices('lang', ['ru', 'en'], (v) => (v === 'ru' ? 'Русский' : 'English'))}</div>
   ${canManage ? '<div>' + go('manager', icon('sliders') + t('manager'), 'btn soft') + '<small>' + t('aboutManager') + '</small></div>' : ''}
   <button class="btn soft" data-set="reset">${t('reset')}</button>
  </div>`
    $('#fx', root).oninput = (ev) => set('effects', Number(ev.target.value))
  }
  draw()
  state.update = draw
  handle(root, '[data-set]', (el) => {
    set(el.dataset.set, el.dataset.value)
    root
      .querySelector('[data-set="' + el.dataset.set + '"][aria-pressed=true]')
      ?.focus({ preventScroll: true })
  })
  if (path === 'settings/wallpaper') $('.wall-options button', root).focus({ preventScroll: true })
}
