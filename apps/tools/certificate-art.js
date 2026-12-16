import { db, l, t } from '../../js/localization.js'
import { settings } from '../../js/settings.js'

const ink = '#161618'
const font = 'Inter, Arial, sans-serif'
const mono = 'Consolas, "Liberation Mono", monospace'
const pad = (n) => String(n).padStart(2, '0')
export function displayDay(day) {
  return new Date(day + 'T12:00:00').toLocaleDateString(
    settings.lang === 'ru' ? 'ru-RU' : 'en-GB',
    { day: '2-digit', month: '2-digit', year: 'numeric' },
  )
}

export async function loadArtwork() {
  const img = new Image()
  img.src = new URL('../../assets/wallpapers/signal.webp', import.meta.url).href
  await Promise.all([img.decode(), document.fonts.load('750 40px Inter', 'LentiVa Сертификат')])
  return img
}

// Reuse the site's Signal wallpaper. Map its orange ink to the selected
// edition's spot colour, preserving the original black linework and paper.
export function printArtwork(img, color) {
  const art = document.createElement('canvas')
  art.width = img.naturalWidth
  art.height = img.naturalHeight
  const ctx = art.getContext('2d')
  ctx.drawImage(img, 0, 0)
  const frame = ctx.getImageData(0, 0, art.width, art.height)
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
  const d = frame.data
  for (let i = 0; i < d.length; i += 4) {
    const base = d[i + 2],
      red = d[i] - base
    if (red < 9) continue
    for (let j = 0; j < 3; j++) d[i + j] = base + (red * rgb[j]) / 255
  }
  ctx.putImageData(frame, 0, 0)
  return art
}

export function cleanName(value) {
  return Array.from(
    value
      .normalize('NFC')
      .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '')
      .replace(/\s+/g, ' ')
      .trim(),
  )
    .slice(0, 48)
    .join('')
}

export function drawCertificate(canvas, art, level, award, name, scale = 1) {
  canvas.width = 1684 * scale
  canvas.height = 1191 * scale
  const g = canvas.getContext('2d', { alpha: false })
  g.scale(scale, scale)
  const lines = []
  const i = db.system.poseLevels.findIndex((x) => x.id === level.id)
  const color = level.color
  const label = l(level.title)
  const learner = cleanName(name) || t('poseGuest')
  function text(
    value,
    x,
    y,
    size,
    weight = 600,
    max = 900,
    paint = ink,
    face = font,
    tracking = 0,
  ) {
    g.fillStyle = paint
    const setFont = () => {
      g.font = weight + ' ' + size + 'px ' + face
      if ('letterSpacing' in g) g.letterSpacing = tracking + 'px'
    }
    setFont()
    if (g.measureText(value).width > max) {
      size = Math.max(19, Math.floor((size * max) / g.measureText(value).width))
      if (tracking < 0) tracking = Math.max(-size * 0.045, tracking)
      setFont()
    }
    g.fillText(value, x, y, max)
    lines.push({ text: value, x, y, size, width: Math.min(max, g.measureText(value).width) })
  }
  function rect(x, y, w, h, paint) {
    g.fillStyle = paint
    g.fillRect(x, y, w, h)
  }
  function slash(x, y, w, h, slant, paint) {
    g.beginPath()
    g.moveTo(x, y + h)
    g.lineTo(x + slant, y)
    g.lineTo(x + slant + w, y)
    g.lineTo(x + w, y + h)
    g.closePath()
    g.fillStyle = paint
    g.fill()
  }
  rect(0, 0, 1684, 1191, 'white')
  g.drawImage(art, 862, 0, 822, Math.round((822 * art.height) / art.width))
  const fade = g.createLinearGradient(861, 0, 943, 0)
  fade.addColorStop(0, '#fff')
  fade.addColorStop(1, '#ffffff00')
  rect(861, 0, 83, 1000, fade)
  slash(80, 77, 21, 56, 32, color)
  slash(111, 77, 21, 56, 32, color)
  text(db.system.name, 181, 125, 48, 810, 336, ink, font, -2.7)
  text(
    'LAB   /   ' + pad(i + 1) + ' — ' + pad(db.system.poseLevels.length),
    604,
    117,
    23,
    650,
    214,
    ink,
    mono,
  )
  rect(80, 174, 733, 2, ink)
  text(t('poseTitle'), 73, 320, 117, 785, 748, ink, font, -6.5)
  rect(80, 366, 733, 81, color)
  for (let j = 0; j < 4; j++) slash(105 + j * 17, 388, 11, 37, 17, j <= i ? ink : '#14141530')
  text(label, 209, 422, 46, 720, 430, ink, font, -1.9)
  text(pad(level.hours) + ' ' + t('poseHours'), 677, 419, 36, 700, 120, ink, mono, -1.7)
  const caption = (value, x, y, max = 600, paint = '#55565c') =>
    text(value.toUpperCase(), x, y, 22, 650, max, paint, mono, 1)
  caption(t('poseRecipient'), 80, 567)
  const nameWidth = 740
  g.font = '735 78px ' + font
  if (g.measureText(learner).width > 1180) {
    const middle = Math.ceil(learner.length / 2)
    const split = learner.indexOf(' ', middle - 5)
    const at =
      split > 0 && split < middle + 7
        ? split
        : Array.from(learner)
            .slice(0, Math.ceil(Array.from(learner).length / 2))
            .join('').length
    text(learner.slice(0, at).trim(), 77, 636, 52, 735, nameWidth, ink, font, -1.5)
    text(learner.slice(at).trim(), 77, 701, 52, 735, nameWidth, ink, font, -1.5)
  } else text(learner, 76, 688, 78, 735, nameWidth, ink, font, -3.3)
  rect(80, 738, 733, 2, '#bcbcc1')
  text(t('poseIssued').replace('{hours}', level.hours), 80, 819, 36, 545, 753, ink, font, -1.2)
  text(t('poseIssuedAt'), 80, 870, 36, 545, 753, ink, font, -1.2)
  if (!award) {
    rect(1090, 824, 594, 100, ink)
    text(t('poseSample').toUpperCase() + '   /   DEMO', 1130, 887, 38, 700, 480, color, mono, 1.2)
  }
  rect(0, 991, 1684, 200, ink)
  rect(0, 991, 1684, 8, color)
  const footer = (key, value, x, max) => {
    caption(t(key), x, 1065, max, '#bcbdc5')
    text(value, x, 1124, 38, 650, max, '#fff', font, -1.4)
  }
  footer('poseDate', award ? displayDay(award.day) : '—', 80, 305)
  footer('poseAuthor', db.profile.name, 452, 380)
  footer('poseNumber', award ? 'LV-' + pad(level.hours) + '-' + award.number : 'DEMO', 903, 414)
  for (let j = 0; j < 10; j++) slash(1370 + j * 18, 1050, 10, 75, 37, color)
  return { canvas, lines }
}
