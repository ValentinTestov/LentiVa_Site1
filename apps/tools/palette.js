import { t } from '../../js/localization.js'
import { $, copy, handle, icon } from '../../js/ui.js'
function generate() {
  const hue = Math.floor(Math.random() * 360)
  const ctx = document.createElement('canvas').getContext('2d')
  return [0, 20, 155, 180, 200].map((offset, i) => {
    ctx.fillStyle = 'hsl(' + (hue + offset) + ' 82% ' + [20, 56, 72, 53, 90][i] + '%)'
    return ctx.fillStyle.toUpperCase()
  })
}
export function mount(root, { state }) {
  function draw() {
    state.colors ??= generate()
    root.innerHTML = `<div class="palette">${state.colors.map((c) => `<button data-color="${c}" style="background:${c}"><span>${c} ${icon('copy', 16)}</span></button>`).join('')}</div>
   <button class="btn primary" data-new>${t('random')}</button>`
  }
  draw()
  handle(root, '[data-color]', (el) => copy(el.dataset.color))
  handle(root, '[data-new]', () => {
    state.colors = generate()
    draw()
  })
}
