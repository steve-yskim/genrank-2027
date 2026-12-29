// 첫 화면의 지난번 내 답: 저장한 뒤 바뀐 순위와 기름값을 말한다
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lastHtml, SAMPLES, seen, since } from '../src/last.js'
const d = JSON.parse(readFileSync(new URL('../src/data/cars.json', import.meta.url), 'utf8')), car = d.cars[0], gas = Math.round(d.price.gas)
const p = (s, week = '2000-01-02') => ({ week, seen: { ...seen(car, d), ...s } }), text = h => h.replace(/<[^>]+>/g, '')

test('저장할 때 그 차의 종합 순위와 기름값을 남긴다', () => {
  assert.deepEqual(seen(car, d), { gas, slug: car.slug, name: car.name, rank: car.all })
  assert.equal(seen(d.fuel[0], d).rank, d.fuel[0].rank); assert.deepEqual(seen(undefined, d), { gas })
})
test('바뀐 순위와 기름값을 알리고, 차 이름은 GenRank 페이지로 잇는다', () => {
  const h = since(p({ rank: car.all + 3, gas: gas - 30 }), d)
  assert.ok(text(h).includes(`${car.all + 3}위 → ${car.all}위`)); assert.match(text(h), /30원 오름/); assert.ok(h.includes(`/e/${encodeURIComponent(car.slug)}`))
  assert.match(text(since(p({ gas: gas + 12 }), d)), /그대로, 기름값 12원 내림/)
})
test('같은 주면 다음 순위가 나오는 날을 말하고, 목록에서 빠진 차와 예전에 저장한 결과도 다룬다', () => {
  assert.match(since(p({}, d.week), d), /월요일/); assert.match(since(p({ slug: 'none' }), d), /목록에 없음/); assert.equal(since({ week: 'x' }, d), '')
})
test('저장소의 글을 그대로 화면에 넣지 않는다', () => { assert.doesNotMatch(since(p({ name: '<img src=x>', rank: 5 }), d), /<img/) })
test('처음 온 사람에게 보이는 두 개는 예시로 표시되고, 그 주 뒤로 바뀐 것을 말한다', () => {
  assert.equal(SAMPLES.length, 2)
  for (const s of SAMPLES) { assert.ok(s.sample && s.week < d.week && s.head); assert.match(text(since(s, d)), /그 뒤 .+, 기름값/) }
})
test('첫 화면 칸에는 결론, 바뀐 순위, 월요일 알림 단추가 함께 나온다', () => {
  const h = lastHtml(SAMPLES[0], d)
  assert.ok(h.includes(SAMPLES[0].head)); assert.match(h, /그 뒤 /); assert.match(h, /id="bell">월요일 아침 알림 받기/)
})
