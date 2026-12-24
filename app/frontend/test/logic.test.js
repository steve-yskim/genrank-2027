import test from 'node:test'
import assert from 'node:assert/strict'
import { driveCost, judge, legText, posAt, stopAt, trainCost } from '../src/logic.js'
import { weekday } from '../api/train.js'
test('왕복 중 멈춤', () => { assert.equal(stopAt(176, 137, 140, false), 176); assert.equal(stopAt(100, 137, 140, false), 100); assert.equal(stopAt(277, 137, 140, false), null) })
test('직장 충전이면 다시 가득', () => { assert.equal(stopAt(176, 137, 140, true), null); assert.equal(stopAt(138, 137, 140, true), 275); assert.equal(stopAt(100, 137, 140, true), 100) })
test('트림에 따라', () => {
  const o = { season: 'cold', workCharge: false }
  assert.equal(judge({ cold: [255, 282] }, 137, 140, o).state, 'trim'); assert.equal(judge({ cold: [227, 254] }, 137, 140, o).at, 254); assert.equal(judge({ cold: [354, 372] }, 137, 140, o).state, 'back')
})
test('글', () => { assert.equal(legText(176, 137), '돌아오는 길 39km'); assert.equal(legText(100, 137), '가는 길 100km') })
test('비용', () => {
  assert.equal(driveCost({ km: 100, toll: 1000, days: 20, eff: 5, unit: 300 }), 140000)
  assert.equal(trainCost({ fare: 14700, first: { fare: 1650 }, last: { fare: 2050 } }, 22, { type: 'bus' }), 809600)
  assert.equal(trainCost({ fare: 10000, first: null, last: null, lastKm: 10 }, 1, { type: 'car', eff: 5, unit: 300 }), 21200)
})
test('길 위 좌표', () => {
  const r = { go: { km: 10, path: [[127, 37], [127, 36]] }, back: { km: 10, path: [[127, 36], [127, 37]] } }
  assert.ok(Math.abs(posAt(r, 5)[1] - 36.5) < 1e-9); assert.ok(Math.abs(posAt(r, 12.5)[1] - 36.25) < 1e-9)
})
test('다음 평일', () => { assert.equal(weekday(Date.UTC(2026, 11, 24, 3)), '20261225'); assert.equal(weekday(Date.UTC(2026, 11, 25, 3)), '20261228'); assert.equal(weekday(Date.UTC(2026, 11, 24, 20)), '20261228') })
