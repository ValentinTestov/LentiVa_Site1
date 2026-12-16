import { db, t, l, available, byId } from '../../js/localization.js'
import { settings, read, store } from '../../js/settings.js'
import {
  e,
  icon,
  go,
  btn,
  detailBar,
  external,
  options,
  tr,
  tabs,
  img,
  handle,
  $,
  notify,
} from '../../js/ui.js'
import { gallery } from '../../js/gallery.js'
let likes = new Set(read('likes', []))
const likeButton = (x) =>
  btn(
    'heart',
    t(likes.has(x.id) ? 'unlike' : 'like'),
    `data-like="${e(x.id)}" aria-pressed="${likes.has(x.id)}"`,
    18,
  )
const date = (x) =>
  new Date(x.date + 'T00:00:00').toLocaleDateString(settings.lang === 'ru' ? 'ru-RU' : 'en-GB', {
    month: 'short',
    year: 'numeric',
    day: 'numeric',
  })
export function toolCard(x, preview = false) {
  const soon = x.status === 'Coming Soon'
  const inner = `<div class="tool-symbol">${icon(x.icon, 28)}</div><div class="tool-label"><strong>${tr(x.title)}</strong> <small>${x.version ? 'v' + e(x.version) : ''}</small><p>${tr(x.description)}</p></div><span class="tag">${e(x.status)}</span>${soon || preview ? '' : icon('exit', 17)}`
  if (preview || soon) return '<div class="tool-card planned">' + inner + '</div>'
  if (['page', 'external'].includes(x.mode)) return external(x.url, inner, 'tool-card')
  return go('app/' + x.id, inner, 'tool-card')
}
export function workInfo(x) {
  return `<div class="meta"><small>${e(x.category)} · ${e(date(x))}</small><h2>${tr(x.title)}</h2><p>${tr(x.description)}</p>
 ${x.demo ? '<aside>' + t('sample') + '</aside>' : ''}
 ${x.tools?.length ? `<h4>${t('software')}</h4><p>${x.tools.map(e).join(' · ')}</p>` : ''}
 <div class="chips">${(x.tags || []).map((tag) => '<span>#' + e(tag) + '</span>').join('')}</div>
 ${(x.links || []).map((url, i) => external(url, t('link') + ' ' + (x.links.length > 1 ? i + 1 : '') + icon('exit', 15), 'btn soft')).join('')}</div>`
}
export function mount(root, { path, state, title }) {
  function bindLikes(draw) {
    handle(root, '[data-like]', (el) => {
      const id = el.dataset.like
      if (likes.has(id)) likes.delete(id)
      else likes.add(id)
      if (!store('likes', [...likes])) notify(t('storage'))
      draw()
    })
  }
  if (path.startsWith('work/')) {
    const x = byId('works', path.slice(5))
    if (!x) {
      root.innerHTML = go('lab', t('back'), 'btn soft') + ' ' + t('notfound')
      return
    }
    title(l(x.title))
    root.innerHTML =
      detailBar(state.last || 'lab', path, likeButton(x)) +
      `<div class="detail"><div class="gallery"></div>${workInfo(x)}</div>`
    gallery($('.gallery', root), x)
    bindLikes(() => {
      $('[data-like]', root).outerHTML = likeButton(x)
    })
    return
  }
  state.last = path
  root.innerHTML = tabs({ lab: 'portfolio', 'lab/tools': 'tools' }, path)
  if (path === 'lab/tools') {
    root.insertAdjacentHTML(
      'beforeend',
      '<div class="tool-list">' +
        available('applications')
          .map((x) => toolCard(x))
          .join('') +
        '</div>',
    )
    return
  }
  const filter = (state.filter ??= {
    q: '',
    category: '',
    sort: 'new',
    featured: false,
    liked: false,
    view: read('view', 'grid'),
  })
  const keys = ['q', 'category', 'sort']
  root.insertAdjacentHTML(
    'beforeend',
    `<div class="toolbar filters">
 <label class="find">${icon('search', 18)}<input type="search" name="q" value="${e(filter.q)}" placeholder="${t('findWork')}" aria-label="${t('findWork')}"></label>
 <select aria-label="${t('category')}" name="category">${options(['', ...db.system.artCategories], filter.category, (v) => v || t('all'))}</select>
 <select aria-label="${t('sort')}" name="sort">${options(['new', 'old', 'az'], filter.sort, t)}</select>
 <div class="views">${['grid', 'list'].map((v) => btn(v, t(v), 'data-view="' + v + '"', 18)).join('')}</div></div>
 <div class="toolbar selection"><button data-flag="featured" class="chip">✦ ${t('featured')}</button>
 <button data-flag="liked" class="chip">${icon('heart', 14)}${t('liked')}</button><small class="total" aria-live="polite"></small></div>
 <div class="catalog"></div>`,
  )
  function draw() {
    const rows = available('works').filter(
      (x) =>
        (!filter.category || x.category === filter.category) &&
        (!filter.featured || x.featured) &&
        (!filter.liked || likes.has(x.id)) &&
        [l(x.title), l(x.description), x.category, ...(x.tags || []), ...(x.tools || [])]
          .join(' ')
          .toLowerCase()
          .includes(filter.q.toLowerCase().trim()),
    )
    rows.sort((a, b) =>
      filter.sort === 'az'
        ? l(a.title).localeCompare(l(b.title))
        : a.date.localeCompare(b.date) * (filter.sort === 'old' ? 1 : -1),
    )
    const target = $('.catalog', root)
    target.classList.toggle('rows', filter.view === 'list')
    for (const el of root.querySelectorAll('[data-flag],[data-view]'))
      el.setAttribute(
        'aria-pressed',
        el.dataset.flag ? filter[el.dataset.flag] : el.dataset.view === filter.view,
      )
    $('.total', root).textContent = t('total') + ' · ' + rows.length
    target.innerHTML =
      rows
        .map(
          (x) =>
            `<article>${go('work/' + x.id, `<div class="cover">${img(x)}${x.demo ? '<span>' + t('demo') + '</span>' : ''}</div><div class="caption"><strong>${tr(x.title)}</strong><small>${e(x.category)}</small></div><small class="date">${date(x)}</small>`, 'tile')}${likeButton(x)}</article>`,
        )
        .join('') ||
      `<div class="empty">${t('empty')}<button class="btn soft" data-clear>${t('clear')}</button></div>`
  }
  for (const key of keys)
    $(`[name="${key}"]`, root).oninput = (ev) => {
      filter[key] = ev.target.value
      draw()
    }
  handle(root, '[data-flag]', (el) => {
    const key = el.dataset.flag
    filter[key] = !filter[key]
    draw()
  })
  handle(root, '[data-view]', (el) => {
    filter.view = el.dataset.view
    store('view', filter.view)
    draw()
  })
  handle(root, '[data-clear]', () => {
    for (const key of keys)
      $(`[name="${key}"]`, root).value = filter[key] = key === 'sort' ? 'new' : ''
    filter.liked = filter.featured = false
    draw()
  })
  bindLikes(draw)
  draw()
}
