// 빈 결과, 느린 응답, API 오류를 일부러 일으켜, 정해 둔 안내가 화면에 뜨는지 본다.
// 화면(document)과 fetch만 흉내 내고, 서버 함수(api/_lib.js)와 안내 함수(src/messages.js)는 실제 코드를 쓴다.
import { test, beforeEach, afterEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MSG, WHY, call, endNote, needName, needPlace, oldWeek, rest, showChargers, showEmpty, showError, showFinding, tellSlow, transitNote, weatherText } from '../src/messages.js'
import { fetchJson, route } from '../api/_lib.js'

const real = globalThis.fetch
let page
beforeEach(() => { page = {}; globalThis.document = { querySelector: q => page[q] ??= { innerHTML: '', textContent: '', className: '', style: {}, showModal() { this.open = true } } } })
afterEach(() => { globalThis.fetch = real; delete globalThis.document; mock.timers.reset() })
const json = (status, body) => ({ ok: status < 400, status, json: async () => body })
// 브라우저의 call()이 실제 서버 함수를 지나 바깥 API에 닿게 잇는다. outside는 바깥 API의 답이다
let visitor = 0
const wire = outside => {
  const ip = `10.0.0.${++visitor}`, serve = route(() => fetchJson('https://api.example/'))
  globalThis.fetch = async (url, init) => {
    if (!url.startsWith('/api/')) return outside()
    let status = 200, body; const res = { setHeader() {}, status(s) { status = s; return this }, json(b) { body = b } }
    await serve({ method: init.method, headers: { 'x-forwarded-for': ip }, body: JSON.parse(init.body) }, res)
    return json(status, body)
  }
}

test('연결이 끊기면 인터넷 연결을 확인하라고 알린다', async () => {
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch') }
  await assert.rejects(call('commute', {}), { message: '인터넷 연결을 확인하고 출발을 다시 눌러 주세요.' })
})
test('길찾기 API가 답하지 않으면 다시 눌러 달라고 알린다', async () => {
  wire(() => { throw new DOMException('timeout', 'TimeoutError') })
  await assert.rejects(call('commute', {}), { message: '길찾기가 9초 안에 답하지 않았습니다. 출발을 다시 눌러 주세요.' })
})
test('길찾기 하루 한도가 차면 내일 다시 열라고 알린다', async () => {
  wire(() => json(429, {}))
  await assert.rejects(call('commute', {}), { message: WHY.quota })
})
test('바깥 API의 다른 오류와 깨진 답에도 안내가 있다', async () => {
  wire(() => json(500, {})); await assert.rejects(call('commute', {}), { message: MSG.failed })
  wire(() => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('html') } })); await assert.rejects(call('commute', {}), { message: MSG.failed })
})
test('1분에 60번을 넘기면 한도와 기다릴 시간을 알린다', async () => {
  wire(() => json(200, { items: [] }))
  for (let i = 0; i < 60; i++) await call('search', {})
  await assert.rejects(call('search', {}), e => e.message === 'API 한도에 도달했습니다' && e.wait > 0 && e.wait <= 60)
})
test('한도 안내는 세 탭에 뜨고, 시간이 다 지나면 다시 시도할 수 있다', () => {
  mock.timers.enable({ apis: ['setInterval', 'Date'] })
  rest(30)
  for (const q of ['#status', '#cost-h', '#end-h']) assert.match(page[q].innerHTML, /API 한도에 도달했습니다/)
  assert.equal(page['#wait'].hidden, false); assert.equal(page['#w-sec'].textContent, '0:30'); assert.equal(page['#w-go'].disabled, true)
  mock.timers.tick(30_250)
  assert.equal(page['#w-go'].disabled, false); assert.match(page['#status'].innerHTML, /이제 다시 시도할 수 있습니다/)
})
test('4초가 넘으면 느리다고 알리고, 그 전에 끝나면 띄우지 않는다', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  tellSlow(() => true); mock.timers.tick(3999); assert.equal(page['#status'], undefined)
  mock.timers.tick(1); assert.match(page['#status'].innerHTML, /4초가 넘었습니다/)
  page = {}; tellSlow(() => false); mock.timers.tick(4000); assert.equal(page['#status'], undefined)
})
test('적어 둔 안내는 모두 화면 코드에서 쓴다', () => {
  const code = ['main.js', 'messages.js'].map(f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')).join('\n')
  for (const k of Object.keys(MSG)) assert.ok(code.includes('MSG.' + k), `쓰이지 않는 안내: ${k}`)
})
test('오류는 까닭을 빨간 글씨로, 한도는 남은 시간으로 화면에 띄운다', async () => {
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch') }
  await call('commute', {}).catch(showError)
  assert.equal(page['#status'].innerHTML, MSG.offline); assert.equal(page['#status'].className, 'head err'); assert.equal(page['#wait'], undefined)
  mock.timers.enable({ apis: ['setInterval', 'Date'] })
  showError({ message: WHY.too_many, wait: 20 }); assert.equal(page['#wait'].hidden, false); assert.equal(page['#w-sec'].textContent, '0:20')
  rest(0); assert.equal(page['#wait'].hidden, true)
})
test('찾는 동안 세 탭에 알리고, 4초가 넘으면 느리다고 바꾼다', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  showFinding(() => true)
  for (const q of ['#status', '#cost-h', '#end-h']) assert.equal(page[q].innerHTML, MSG.finding)
  mock.timers.tick(4000); assert.equal(page['#status'].innerHTML, MSG.slow)
})
test('빈 칸, 짧은 이름, 없는 장소를 저마다 알린다', () => {
  showEmpty(['집', '직장']); assert.match(page['#status'].innerHTML, /집과 직장이 비어 있어 계산할 수 없습니다/)
  assert.throws(() => needName('강', '집'), { message: MSG.short('집') }); needName('강남', '집')
  try { needPlace([], 'A&B') } catch (x) { showError(x) }
  assert.equal(page['#status'].innerHTML, `“A&#38;B” ${MSG.noPlace}`); needPlace([{}], '강남')
})
test('충전소 창은 목록, 0개, 실패를 모두 알린다', async () => {
  const open = async outside => { page = {}; wire(outside); await showChargers('EV3', 127, 37); assert.equal(page['#dlg'].open, true); return page['#dlg-b'] }
  assert.match((await open(() => json(200, { items: [{ name: '시청 충전소', url: 'https://place.example/1', m: 1240 }] }))).innerHTML, /시청 충전소<\/a> 1\.2km/)
  assert.equal((await open(() => json(200, { items: [] }))).innerHTML, MSG.noCharger)
  assert.equal((await open(() => json(500, {}))).textContent, MSG.charger)
})
test('한 가지만 못 읽으면 그 자리에만 알린다', () => {
  assert.deepEqual([undefined, 'error', { lost: 'KTX' }, {}].map(transitNote), [MSG.reading, MSG.transit, MSG.fare('KTX'), MSG.noTransit])
  const under = (t, km = 121) => endNote(t, km).replace(/<[^>]+>/g, '')
  assert.equal(under({ transit: null, train: null }), MSG.noRide + MSG.coach); assert.equal(under({ transit: null, train: null }, 12), MSG.noRide)
  assert.equal(under('error'), MSG.skip); assert.equal(under({ lost: '기차', transit: {} }), MSG.skipFare('기차')); assert.match(under(undefined), /읽는 중입니다/)
  assert.equal(under({ transit: {}, train: null }, 121, 0) + endNote({ transit: {} }, 40, ['대중교통은', 130]), `<p class="src">대중교통은 편도 130분으로 차의 두 배가 넘어 제외했습니다.</p>`)
  assert.equal(endNote({ transit: { fare: 1500 }, train: null }, 121), '')
  assert.equal(weatherText(null), MSG.weather); assert.equal(weatherText({ day: '내일', temp: -3 }), '내일 예보 -3도')
  mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31') })
  assert.equal(oldWeek('2026-12-27'), ''); assert.equal(oldWeek('2026-12-20'), MSG.old('2026-12-20'))
})
