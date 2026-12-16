import { t, l } from './localization.js'
import { $, btn, e, img, handle, safe, tr } from './ui.js'

// One media renderer for work, product, service and local preview.
export function gallery(root, item) {
  const list = [...new Set([item.cover, ...(item.images || [])].filter((x) => safe(x, true)))]
  if (item.video && safe(item.video, true)) list.push(item.video)
  if (!list.length) {
    root.innerHTML = img(item)
    return
  }
  const viewer = $('#viewer')
  let current = 0,
    startX = 0
  const media = (i, large = false) => {
    const url = list[i]
    return url === item.video
      ? `<video controls playsinline preload="metadata" aria-label="${tr(item.title)}" src="${e(url)}"></video>`
      : `<button class="show-media" aria-label="${t(large ? 'close' : 'view')}"><img src="${e(url)}" alt="${tr(item.title)}"></button>`
  }
  function draw() {
    root.innerHTML = `<figure class="frame">${media(current)}${list[current] === item.video ? '' : btn('view', t('view'), 'data-zoom', 16)}</figure>
   ${list.length > 1 ? `<div class="thumbnails">${list.map((url, i) => `<button aria-label="${url === item.video ? t('video') : i + 1}" aria-pressed="${i === current}" data-slide="${i}">${url === item.video ? '▶' : img({ cover: url, title: item.title })}</button>`).join('')}</div>` : ''}`
  }
  function zoom(delta = 0) {
    current = (current + delta + list.length) % list.length
    viewer.innerHTML =
      media(current, true) +
      btn('close', t('close'), 'data-exit') +
      (list.length > 1
        ? btn('prev', t('prev'), 'data-delta="-1"') +
          btn('next', t('next'), 'data-delta="1"') +
          `<small>${current + 1} / ${list.length}</small>`
        : '')
    viewer.setAttribute('aria-label', l(item.title) || t('view'))
    viewer.onkeydown = (ev) => {
      if (ev.target.tagName === 'VIDEO') return
      if (ev.key === 'ArrowLeft') zoom(-1)
      if (ev.key === 'ArrowRight') zoom(1)
    }
    viewer.onclick = (ev) => {
      const next = ev.target.closest('[data-delta]')
      if (next) zoom(Number(next.dataset.delta))
      else if (!ev.target.closest('video')) viewer.close()
    }
    viewer.ontouchstart = (ev) => (startX = ev.touches[0].clientX)
    viewer.ontouchend = (ev) => {
      const dx = ev.changedTouches[0].clientX - startX
      if (Math.abs(dx) > 60) zoom(dx < 0 ? 1 : -1)
    }
    viewer.onclose = () => {
      viewer.replaceChildren()
      draw()
    }
    if (!viewer.open) viewer.showModal()
  }
  handle(root, '[data-slide]', (el) => {
    current = Number(el.dataset.slide)
    draw()
  })
  handle(root, '.show-media,[data-zoom]', () => zoom())
  draw()
}
