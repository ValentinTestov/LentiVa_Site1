import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { create, play, advance } from '../apps/tools/clock.js'
import {
  hour,
  progressOf,
  createJournal,
  recordInterval,
  consumePose,
} from '../apps/tools/practice.js'

const levels = JSON.parse(readFileSync('data/system.json', 'utf8')).poseLevels
const empty = () => progressOf(null, levels)
const serial = () => 'A1B2C3D4'
const start = new Date(2026, 0, 1, 13).getTime()

test('Only a running quick pose earns time. Pause, skip and late updates are capped.', () => {
  for (const mode of ['pomodoro', 'clockMode']) {
    const other = create(mode)
    play(other, start)
    assert.equal(consumePose(other, start + 4000), 0)
  }
  const pose = create('quick', { seconds: 10 })
  pose.order = [0, 1]
  assert.equal(consumePose(pose, start + 5000), 0)
  play(pose, start)
  assert.equal(consumePose(pose, start + 1250), 1250)
  assert.equal(consumePose(pose, start + 1250), 0)
  assert.equal(pose.left, 8750)
  pose.end = 0
  assert.equal(consumePose(pose, start + 60000), 0)
  play(pose, start + 60000)
  assert.equal(consumePose(pose, start + 61000), 1000)
  pose.end = 0
  advance(pose)
  play(pose, start + 62000)
  assert.equal(consumePose(pose, start + 80000), 10000)
  assert.equal(consumePose(pose, start + 81000), 0)
})
test('All four cumulative thresholds unlock on the exact millisecond, once per level', () => {
  assert.deepEqual(
    levels.map((v) => [v.hours, v.title.ru]),
    [
      [5, 'Новичок'],
      [25, 'Практик'],
      [50, 'Продвинутый'],
      [100, 'Мастер'],
    ],
  )
  const progress = empty()
  for (const [index, level] of levels.entries()) {
    const boundary = level.hours * hour
    const prior = recordInterval(
      progress,
      boundary - 1 - progress.ms,
      start + boundary - 1,
      levels,
      serial,
    )
    assert.deepEqual(prior.awards, [])
    const reached = recordInterval(progress, 1, start + boundary, levels, serial)
    assert.deepEqual(reached.awards, [level])
    const restored = progressOf(JSON.parse(JSON.stringify(progress)), levels)
    assert.deepEqual(restored.earned, progress.earned)
    assert.equal(Object.keys(restored.earned).length, index + 1)
    assert.equal(restored.earned[level.id].number, serial())
  }
  const all = JSON.stringify(progress.earned)
  assert.equal(recordInterval(progress, hour, start + 101 * hour, levels, serial).awards.length, 0)
  assert.equal(JSON.stringify(progress.earned), all)
  assert.equal(progress.earned.beginner.day, '2026-01-01')
})
test('Overlapping sessions never double credit the same time interval', () => {
  const progress = empty()
  assert.equal(recordInterval(progress, 1000, start, levels).credited, 1000)
  assert.equal(recordInterval(progress, 1000, start, levels).credited, 0)
  assert.equal(recordInterval(progress, 1000, start + 250, levels).credited, 250)
  assert.equal(recordInterval(progress, 1000, start - 300, levels).credited, 0)
  assert.equal(progress.ms, 1250)
})
test('Guest records survive reloads, omit names and recover from storage denial', () => {
  let persisted = null,
    denied = true
  const read = () => persisted
  const save = (key, data) => {
    if (denied) return false
    persisted = JSON.parse(JSON.stringify(data))
    return true
  }
  const journal = createJournal(levels, read, save)
  journal.record(1000, start)
  assert.equal(journal.unsaved, true)
  assert.equal(journal.get().ms, 1000)
  denied = false
  journal.record(500, start + 500)
  assert.equal(journal.unsaved, false)
  assert.deepEqual(createJournal(levels, read, save).get(), {
    ms: 1500,
    through: start + 500,
    earned: {},
  })
  assert.deepEqual(
    progressOf({ ms: -5, earned: { master: { day: 'bad', number: 'bad' } } }, levels),
    empty(),
  )
})
