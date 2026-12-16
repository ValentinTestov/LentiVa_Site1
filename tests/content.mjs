// Run from the repository root with node --test tests/content.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { valid } from '../apps/manager/schema.js'
import { estimate, money } from '../apps/supply/price.js'
const data = (k) => JSON.parse(readFileSync('data/' + k + '.json', 'utf8'))
const system = data('system')
for (const key of ['works', 'socials', 'applications', 'services', 'products']) {
  test(key + ': schema, unique IDs and files', () => {
    const items = data(key)
    assert.ok(valid(key, items, system))
    for (const x of items) {
      if (!x.published) continue
      for (const src of [x.cover, ...(x.images || []), x.video]) {
        if (src && !src.startsWith('http')) assert.ok(existsSync(src), src)
      }
      if (
        key === 'applications' &&
        x.status !== 'Coming Soon' &&
        ['window', 'fullscreen'].includes(x.mode)
      ) {
        assert.ok(existsSync('apps/tools/' + x.module))
      }
    }
  })
}
test('Translations, contact and shortcuts', () => {
  const keys = (k) => Object.keys(data('../locales/' + k)).sort()
  assert.deepEqual(keys('ru'), keys('en'))
  assert.ok(data('socials').some((x) => x.id === data('profile').contactId && x.published && x.url))
  for (const id of ['core', 'lab', 'supply'])
    assert.ok(system.apps[id] && existsSync('assets/icons/' + id + '.webp'))
})
test('Reject duplicate IDs, unsafe links, bad prices, invalid modules', () => {
  const [x] = data('works')
  assert.ok(!valid('works', [x, x], system))
  assert.ok(!valid('works', [{ ...x, links: ['javascript:void(0)'] }], system))
  assert.ok(!valid('products', [{ ...data('products')[0], price: -1 }], system))
  assert.ok(!valid('applications', [{ ...data('applications')[0], module: '../other.js' }], system))
})
test('Estimate requires every selected rate and charges the background only once', () => {
  const draft = { format: 'portrait', style: 'color', count: 3, bg: 'plain' }
  const rates = { portrait: 10, color: 5, plain: 8 }
  assert.equal(estimate({}, draft), null)
  assert.equal(estimate({ ...rates, color: null }, draft), null)
  assert.equal(estimate(rates, draft), 53)
  assert.equal(estimate(rates, { ...draft, bg: 'none' }), 45)
  assert.equal(estimate(rates, { ...draft, count: 0 }), null)
  assert.equal(money(null, 'RUB', 'ru'), '')
  assert.ok(money(120, 'USD', 'en').includes('120'))
})
