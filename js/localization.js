import { settings } from './settings.js'
export const db = {},
  dict = {}
export const collections = ['works', 'applications', 'services', 'products', 'socials']
export const t = (key) => dict[settings.lang]?.[key] ?? key
export const l = (value) =>
  typeof value === 'object' && value
    ? value[settings.lang] || value.ru || value.en || ''
    : (value ?? '')
export const available = (key) =>
  db[key].filter((entry) => entry.published && (key !== 'socials' || entry.url))
export const social = (id) => available('socials').find((s) => s.id === id)
export const byId = (key, id) => available(key).find((x) => x.id === id)
export const appTitle = (id) => db.system.apps[id] || t(id)
export const canManage =
  new URLSearchParams(location.search).has('manager') ||
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
export async function load() {
  async function json(path) {
    const res = await fetch('./' + path + '.json')
    if (!res.ok) throw new Error(path)
    return res.json()
  }
  await Promise.all([
    ...[...collections, 'system', 'profile', 'changelog', 'ideas'].map(
      async (name) => (db[name] = await json('data/' + name)),
    ),
    ...['ru', 'en'].map(async (lang) => (dict[lang] = await json('locales/' + lang))),
  ])
}
