import test from 'node:test'
import assert from 'node:assert/strict'
import { best, driveCost, farOrder, judge, legText, posAt, reach, stopAt, trainCost } from '../src/logic.js'
import { few, pickTrain, weekday } from '../api/train.js'
import { nextDay } from '../api/weather.js'
import { calendar, monday } from '../src/alarm.js'
test('월요일 알림', () => {
  assert.equal(monday('2026-12-24').toISOString(), '2026-12-27T22:30:00.000Z'); assert.equal(monday('2026-12-28').toISOString(), '2027-01-03T22:30:00.000Z'); assert.equal(monday('2026-12-27').toISOString(), '2026-12-27T22:30:00.000Z')
  const c = calendar('https://x.test', '2026-12-24')
  assert.ok(c.ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75)); assert.match(c.ics, /DTSTART:20261227T223000Z\r\n/); assert.equal(new URL(c.google).searchParams.get('recur'), 'RRULE:FREQ=WEEKLY')
})
test('기온에 맞춘 거리', () => {
  const c = { cold: [200, 300], warm: [264, 364] }
  assert.deepEqual(reach(c, 'temp', 9), [232, 332]); assert.deepEqual(reach(c, 'temp', -12), [200, 300]); assert.deepEqual(reach(c, 'temp', 31), [264, 364]); assert.deepEqual(reach(c, 'temp', null), [200, 300])
})
test('이 길에 권할 차', () => {
  const b = lo => ({ state: 'back', lo }), s = { state: 'stop', lo: 100 }
  assert.equal(best([s, b(210), b(240), b(400)], 200), 2); assert.equal(best([s, b(205), b(210)], 200), 2); assert.equal(best([s, s], 200), null)
})
test('다음 출근날', () => { assert.equal(nextDay(Date.UTC(2026, 11, 24, 2)), 0); assert.equal(nextDay(Date.UTC(2026, 11, 24, 3)), 1); assert.equal(nextDay(Date.UTC(2026, 11, 24, 16)), 0); assert.equal(nextDay(Date.UTC(2026, 11, 25, 4)), 3); assert.equal(nextDay(Date.UTC(2026, 11, 26, 1)), 2); assert.equal(nextDay(Date.UTC(2026, 11, 27, 4)), 1) })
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
test('가까운 두 역과 큰 역 하나', () => { const n = s => few(s.split(',').map(n => ({ n }))).map(x => x.n).join(); assert.equal(n('부전,동래,센텀,구포,부산'), '부전,동래,부산'); assert.equal(n('서울,용산,청량리,영등포'), '서울,용산,청량리'); assert.equal(n('강릉'), '강릉') })
test('배차가 잦은 역을 고른다', () => { const at = (n, km, min, count) => ({ from: { km: 3 }, to: { n, km }, min, count }); assert.equal(pickTrain([at('구포', 7.7, 144, 8), at('부산', 7.8, 130, 42)]).to.n, '부산'); assert.equal(pickTrain([at('가까움', 2, 76, 3), at('잦음', 5, 90, 60)]).to.n, '잦음') })
test('멀리 간 순서', () => { assert.deepEqual(farOrder([{ state: 'stop', at: 254 }, { state: 'back', at: null, lo: 354 }, { state: 'stop', at: 176 }, { state: 'trim', at: 200 }, { state: 'back', at: null, lo: 443 }, { state: 'stop', at: 254 }]), [4, 1, 3, 0, 5, 2]) })
