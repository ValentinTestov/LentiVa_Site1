import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  hslOf,
  hslHex,
  validHex,
  formatColor,
  onColor,
  contrast,
  bestPair,
  harmonize,
  schemes,
  moods,
  extract,
} from '../apps/tools/colors.js'
import {
  timeLabel,
  orderOf,
  create,
  tick,
  play,
  pause,
  reset,
  advance,
} from '../apps/tools/clock.js'

test('Colour spaces, WCAG contrast and best pair', () => {
  assert.equal(contrast('#000000', '#FFFFFF'), 21)
  assert.equal(contrast('#fffefe', '#fffefe'), 1)
  assert.ok(contrast('#777777', '#FFFFFF') < 4.5)
  assert.ok(contrast('#767676', '#FFFFFF') > 4.5)
  assert.deepEqual(bestPair(['#808080', '#ffffff', '#000000']), [1, 2])
  for (const c of ['#000000', '#FFFFFF', '#BC457F', '#AAEE44', '#FF0000', '#7C7C7C']) {
    assert.equal(hslHex(...hslOf(c)), c)
    assert.ok(contrast(c, onColor(c)) >= 4.5)
  }
  assert.equal(formatColor('#0000FF', 'HSL'), 'hsl(240, 100%, 50%)')
  assert.equal(formatColor('#01ABFF', 'RGB'), 'rgb(1, 171, 255)')
})
test('Harmonies always retain pinned swatches and produce valid colours', () => {
  for (const scheme of Object.keys(schemes))
    for (const mood of Object.keys(moods)) {
      for (let n = 3; n <= 8; n++) {
        const colors = Array(n).fill('#0088FF')
        const result = harmonize(
          colors,
          colors.map((_, i) => i === 1 || i === 4),
          scheme,
          mood,
        )
        assert.equal(result.length, n)
        assert.ok(result.every(validHex))
        assert.equal(result[1], colors[1])
        assert.equal(result[4], colors[4])
      }
    }
})
test('Palette extraction ignores transparent pixels and does not invent extra colours', () => {
  const pixels = new Uint8ClampedArray([
    0, 255, 0, 0, 255, 0, 0, 255, 0, 0, 255, 255, 0, 0, 255, 255,
  ])
  assert.deepEqual(extract(pixels, 5), ['#0000FF', '#FF0000'])
  assert.deepEqual(extract(pixels.slice(0, 4), 1), [])
  assert.deepEqual(extract(pixels.slice(8), 1), ['#0000FF'])
})
test('Roulette provides bilingual choices for every field and genre', () => {
  const deck = JSON.parse(readFileSync('data/ideas.json', 'utf8'))
  for (const key of ['hero', 'action', 'place', 'lighting', 'challenge']) {
    assert.ok(deck[key].every((x) => x.ru.trim() && x.en.trim()))
    for (const genre of ['urban', 'fantasy', 'future', 'nature']) {
      const choices = deck[key].filter((x) => !x.genre || x.genre === genre)
      assert.ok(new Set(choices.map((x) => x.ru)).size >= 2)
    }
  }
})
test('Timer pause, resume, expiry and bounded stored options', () => {
  assert.equal(timeLabel(3602), '01:00:02')
  assert.equal(timeLabel(5), '00:05')
  assert.equal(create('quick', { passes: 99 }).passes, 5)
  const c = create('clockMode', { duration: 10 })
  play(c, 1000)
  assert.equal(tick(c, 2250), false)
  assert.equal(c.left, 8750)
  pause(c, 3000)
  tick(c, 50000)
  assert.equal(c.left, 8000)
  play(c, 50000)
  assert.equal(tick(c, 58000), true)
  assert.ok(c.done && !c.end)
  reset(c)
  assert.equal(c.left, 10000)
})
test('Pomodoro catches up to real deadlines, then takes a long break after a full cycle', () => {
  const c = create('pomodoro', { focus: 1, rest: 1, longRest: 2, cycles: 2 })
  play(c, 1000)
  tick(c, 61000)
  assert.equal(c.phase, 'rest')
  assert.equal(c.completed, 1)
  tick(c, 182000)
  assert.equal(c.completed, 2)
  assert.equal(c.phase, 'longRest')
  assert.equal(c.left, 119000)
  tick(c, 301000)
  assert.equal(c.round, 1)
  assert.equal(c.phase, 'focus')
  assert.equal(c.completed, 2)
})
test('Manual Pomodoro waits for start and counts only full focus intervals', () => {
  const c = create('pomodoro', { autoNext: false })
  play(c, 1000)
  tick(c, 2000000)
  assert.ok(!c.end)
  assert.equal(c.phase, 'rest')
  assert.equal(c.left, 300000)
  advance(c)
  advance(c)
  assert.equal(c.completed, 1)
})
test('A sketch series visits each reference once per pass and stops on time', () => {
  for (const n of [1, 2, 25]) {
    const order = orderOf(n, 5, true)
    for (let i = 0; i < 5; i++) {
      assert.equal(new Set(order.slice(i * n, (i + 1) * n)).size, n)
      if (n > 1 && i) assert.notEqual(order[i * n - 1], order[i * n])
    }
  }
  const c = create('quick', { seconds: 5 })
  c.order = orderOf(3, 2, false)
  assert.deepEqual(c.order, [0, 1, 2, 0, 1, 2])
  play(c, 1000)
  tick(c, 12340)
  assert.equal(c.index, 2)
  assert.equal(c.left, 3660)
  tick(c, 31000)
  assert.ok(c.done && !c.end)
})
