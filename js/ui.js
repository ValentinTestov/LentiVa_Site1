import { l, t } from './localization.js'
import { icon } from './icons.js'
export { icon }
export const $ = (s, parent = document) => parent.querySelector(s)
export const e = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const tr = (x) => e(l(x))
export function safe(value, local = false) {
  if (typeof value !== 'string' || !value.trim()) return ''
  try {
    const url = new URL(value, location.href)
    if (!['https:', 'http:'].includes(url.protocol)) return ''
    return local || /^https?:\/\//i.test(value) ? value : ''
  } catch {
    return ''
  }
}
export const external = (url, inner, cls = '', label = '') =>
  safe(url, true)
    ? `<a class="${cls}" href="${e(url)}" target="_blank" rel="noopener noreferrer"${label ? ' aria-label="' + e(label) + '" title="' + e(label) + '"' : ''}>${inner}</a>`
    : ''
export const img = (x, cls = '', lazy = true) =>
  `<img ${lazy ? 'loading="lazy"' : ''} class="${cls}" src="${e(safe(x.cover, true) || './favicon.svg')}" alt="${tr(x.title)}">`
export const btn = (name, label, attr, size = 20) =>
  `<button type="button" class="icon-btn" title="${e(label)}" aria-label="${e(label)}" ${attr}>${icon(name, size)}</button>`
export const go = (path, label, cls = '') =>
  `<button type="button" class="${cls}" data-go="${e(path)}">${label}</button>`
export const options = (list, value, translate = (k) => k) =>
  list
    .map(
      (k) => `<option value="${e(k)}" ${value === k ? 'selected' : ''}>${e(translate(k))}</option>`,
    )
    .join('')
export const tabs = (items, current) =>
  `<div class="tabs">${Object.entries(items)
    .map(([path, key]) => go(path, t(key), current === path ? 'selected' : ''))
    .join('')}</div>`
export function handle(root, selector, cb, type = 'click') {
  root.addEventListener(type, (event) => {
    const el = event.target.closest(selector)
    if (el && root.contains(el)) cb(el, event)
  })
}
let notice
export function notify(message) {
  const node = $('#notice')
  node.textContent = message
  node.classList.add('show')
  clearTimeout(notice)
  notice = setTimeout(() => node.classList.remove('show'), 2500)
}
export async function copy(value) {
  try {
    await navigator.clipboard.writeText(value)
    notify(t('copied'))
  } catch {
    window.prompt(t('manual'), value)
  }
}
export function share(path) {
  const url = new URL(location.href)
  url.hash = path
  url.search = ''
  copy(url.href)
}
export function detailBar(back, path, extra = '') {
  return `<div class="toolbar">${go(back, icon('back') + t('back'), 'btn soft')}<i class="spacer"></i>${extra}${btn('share', t('share'), 'data-share="' + e(path) + '"')}</div>`
}
