import test from 'node:test'
import assert from 'node:assert/strict'
import { DAYS, base, pair, twins, best, driveCost, farOrder, judge, legText, buyTax, carTax, posAt, reach, span, stopAt, trainCost, burden, decide, extra, fade, life, pickRide, tollCut, waiting } from '../src/logic.js'
import { again, few, pickTrain, pickTransit, weekday, worth } from '../api/train.js'
import { why } from '../api/commute.js'
import { readFileSync } from 'node:fs'
import { daily, fact, kindCost, near } from '../src/render.js'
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
  assert.equal(best([s, b(201), b(400)]), 1); assert.equal(best([s, { state: 'trim' }, b(210)]), 2); assert.equal(best([s, s]), null)
})
test('다음 출근날', () => { assert.equal(nextDay(Date.UTC(2026, 11, 24, 2)), 0); assert.equal(nextDay(Date.UTC(2026, 11, 24, 3)), 1); assert.equal(nextDay(Date.UTC(2026, 11, 24, 16)), 0); assert.equal(nextDay(Date.UTC(2026, 11, 25, 4)), 3); assert.equal(nextDay(Date.UTC(2026, 11, 26, 1)), 2); assert.equal(nextDay(Date.UTC(2026, 11, 27, 4)), 1) })
test('왕복 중 멈춤', () => { assert.equal(stopAt(176, 137, 140, false), 176); assert.equal(stopAt(100, 137, 140, false), 100); assert.equal(stopAt(277, 137, 140, false), null) })
test('직장 충전이면 다시 가득', () => { assert.equal(stopAt(176, 137, 140, true), null); assert.equal(stopAt(138, 137, 140, true), 275); assert.equal(stopAt(100, 137, 140, true), 100) })
test('트림에 따라', () => {
  const o = { season: 'cold', workCharge: false }
  assert.equal(judge({ cold: [255, 282] }, 137, 140, o).state, 'trim'); assert.equal(judge({ cold: [227, 254] }, 137, 140, o).at, 254); assert.equal(judge({ cold: [354, 372] }, 137, 140, o).state, 'back')
})
test('글', () => { assert.equal(legText(176, 137), '돌아오는 길 39km'); assert.equal(legText(100, 137), '가는 길 100km') })
test('2027년 월평균 출근일', () => { assert.equal(DAYS, 19) })
test('비용', () => {
  assert.equal(driveCost({ km: 100, toll: 1000, days: 20, eff: 5, unit: 300 }), 140000)
  assert.equal(trainCost({ fare: 14700, first: { fare: 1650 }, last: { fare: 2050 } }, 22), 809600)
  assert.equal(trainCost({ fare: 10000, first: null, last: null, lastKm: 10 }, 1), 20000)
})
test('길 위 좌표', () => {
  const r = { go: { km: 10, path: [[127, 37], [127, 36]] }, back: { km: 10, path: [[127, 36], [127, 37]] } }
  assert.ok(Math.abs(posAt(r, 5)[1] - 36.5) < 1e-9); assert.ok(Math.abs(posAt(r, 12.5)[1] - 36.25) < 1e-9)
})
test('다음 평일', () => { assert.equal(weekday(Date.UTC(2026, 11, 24, 3)), '20261225'); assert.equal(weekday(Date.UTC(2026, 11, 25, 3)), '20261228'); assert.equal(weekday(Date.UTC(2026, 11, 24, 20)), '20261228') })
test('가까운 두 역과 큰 역 하나', () => { const n = s => few(s.split(',').map(n => ({ n }))).map(x => x.n).join(); assert.equal(n('부전,동래,센텀,구포,부산'), '부전,동래,부산'); assert.equal(n('서울,용산,청량리,영등포'), '서울,용산,청량리'); assert.equal(n('강릉'), '강릉') })
test('대중교통은 타는 구간마다 시간을 주고 걷는 구간은 뺀다', () => {
  const step = (type, time, a, b) => ({ properties: { type, time, vehicles: [{ name: '5100' }], stops: [{ name: a }, { name: b }] } })
  const got = pickTransit({ routes: [{ properties: { type: 'BUS', totalTime: 3600, transfers: 0, fare: { value: 3000 } }, steps: [step('WALKING', 600, 'ㄱ', 'ㄴ'), step('BUS', 2400, '영통', '서울역')] }] })
  assert.deepEqual(got.rides, [{ by: '버스', name: '5100', from: '영통', to: '서울역', min: 40 }])
})
test('지하철·버스는 요금이 있는 길만 견준다', () => {
  const r = (type, totalTime, fare) => ({ properties: { type, totalTime, transfers: 1, ...(fare && { fare }) } })
  assert.equal(pickTransit({ status: 'NO_RESULTS' }), null)
  assert.equal(pickTransit({ routes: [r('BUS', 10800)] }), null) // 시외 길은 요금이 없다
  assert.deepEqual(pickTransit({ routes: [r('BUS', 600), r('SUBWAY', 4831, { value: 2850 })] }), { fare: 2850, min: 81, via: '지하철', transfers: 1 })
})
test('화면의 이름(id)이 겹치지 않는다', async () => {
  const { readFileSync } = await import('node:fs'), ids = [...readFileSync(new URL('../index.html', import.meta.url), 'utf8').matchAll(/ id="([^"]+)"/g)].map(m => m[1])
  assert.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), [])
})
test('지하철·버스를 먼저, 못 다닐 만하면 기차', () => {
  const bus = min => ({ min, count: Infinity }), rail = { min: 90, count: 40 }
  assert.equal(pickRide(bus(80), rail, 70).min, 80)
  assert.equal(pickRide(bus(141), rail, 124), rail) // 기차보다 30분 넘게 느림
  assert.equal(pickRide(bus(218), rail, 140), rail)
  assert.equal(pickRide(bus(141), null, 124).min, 141)
  assert.equal(pickRide(null, null, 30), null)
})
test('배차가 잦은 역을 고른다', () => { const at = (n, km, min, count) => ({ from: { km: 3 }, to: { n, km }, min, count }); assert.equal(pickTrain([at('구포', 7.7, 144, 8), at('부산', 7.8, 130, 42)]).to.n, '부산'); assert.equal(pickTrain([at('가까움', 2, 76, 3), at('잦음', 5, 90, 60)]).to.n, '잦음') })
test('멀리 간 순서', () => { assert.deepEqual(farOrder([{ state: 'stop', at: 254 }, { state: 'back', at: null, lo: 354 }, { state: 'stop', at: 176 }, { state: 'trim', at: 200 }, { state: 'back', at: null, lo: 443 }, { state: 'stop', at: 254 }]), [4, 1, 3, 0, 5, 2]) })
test('본전까지 걸리는 햇수를 말로', () => {
  assert.deepEqual([undefined, 0, .5, 4.13, 15.1, Infinity].map(span), ['신차비용 미확인', '바로', '약 6개월', '약 4.1년', '15년 넘음', '15년 넘음'])
})
test('취득세: 7%, 경차 4%, 전기차 감면은 해마다 다르다', () => {
  const y = d => Date.parse(d + 'T12:00:00+09:00')
  assert.equal(buyTax(2200e4, { now: y('2026-12-30') }), 140e4)
  assert.equal(buyTax(4400e4, { ev: true, now: y('2026-12-31') }), 140e4)
  assert.equal(buyTax(4400e4, { ev: true, now: y('2027-01-01') }), 190e4)
  assert.equal(buyTax(4400e4, { ev: true, now: y('2030-01-01') }), 280e4)
  assert.equal(buyTax(2200e4, { mini: true, now: y('2026-12-30') }), 5e4)
  assert.equal(buyTax(1100e4, { mini: true, now: y('2026-12-30') }), 0)
})
test('자동차세: 셋째 해부터 5%씩, 열두째 해부터 절반', () => {
  assert.equal(carTax(0, 5), 13e4)
  assert.equal(carTax(1000, 2), 104000); assert.equal(carTax(1600, 1), 291200); assert.equal(carTax(2000, 1), 520000)
  assert.equal(carTax(2000, 3), Math.round(520000 * 2.95 / 3))
  assert.equal(carTax(2000, 4, 20), 260000)
})
test('비용 순위: 신차비용을 7년으로 나누고, 7년에 본전이면 내 차와 같아진다', () => {
  assert.equal(burden(840e4, 5e4, 7), 15e4)
  assert.equal(burden(-1, 5e4, 7), 5e4)
})
test('결론: 그대로, 경계, 교체, 기차', () => {
  const t = { cost: 50e4, min: 100, count: 20 }, car = (cost, years) => ({ cost, years })
  assert.equal(decide({ now: 9e4, train: null, cars: [car(30e4, 30)], min: 30 }).pick, 'now')
  assert.equal(decide({ now: 40e4, train: null, cars: [car(41e4, 9)], min: 60 }).pick, 'near')
  assert.equal(decide({ now: 40e4, train: null, cars: [car(39e4, 9)], min: 60 }).pick, 'near')
  assert.equal(decide({ now: 40e4, train: null, cars: [car(37e4, 9)], min: 60 }).pick, 'car')
  assert.equal(decide({ now: 84e4, train: null, cars: [car(90e4, 8), car(65e4, 4)], min: 82 }).best.cost, 65e4)
  assert.equal(decide({ now: 84e4, train: t, cars: [car(65e4, 4)], min: 82 }).pick, 'train')
  assert.equal(decide({ now: 84e4, train: { ...t, min: 138 }, cars: [car(65e4, 4)], min: 82 }).pick, 'car') // 기차가 너무 오래 걸림
  assert.equal(decide({ now: 84e4, train: { ...t, count: 1 }, cars: [car(65e4, 4)], min: 99 }).pick, 'car') // 하루 한 번뿐
  assert.equal(decide({ now: 300e4, train: { ...t, cost: 200e4 }, cars: [car(150e4, 3)], min: 200 }).pick, 'train') // 매일 운전하기에 멂
})
test('기차와 차가 비슷하면 둘 다', () => {
  const car = c => [{ cost: c, years: 4 }], t = { cost: 70e4, min: 76, count: 58 }
  assert.equal(decide({ now: 101e4, train: t, cars: car(75e4), min: 97 }).pick, 'both')
  assert.equal(decide({ now: 101e4, train: t, cars: car(65e4), min: 97 }).pick, 'both') // 차가 조금 더 싸도
  assert.equal(decide({ now: 101e4, train: t, cars: car(85e4), min: 97 }).pick, 'train')
  assert.equal(decide({ now: 72e4, train: t, cars: car(75e4), min: 97 }).pick, 'train') // 차가 내 차보다 비쌈
  assert.equal(decide({ now: 400e4, train: t, cars: car(75e4), min: 280 }).pick, 'train') // 매일 운전하기에 멂
  assert.deepEqual([58, 14].map(waiting), [9, 20])
})

test('출퇴근 평균은 월~금 다섯 날, 공휴일은 다음 주 같은 요일', async () => {
  const { weekdays } = await import('../api/rush.js')
  assert.deepEqual(weekdays(Date.UTC(2026, 11, 25, 3)), ['20261228', '20261229', '20261230', '20261231', '20270108'])
})

test('새로 살 때 본전은 기준 차보다 더 낸 신차비용만 따진다', () => {
  const base = { net: 2352e4, run: 200000 }
  assert.equal(extra({ net: 3192e4, run: 100000 }, base), 7)
  assert.equal(extra({ net: 2268e4, run: 100000 }, base), 0)
  assert.equal(extra({ net: 2268e4, run: 210000 }, base), null)
  assert.equal(extra({ net: 3192e4, run: 210000 }, base), Infinity)
  assert.equal(span(0), '바로')
  assert.equal(decide({ now: Infinity, train: null, cars: [{ cost: 9 }, { cost: 5 }], min: 30 }).pick, 'car')
})

test('총 예상비용: 30만km와 15년 가운데 먼저 닿는 쪽까지, 내 차는 바꾸지 않고 시세만 더한다', () => {
  assert.equal(life(60000), 5); assert.equal(life(5000), 15)
  assert.equal(burden(0, 60e4, 5), 60e4); assert.equal(burden(600e4, 60e4, 5), 70e4)
  assert.equal(Math.round(fade(300, 8)), 245)
})
test('차 이름 뒤의 으로/로', async () => {
  const { eun, ro } = await import('../src/logic.js')
  for (const [n, r] of [['돌핀', '으로'], ['캐스퍼 일렉트릭', '으로'], ['EV3', '으로'], ['아이오닉 6', '으로'], ['EX30', '으로'], ['모델 Y', '로'], ['EV4', '로'], ['아이오닉 5', '로'], ['레이 EV', '로'], ['아반떼 하이브리드', '로'], ['서울', '로']]) assert.equal(ro(n), r, n)
  for (const [n, r] of [['iX3', '은'], ['캐스퍼 일렉트릭', '은'], ['씨라이언 7', '은'], ['모델 Y', '는'], ['EV5', '는'], ['레이 EV', '는']]) assert.equal(eun(n), r, n)
})

test('전기차 통행료 할인은 2027년 말까지, 많아야 한 해만 받는다', () => {
  const at = d => Date.parse(d + 'T00:00:00+09:00')
  const a = tollCut(10000, 20, 5, at('2026-12-25'))
  assert.equal(a.month, 40000)
  assert.equal(Math.round(a.mean), 8000) // 다섯 해 가운데 한 해
  assert.ok(Math.abs(tollCut(10000, 20, 5, at('2027-07-02')).mean - 4000) < 50)
  assert.deepEqual(tollCut(10000, 20, 5, at('2028-01-02')), { month: 0, mean: 0 })
})
test('역까지 가는 길이 더 긴 기차는 뺀다', () => {
  const seoul = { x: 126.97, y: 37.555, km: 1 }, yongsan = { x: 126.965, y: 37.53, km: 20 }, daejeon = { x: 127.434, y: 36.332, km: 1 }
  const seongnam = { x: 127.127, y: 37.42 }, city = { x: 126.978, y: 37.566 }
  assert.equal(worth(seoul, yongsan, city, seongnam), false); assert.equal(worth(seoul, daejeon, city, daejeon), true)
  const ansan = { x: 126.838, y: 37.316 }
  assert.equal(worth({ x: 127, y: 37.266, km: 15 }, seoul, ansan, city), false); assert.equal(worth({ x: 126.885, y: 37.416, km: 12 }, { ...seoul, km: 1 }, ansan, city), true)
})
test('길을 못 찾은 까닭', () => { assert.deepEqual([1, 104, 105, 102, undefined].map(why), ['no_route', 'same', 'no_road', 'no_road', 'no_route']) })
test('같은 이름의 곳은 상대쪽에 가까운 도시로', () => {
  assert.deepEqual(['서울특별시청', '전남광주통합특별시청 광주청사', '대구광역시 중구청', '여의도역 5호선', '판교역(충남)', '세종특별자치시청'].map(base), ['서울시청', '광주시청', '중구청', '여의도역', '판교역', '세종시청'])
  const g = [{ name: '광주시청', sub: '경기 광주시 송정동', x: 127.25, y: 37.43 }, { name: '전남광주통합특별시청 광주청사', sub: '전남광주통합특별시 서구 치평동', x: 126.85, y: 35.16 }, { name: '광주시청 주차장', sub: '경기 광주시 송정동', x: 127.25, y: 37.43 }]
  const l = twins('광주시청', g), mokpo = { x: 126.39, y: 34.81 }, seoul = { x: 126.98, y: 37.57 }
  assert.equal(l.length, 2); assert.equal(pair([mokpo], l)[1], g[1]); assert.equal(pair(l, [seoul])[0], g[0])
  const co = [{ name: '셀트리온제약 본사', sub: '충북 청주시' }, { name: '셀트리온 본사', sub: '인천 연수구' }, { name: '셀트리온', sub: '서울 금천구' }]
  assert.equal(twins('셀트리온', co)[0], co[1]); assert.equal(twins('토스', [{ name: '토스뱅크', sub: '서울 강남구' }, { name: '토스', sub: '경기 이천시' }])[0].name, '토스뱅크')
  assert.deepEqual(twins('평양', [{ name: '평양고깃집', sub: '서울 종로구' }]).length, 1)
})
test('첫 화면의 생각해볼 것 다섯 가지', () => {
  const d = JSON.parse(readFileSync(new URL('../src/data/cars.json', import.meta.url), 'utf8')), h = fact(d), t = near(d)
  assert.ok(!/NaN|undefined|Infinity/.test(h)); assert.equal((h.match(/<details/g) ?? []).length, 5); assert.ok(!/ open>/.test(h))
  // 유지비는 적고 총 예상비용은 많을 때만 두 번째 사실을 보인다
  assert.equal(h.includes('유지비가 저렴하다고'), !!t && t.ev < t.mine && t.evAll > t.mineAll)
  assert.equal(near({ ...d, cars: d.cars.map(c => ({ ...c, lv: undefined })) }), null)
  // 하루 값은 비싼 순이고, 출근일을 모두 곱하면 총 예상비용 차이가 된다. 값을 모르면 보이지 않는다
  const f = daily(d); assert.ok(f.cars.every((r, i) => !i || r.day <= f.cars[i - 1].day)); assert.ok(f.cars.every(r => Math.abs(r.day * DAYS * 12 * f.years - r.all) < 1))
  assert.equal(daily({ ...d, cars: d.cars.map(c => ({ ...c, lv: undefined })) }), null)
})
test('열차 시간표가 빈 답을 주면 다시 묻고, 끝까지 비면 실패로 알린다', async () => {
  const good = { response: { body: { items: '' } } }, bad = { header: { resultCode: '99' } }, from = l => { let n = 0; return { ask: async () => { const x = l[Math.min(n++, l.length - 1)]; if (x instanceof Error) throw x; return x }, n: () => n } }
  const a = from([bad, bad, good]); assert.equal(await again(a.ask, 6, 0), good); assert.equal(a.n(), 3)
  const b = from([bad]); await assert.rejects(again(b.ask, 6, 0), { code: 'upstream_format' }); assert.equal(b.n(), 6)
  const q = Object.assign(new Error(), { code: 'quota' }), c = from([q]); await assert.rejects(again(c.ask, 6, 0), { code: 'quota' }); assert.equal(c.n(), 2)
})
test('분류 페이지: 순위대로 놓고, 총 예상비용이 가장 적은 차를 고르고, 겨울에 못 돌아오는 전기차는 값을 매기지 않는다', () => {
  const d = JSON.parse(readFileSync(new URL('../src/data/cars.json', import.meta.url), 'utf8'))
  for (const k of ['ev', 'cars', 'suvs']) {
    const { rows, low } = kindCost(d, k); assert.ok(rows.length >= 5); assert.ok(rows.every((r, i) => !i || rows[i - 1].c.rank <= r.c.rank))
    low.forEach((l, i) => assert.equal(l.all[i], Math.min(...rows.map(r => r.all[i] ?? Infinity))))
    if (k === 'ev') for (const r of rows) assert.equal(r.all[2] === null, r.c.cold[0] < 200)
  }
})
