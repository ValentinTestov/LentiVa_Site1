export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('lv.' + key)) ?? fallback
  } catch {
    return fallback
  }
}
export function store(key, value) {
  try {
    localStorage.setItem('lv.' + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
const defaults = { lang: 'ru', theme: 'brand', wallpaper: 'signal', effects: 70, sound: false }
export const settings = { ...defaults, ...read('settings', {}) }
if (!['ru', 'en'].includes(settings.lang)) settings.lang = 'ru'
export const reduced = matchMedia('(prefers-reduced-motion: reduce)')
export function apply() {
  const root = document.documentElement
  root.lang = settings.lang
  root.dataset.theme = settings.theme
  root.dataset.wall = settings.wallpaper
  root.dataset.motion =
    reduced.matches ||
    !settings.effects ||
    navigator.connection?.saveData ||
    navigator.deviceMemory < 3
      ? 'off'
      : 'on'
  root.style.setProperty('--fx', settings.effects / 100)
  document.querySelector('meta[name="theme-color"]').content =
    settings.theme === 'dark' ? '#18191b' : '#f5f5f3'
}
export function set(key, value) {
  if (key === 'reset') Object.assign(settings, defaults)
  else settings[key] = value
  apply()
  const ok = store('settings', settings)
  document.dispatchEvent(new CustomEvent('preference', { detail: { key, ok } }))
}
reduced.addEventListener?.('change', apply)
apply()
