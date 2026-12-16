import { t } from './localization.js'
import { routes, symbol } from './app-registry.js'
import { $, e, btn, img, icon } from './ui.js'
import { openWindow } from './window-manager.js'

const dialog = $('#command')
export function search(launcher = false) {
  const entries = routes().filter((x) => !launcher || !x.kind || x.kind === 'applications')
  const label = t(launcher ? 'launch' : 'command')
  dialog.setAttribute('aria-label', label)
  dialog.innerHTML = `<div class="query">${icon(launcher ? 'grid' : 'search', 23)}
 <input type="search" autofocus aria-label="${label}" placeholder="${launcher ? label : t('searchHint')}">
 ${btn('close', t('close'), 'data-dismiss')}</div><div class="results"></div>`
  const input = $('input', dialog),
    results = $('.results', dialog)
  let active = 0
  function highlight(i) {
    const rows = results.children
    if (!rows.length) return
    rows[active]?.classList.remove('selected')
    active = (i + rows.length) % rows.length
    rows[active].classList.add('selected')
    rows[active].scrollIntoView({ block: 'nearest' })
  }
  function draw() {
    const words = input.value.toLowerCase().trim().split(/\s+/)
    const matches = entries.filter((x) =>
      words.every((s) => [x.title, x.desc, x.keywords].join(' ').toLowerCase().includes(s)),
    )
    results.innerHTML = matches
      .map(
        (x) =>
          `<button data-path="${e(x.path)}">${x.cover ? img(x) : symbol(x.icon, 26)}<strong>${e(x.title)}</strong><small>${x.status === 'Coming Soon' ? t('soon') : e(x.desc === x.title ? '' : x.desc)}</small>${icon('next', 16)}</button>`,
      )
      .join('')
    if (matches.length) highlight(0)
    else results.textContent = t('empty')
  }
  input.oninput = draw
  input.onkeydown = (ev) => {
    if (ev.key === 'Enter') results.children[active]?.click()
    if (['ArrowUp', 'ArrowDown'].includes(ev.key)) {
      ev.preventDefault()
      highlight(active + (ev.key === 'ArrowDown' ? 1 : -1))
    }
  }
  dialog.onclick = (ev) => {
    const row = ev.target.closest('[data-path]')
    if (row || ev.target.closest('[data-dismiss]') || ev.target === dialog) dialog.close()
    if (row) openWindow(row.dataset.path)
  }
  draw()
  dialog.showModal()
  input.focus()
}
