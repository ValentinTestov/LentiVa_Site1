import { fees } from '../supply/price.js'

export const statuses = ['Stable', 'Beta', 'Experimental', 'Coming Soon']
export const modes = ['window', 'fullscreen', 'page', 'external']
export const availability = ['request', 'available', 'soon', 'sold']
export const collectionsWithMedia = ['works', 'services', 'products']

export function fields(key, system) {
  const common = { id: 'id', title: key === 'socials' ? 'text' : 'bi' }
  if (key === 'socials') return { ...common, url: 'url', icon: 'text', published: 'bool' }
  common.description = 'long'
  const media = { cover: 'path', images: 'array' }
  if (key === 'works')
    return {
      ...common,
      category: system.artCategories,
      date: 'date',
      ...media,
      video: 'path',
      tags: 'array',
      tools: 'array',
      links: 'array',
      featured: 'bool',
      demo: 'bool',
      published: 'bool',
    }
  if (key === 'applications')
    return {
      ...common,
      version: 'text',
      status: statuses,
      mode: modes,
      module: 'text',
      url: 'path',
      icon: 'text',
      published: 'bool',
    }
  return {
    ...common,
    category: system.supplyCategories,
    ...media,
    variants: 'array',
    price: 'money',
    currency: 'text',
    status: availability,
    url: 'url',
    ...(key === 'services' ? { configurator: 'bool', rates: 'rates' } : {}),
    published: 'bool',
  }
}
export function blank(key) {
  const item = { id: '', title: '', published: false }
  if (key === 'applications')
    Object.assign(item, { status: 'Coming Soon', mode: 'window', icon: 'grid' })
  if (key === 'works') item.date = new Date().toISOString().slice(0, 10)
  if (key === 'services' || key === 'products')
    Object.assign(item, { currency: 'RUB', status: key === 'services' ? 'request' : 'soon' })
  return item
}
const money = (v) => v == null || (Number.isFinite(v) && v >= 0)
function url(value, relative = false) {
  if (typeof value !== 'string' || !value.trim() || (!relative && !/^https?:\/\//i.test(value)))
    return false
  try {
    return ['http:', 'https:'].includes(new URL(value, 'https://localhost/').protocol)
  } catch {
    return false
  }
}
const text = (s) => typeof s === 'string'
function bilingual(v) {
  return text(v) || (!!v && text(v.en) && text(v.ru))
}
export function valid(key, rows, system) {
  if (!Array.isArray(rows) || new Set(rows.map((r) => r?.id)).size !== rows.length) return false
  return rows.every((x) => {
    if (
      !x ||
      !text(x.id) ||
      !/^[\w-]+$/.test(x.id) ||
      typeof x.published !== 'boolean' ||
      !bilingual(x.title) ||
      !(text(x.title) ? x.title : x.title.ru || x.title.en).trim()
    )
      return false
    if (x.url && !url(x.url, key === 'applications' && x.mode === 'page')) return false
    if (x.icon != null && !text(x.icon)) return false
    if (key === 'socials') return text(x.title) && (!x.published || !!x.url)
    if (!bilingual(x.description)) return false
    if (key === 'applications') {
      if (!statuses.includes(x.status) || !modes.includes(x.mode)) return false
      if (x.status === 'Coming Soon' || !x.published) return true
      return ['page', 'external'].includes(x.mode) ? !!x.url : /^[\w-]+\.js$/.test(x.module)
    }
    if (!url(x.cover, true) || (x.video && !url(x.video, true))) return false
    for (const prop of ['images', 'links', 'variants', 'tools', 'tags']) {
      if (x[prop] != null && (!Array.isArray(x[prop]) || !x[prop].every(text))) return false
    }
    if (x.images?.some((v) => !url(v, true)) || x.links?.some((v) => !url(v))) return false
    if (key === 'works')
      return (
        system.artCategories.includes(x.category) &&
        text(x.date) &&
        /^\d{4}-\d\d-\d\d$/.test(x.date) &&
        Number.isFinite(Date.parse(x.date))
      )
    return (
      system.supplyCategories.includes(x.category) &&
      availability.includes(x.status) &&
      money(x.price) &&
      /^[A-Z]{3}$/.test(x.currency) &&
      fees.every((k) => money(x.rates?.[k]))
    )
  })
}
