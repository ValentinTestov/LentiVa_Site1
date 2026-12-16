import { t, l, db, available, byId, social } from '../../js/localization.js'
import { settings } from '../../js/settings.js'
import { $, e, go, external, tr, icon, img, options, tabs, copy, detailBar } from '../../js/ui.js'
import { gallery } from '../../js/gallery.js'
import { estimate, money } from './price.js'
const price = (x) =>
  money(x.price, x.currency, settings.lang) ||
  t(x.status === 'soon' ? 'soon' : x.status === 'sold' ? 'sold' : 'request')
export function productInfo(x) {
  return `<div class="meta"><small>${e(x.category)}</small><h2>${tr(x.title)}</h2><p>${tr(x.description)}</p>
 <div class="amount"><strong>${price(x)}</strong>${price(x) === t(x.status) ? '' : '<span class="tag">' + e(t(x.status)) + '</span>'}</div>
 ${x.variants?.length ? `<label>${t('variant')}<select name="variant">${options(x.variants)}</select></label>` : ''}
 </div>`
}
function orderForm(root, x, draft) {
  const selected = $('[name=variant]', root)
  if (selected && x.variants.includes(draft.variant)) selected.value = draft.variant
  const form = document.createElement('form')
  form.className = 'order'
  const field = (name, values) =>
    `<label>${t(name)}<select name="${name}">${options(values, draft[name], t)}</select></label>`
  const contact = social(db.profile.contactId)
  form.innerHTML = `<h3>${t(x.configurator ? 'configure' : 'order')}</h3>
 ${
   x.configurator
     ? `<div class="order-fields">
 ${field('format', ['portrait', 'half', 'full'])}
 <label>${t('count')}<input type="number" name="count" required min="1" step="1" value="${e(draft.count || 1)}"></label>
 ${field('style', ['sketch', 'color', 'detail'])}
 ${field('bg', ['none', 'plain', 'scene'])}</div>`
     : ''
 }
 <label>${t('notes')}<textarea name="notes" placeholder="${t('wishes')}" rows="3" maxlength="4000">${e(draft.notes || '')}</textarea></label>
 <div class="amount">${t('estimate')}<strong></strong></div>
 <button type="submit" class="btn primary">${t('generate')}${icon('next', 16)}</button>
 <section hidden>
 <label>${t('brief')}<textarea rows="8" readonly></textarea></label>
 <p>${t('instructions')}</p><div class="toolbar">
 <button type="button" class="btn primary">${icon('copy', 16)}${t('copy')}</button>
 ${external(contact?.url, icon('telegram', 18) + t('send'), 'btn soft')}</div>
 </section>`
  const action = document.createElement('button')
  action.className = 'btn primary'
  action.innerHTML = t(x.configurator ? 'configure' : 'order') + icon('down', 16)
  action.onclick = () => {
    form.scrollIntoView({ block: 'start' })
    $('select,input,textarea', form).focus({ preventScroll: true })
  }
  $('.meta', root).append(action)
  root.append(form)
  const output = $('section', form),
    text = $('textarea[readonly]', form),
    total = $('.amount strong', form)
  function update() {
    Object.assign(draft, Object.fromEntries(new FormData(form)))
    draft.variant = selected?.value
    const cost = x.configurator ? estimate(x.rates, draft) : x.price
    total.textContent = money(cost, x.currency, settings.lang) || t('quote')
    output.hidden = true
  }
  form.oninput = update
  if (selected) selected.onchange = update
  form.onsubmit = (ev) => {
    ev.preventDefault()
    update()
    const lines = [t('greeting'), l(x.title)]
    if (selected) lines.push(t('variant') + ' — ' + draft.variant)
    if (x.configurator) {
      for (const key of ['format', 'count', 'style', 'bg'])
        lines.push(t(key) + ' — ' + (key === 'count' ? draft.count : t(draft[key])))
    }
    if (draft.notes.trim()) lines.push(t('notes') + ' — ' + draft.notes.trim())
    lines.push(t('estimate') + ' — ' + total.textContent)
    text.value = lines.join('\n')
    output.hidden = false
    output.scrollIntoView({ block: 'nearest' })
    text.focus({ preventScroll: true })
  }
  $('button', output).onclick = () => copy(text.value)
  update()
}
export function mount(root, { path, state, title }) {
  const [type, id] = path.split('/')
  if (type !== 'supply') {
    const x = byId(type === 'product' ? 'products' : 'services', id)
    if (!x) {
      root.innerHTML = go('supply', t('back'), 'btn soft') + ' ' + t('notfound')
      return
    }
    title(l(x.title))
    root.innerHTML =
      detailBar(state.last || 'supply', path) +
      `<div class="detail"><div class="gallery"></div>${productInfo(x)}</div>`
    gallery($('.gallery', root), x)
    if (['available', 'request'].includes(x.status)) {
      if (x.url)
        $('.meta', root).insertAdjacentHTML(
          'beforeend',
          external(x.url, t('buy') + icon('exit', 16), 'btn primary'),
        )
      else {
        state.orders ??= Object.create(null)
        orderForm(root, x, (state.orders[path] ??= {}))
      }
    }
    return
  }
  if (state.last !== path) state.category = ''
  state.last = path
  const rows = (id ? [id] : ['services', 'products'])
    .filter((k) => ['services', 'products'].includes(k))
    .flatMap((k) => available(k).map((x) => ({ ...x, path: k.slice(0, -1) + '/' + x.id })))
  const categories = db.system.supplyCategories.filter((c) => rows.some((x) => x.category === c))
  root.innerHTML = `<div class="store-nav">${tabs({ supply: 'shop', 'supply/services': 'services', 'supply/products': 'products' }, path)}
 <select name="category" aria-label="${t('category')}">${options(['', ...categories], state.category, (v) => v || t('all'))}</select></div>
 <div class="catalog shop"></div>`
  function draw() {
    $('.catalog', root).innerHTML =
      rows
        .filter((x) => !state.category || x.category === state.category)
        .map((x) =>
          go(
            x.path,
            `<div class="cover">${img(x)}</div>
  <div class="caption"><small>${e(x.category)}</small><strong>${tr(x.title)}</strong><span>${price(x)} ${icon('exit', 15)}</span></div>`,
            'tile',
          ),
        )
        .join('') || t('empty')
  }
  $('select', root).onchange = (ev) => {
    state.category = ev.target.value
    draw()
  }
  draw()
}
