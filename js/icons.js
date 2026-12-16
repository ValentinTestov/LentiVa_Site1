const shapes = {
  medal:
    '<path d="m8 13-3 8 4-1 2 2 1-6m4-3 3 8-4-1-2 2-1-6"/><circle cx="12" cy="8.5" r="6.5"/><path d="m9.4 8.5 1.8 1.8 3.5-3.6"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 1 1 10 0v3M12 15v2"/>',
  unlock:
    '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 0 1 10-1M12 15v2"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M8 16h.01M12 12h.01M16 8h.01M16 16h.01" stroke-width="3"/>',
  shuffle:
    '<path d="M3 6h2q3 0 7 6t7 6h2m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-6q2-3 4-3h2m-3-3 3 3-3 3"/>',
  refresh: '<path d="M20 5v6h-6M4 19v-6h6M4 9a8 8 0 0 1 15-1l1 3M4 13l1 3a8 8 0 0 0 15-1"/>',
  contrast:
    '<circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3v18a9 9 0 0 0 0-18Z"/>',
  flip: '<path d="M12 2v20M9 6 2 18h7zm6 0 7 12h-7z"/>',
  play: '<path d="m6 4 14 8-14 8Z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  skip: '<path d="M19 4v16M4 5l11 7-11 7Z"/>',
  export: '<path d="M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5"/>',
  map: '<path d="M12 22S4 15 4 9a8 8 0 1 1 16 0q0 6-8 13Z"/><circle cx="12" cy="9" r="3"/>',
  spark: '<path d="M11 3Q10 12 2 13q8 1 9 9 1-8 9-9-8-1-9-10ZM19 2v6m-3-3h6"/>',
  edit: '<path d="M4 16 16 4l4 4L8 20H4zm10-9 3 3"/>',
  logo: '<path fill="currentColor" stroke="none" d="M0 20 9 4h6L6 20zm9 0 9-16h6l-9 16z"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5.5 5.5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.7"/><rect x="14" y="3" width="7" height="7" rx="1.7"/><rect x="3" y="14" width="7" height="7" rx="1.7"/><rect x="14" y="14" width="7" height="7" rx="1.7"/>',
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1"/>',
  heart: '<path d="M12 21C4 15 2 12 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 4-2 7-10 13Z"/>',
  settings:
    '<circle cx="12" cy="12" r="3.4"/><path d="m10 2-.6 2.4-2 .9L5 4.2 2.5 8l2 2v4l-2 2L5 19.8l2.4-1.1 2 .9L10 22h4l.6-2.4 2-.9 2.4 1.1 2.5-3.8-2-2v-4l2-2L19 4.2l-2.4 1.1-2-.9L14 2z"/>',
  sliders:
    '<path d="M3 7h4m6 0h8M3 17h8m6 0h4"/><circle cx="10" cy="7" r="3"/><circle cx="14" cy="17" r="3"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
  mute: '<path d="M2 9h4l6-5v16l-6-5H2zM16 9l6 6m0-6-6 6"/>',
  globe:
    '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/>',
  prev: '<path d="m15 6-6 6 6 6"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  back: '<path d="M21 12H3m7 7-7-7 7-7"/>',
  exit: '<path d="M5 19 19 5M6 5h13v13"/>',
  image:
    '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 17 5-5 4 4 5-6 5 6"/><circle cx="9" cy="9" r="1"/>',
  min: '<path d="M5 12h14"/>',
  max: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  restore: '<path d="M9 7V4h11v11h-3"/><rect x="4" y="8" width="12" height="12" rx="1"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  share: '<path d="m10 14 4-4m-5 0 5-5a4 4 0 1 1 6 6l-3 3m-2 0-5 5a4 4 0 1 1-6-6l3-3"/>',
  view: '<path d="M3 9V3h6m6 0h6v6M9 21H3v-6m18 0v6h-6"/>',
  history: '<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l3 1"/>',
  user: '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2z"/>',
  bag: '<path d="M4 7h16l1 14H3zm4 0a4 4 0 1 1 8 0"/>',
  palette:
    '<path d="M12 2a10 10 0 0 0 0 20q3 0 2-3c-1-3 1-4 4-4 7 0 5-13-6-13Z"/><path stroke-width="3" d="M7 10h.01M12 7h.01M17 10h.01"/>',
  ideas: '<path d="M9 18c0-5-4-4-4-10a7 7 0 0 1 14 0c0 6-4 5-4 10Zm0 4h6"/>',
  timer: '<circle cx="12" cy="14" r="8"/><path d="M12 9v5l3 1M10 2h4m-2 0v4"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  light:
    '<circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1"/>',
  dark: '<path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>',
  plane: '<path d="m2 11 20-8-5 18-7-6-4 2-.4-4zM6 13l10-6-6 8"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
}
const brands =
  'artstation behance bluesky github instagram itchdotio pinterest telegram threads tiktok twitch vk x youtube'.split(
    ' ',
  )
export function icon(name, size = 20) {
  const path = brands.includes(name)
    ? '<use href="./assets/icons/brands.svg#' + name + '"/>'
    : Object.hasOwn(shapes, name)
      ? shapes[name]
      : shapes.grid
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${brands.includes(name) ? 0 : 1.85}" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`
}
