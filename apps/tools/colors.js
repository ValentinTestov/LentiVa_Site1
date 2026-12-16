export const validHex = (value) => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
export const asHex = (rgb) =>
  '#' +
  rgb
    .map((x) => Math.round(x).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()
export const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export function hslOf(hex) {
  const [r, g, b] = rgbOf(hex).map((n) => n / 255)
  const hi = Math.max(r, g, b),
    lo = Math.min(r, g, b),
    range = hi - lo,
    l = (lo + hi) / 2
  const h = !range
    ? 0
    : hi === r
      ? (g - b) / range
      : hi === g
        ? (b - r) / range + 2
        : (r - g) / range + 4
  return [(h * 60 + 360) % 360, range ? (100 * range) / (1 - Math.abs(2 * l - 1)) : 0, l * 100]
}
export function hslHex(h, s, l) {
  const a = (s / 100) * Math.min(l, 100 - l)
  return asHex(
    [0, 8, 4].map((n) => {
      const k = (n + (((h % 360) + 360) % 360) / 30) % 12
      return 2.55 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
    }),
  )
}
export function formatColor(c, fmt) {
  if (fmt === 'RGB') return 'rgb(' + rgbOf(c).join(', ') + ')'
  if (fmt === 'HSL') {
    const [h, s, l] = hslOf(c).map(Math.round)
    return 'hsl(' + h + ', ' + s + '%, ' + l + '%)'
  }
  return c
}
function luminance(c) {
  const channel = rgbOf(c)
    .map((n) => n / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return channel.reduce((sum, num, i) => sum + [0.2126, 0.7152, 0.0722][i] * num, 0)
}
export function contrast(x, y) {
  const a = luminance(x),
    b = luminance(y)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
export function onColor(c) {
  return contrast(c, '#FFFFFF') > contrast(c, '#000000') ? '#FFFFFF' : '#000000'
}
export function bestPair(colors) {
  let pair = [0, 1],
    max = 0
  colors.forEach((a, i) =>
    colors.slice(i + 1).forEach((b, k) => {
      const v = contrast(a, b)
      if (v > max) {
        max = v
        pair = [i, i + k + 1]
      }
    }),
  )
  return pair
}

export const schemes = {
  mixed: null,
  mono: [0],
  nearby: [0, 28, -28, 55, -55],
  opposite: [0, 180],
  split: [0, 150, 210],
  triad: [0, 120, 240],
  square: [0, 90, 180, 270],
}
export const moods = {
  balanced: [70, 15, 94],
  pastel: [68, 64, 94],
  muted: [28, 21, 83],
  bright: [91, 23, 84],
  noir: [49, 7, 45],
}
export function harmonize(colors, locked, scheme, mood) {
  const anchor = locked.findIndex(Boolean)
  const [base, sat] = anchor >= 0 ? hslOf(colors[anchor]) : [Math.random() * 360, 75]
  const [strength, low, high] = moods[mood]
  const angles = schemes[scheme] || [
    0,
    18 + Math.random() * 22,
    147 + Math.random() * 45,
    214 + Math.random() * 38,
    310,
  ]
  return colors.map((color, i) => {
    if (locked[i]) return color
    const index = anchor < 0 ? i : (i - anchor + colors.length) % colors.length
    const hue = base + angles[index % angles.length]
    const L = low + ((high - low) * i) / (colors.length - 1)
    const S = scheme === 'mono' && anchor >= 0 ? sat : strength
    return hslHex(hue, Math.min(100, S * (0.8 + 0.36 * Math.random())), L + Math.random() * 7 - 3.5)
  })
}

// Quantize a small local sample into weighted RGB cells, then refine the
// most distinct centres. A flat image gives one colour, not invented hues.
export function extract(pixels, count) {
  const cells = new Map()
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i],
      g = pixels[i + 1],
      b = pixels[i + 2],
      a = pixels[i + 3]
    if (a < 80) continue
    const key = (r >> 3) * 1024 + (g >> 3) * 32 + (b >> 3)
    const bin = cells.get(key) || [0, 0, 0, 0]
    bin[0] += r
    bin[1] += g
    bin[2] += b
    bin[3]++
    cells.set(key, bin)
  }
  const bins = Array.from(cells.values(), ([r, g, b, n]) => ({ c: [r / n, g / n, b / n], n })).sort(
    (a, b) => b.n - a.n,
  )
  if (!bins.length || count < 1) return []
  const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
  const centers = [bins[0].c]
  while (centers.length < Math.min(count, bins.length)) {
    let best = 0,
      newC
    for (const { c, n } of bins) {
      const score = Math.min(...centers.map((v) => dist(v, c))) * Math.sqrt(n)
      if (score > best) {
        best = score
        newC = c
      }
    }
    if (!newC) break
    centers.push(newC)
  }
  for (let pass = 0; pass < 8; pass++) {
    const sums = centers.map(() => [0, 0, 0, 0])
    for (const { c, n } of bins) {
      let index = 0
      for (let j = 1; j < centers.length; j++)
        if (dist(centers[j], c) < dist(centers[index], c)) index = j
      const sum = sums[index]
      c.forEach((v, k) => (sum[k] += v * n))
      sum[3] += n
    }
    sums.forEach(([r, g, b, n], j) => {
      if (n) centers[j] = [r / n, g / n, b / n]
    })
  }
  return centers.map(asHex).sort((a, b) => luminance(a) - luminance(b))
}
