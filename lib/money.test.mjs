import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toPaise, inr, cleanTagName, groupOf, rangeOf, summarize, addMonths, isDay } from './money.js'

test('amounts parse to paise and print in Indian grouping', () => {
  assert.equal(toPaise('1,240.5'), 124050)
  assert.equal(toPaise('₹500'), 50000)
  assert.equal(toPaise('0'), null)
  assert.equal(toPaise('abc'), null)
  assert.equal(inr(12400000), '₹1,24,000')
  assert.equal(inr(18050), '₹180.50')
})

test('tag names and groups', () => {
  assert.equal(cleanTagName(' Food Office '), 'food-office')
  assert.equal(cleanTagName('travel--bike!'), 'travel-bike')
  assert.equal(groupOf('travel-bike'), 'travel')
  assert.equal(groupOf('clothes'), 'clothes')
  assert.equal(groupOf('office-travel-uber'), 'office-travel')
  assert.ok(isDay('2026-02-28') && !isDay('2026-02-30'))
})

test('ranges', () => {
  const w = rangeOf('Week', '2026-12-08')
  assert.equal(w.from, '2026-12-02'); assert.equal(w.days, 7); assert.equal(w.prevTo, '2026-12-01')
  assert.equal(rangeOf('Month', '2026-12-08').bars.length, 8)
  assert.deepEqual(rangeOf('3M', '2026-12-08').bars.map(b => b.label), ['Oct', 'Nov', 'Dec'])
  assert.deepEqual(rangeOf('1Y', '2026-12-08').bars.map(b => b.full), ['Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026'])
  assert.equal(addMonths('2026-01-31', 1), '2026-02-01')
})

test('summary: daily average counts every day, groups merge by prefix', () => {
  const tags = [{ id: 'a', name: 'travel-bike', color: 'sky' }, { id: 'b', name: 'travel-cab', color: 'sky' }, { id: 'c', name: 'clothes', color: 'orchid' }]
  const ex = [
    { amount: 50000, day: '2026-12-08', tagId: 'a', mode: 'cash' }, { amount: 20000, day: '2026-12-03', tagId: 'b', mode: 'online' },
    { amount: 140000, day: '2026-12-05', tagId: 'c' }, { amount: 70000, day: '2026-11-30', tagId: 'a' }, // last one is in the previous week
  ]
  const s = summarize(ex, tags, 'Week', '2026-12-08')
  assert.equal(s.total, 210000)
  assert.equal(s.avg, 30000) // ₹2,100 over 7 days
  assert.equal(s.prevAvg, 10000)
  assert.deepEqual(s.groups.map(g => [g.name, g.total]), [['clothes', 140000], ['travel', 70000]])
  assert.equal(s.bars.at(-1).total, 50000)
  assert.deepEqual(s.modes, { cash: 50000, online: 20000 }) // the unmarked clothes spend is in neither
})
