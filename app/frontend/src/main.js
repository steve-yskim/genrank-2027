import data from './data/cars.json'
import { best, burden, COLD, decide, driveCost, extra, FARMIN, farOrder, GOOD, judge, legText, payback, posAt, span, SPARE, trainCost, waiting } from './logic.js'
import { esc, FAR, G, lanesHtml, longList, moves, range, source } from './render.js'

const $ = s => document.querySelector(s), svg = $('#map>svg'), ink = $('#ink')
let first = longList(data), cars = first.cars, lanes = [...document.querySelectorAll('.lane')]
const calm = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 700px)')
// 휴대폰에서는 자주 쓰는 두 버튼만 화면 아래에 붙이고, 내보내기 버튼은 목록 끝으로 옮긴다
const layout = () => $(narrow.matches ? '#more' : '#after').append($('#png'), $('#share'))
narrow.onchange = () => { layout(); $('#status').style.minHeight = '' }; layout()
const place = { home: null, work: null }
// 지금 화면의 결과가 나온 집과 직장. 칸을 고쳐도 다음 출발 전에는 바뀌지 않는다
let ran = null
// 저장한 내 길. 이 브라우저에만 있고 좌표는 넣지 않는다
const KEEP = 'my-commute'
let kept = null, temp = null
try { kept = JSON.parse(localStorage.getItem(KEEP)) } catch { /* 저장을 막은 브라우저 */ }
let route = null, train, rush, js = [], names = {}, raf = 0, turn = 0, lap = 0, dist = 0

const WHY = { too_many: '너무 자주 눌렀습니다. 1분 뒤에 다시 눌러 주세요.', quota: '오늘 쓸 수 있는 길찾기 횟수를 다 썼습니다. 내일 다시 열어 주세요.', no_route: '두 곳을 잇는 찻길이 없습니다. 배를 타야 하는 길은 계산하지 않습니다.', upstream_timeout: '길찾기가 9초 안에 답하지 않았습니다. 출발을 다시 눌러 주세요.', no_key: '길찾기 키가 서버에 없습니다.' }
async function call(name, body) {
  let r, j
  try { r = await fetch('/api/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); j = await r.json() }
  catch { throw new Error('인터넷 연결을 확인하고 출발을 다시 눌러 주세요.') }
  if (!r.ok) throw new Error(WHY[j.error] ?? '길을 읽지 못했습니다. 출발을 다시 눌러 주세요.')
  return j
}
function status(html, err) { $('#status').innerHTML = html; $('#status').className = err ? 'err' : '' }

// 장소 고르기
for (const box of ['home', 'work', 'n-home', 'n-work']) {
  const id = box.replace('n-', ''), input = $('#' + box), list = $(`#${box}-list`); let t, seq = 0
  const hide = () => { list.hidden = true }
  input.oninput = () => {
    place[id] = null; clearTimeout(t); const n = ++seq, m = turn
    if (input.value.trim().length < 2) return hide()
    t = setTimeout(async () => {
      try {
        const { items } = await call('search', { q: input.value }); if (n !== seq || m !== turn) return // 그사이 출발을 눌렀으면 목록을 띄우지 않는다
        list.innerHTML = items.length ? items.map((p, i) => `<li><button type="button" data-i="${i}">${esc(p.name)}<small>${esc(p.sub)}</small></button></li>`).join('') : '<li><button type="button">찾는 곳이 없습니다. 동네나 역 이름으로 넣어 보세요.</button></li>'
        list.hidden = false
        list.onclick = e => { const b = e.target.closest('button'), p = b && items[b.dataset.i]; if (p) { place[id] = p; input.value = p.name } hide() }
      } catch { hide() }
    }, 300)
  }
  input.parentNode.addEventListener('focusout', e => { if (!input.parentNode.contains(e.relatedTarget)) hide() })
  input.parentNode.addEventListener('keydown', e => { if (e.key === 'Escape') hide() })
}
let want = null // 불러온 결과의 집과 직장. 이름이 같은 다른 곳으로 가지 않게 한다
async function pick(id) {
  if (place[id]) return place[id]
  const { items } = await call('search', { q: $('#' + id).value })
  if (!items.length) throw new Error(`“${esc($('#' + id).value)}”을(를) 찾지 못했습니다. 동네나 역 이름으로 넣어 보세요.`)
  return place[id] = items.find(p => [want, kept].some(k => k?.[id]?.sub === p.sub && k[id].name === p.name)) ?? items[0]
}

$('#f').onsubmit = async e => {
  e.preventDefault()
  if (narrow.matches) $('.board').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }) // 휴대폰은 결과로 바로 내려간다
  lap++
  const n = ++turn, btn = $('#start'); btn.disabled = true; cancelAnimationFrame(raf)
  $('#home-list').hidden = $('#work-list').hidden = true; $('#after').hidden = true; noCost()
  status('길을 찾고 있습니다.')
  const slow = setTimeout(() => n === turn && status('길을 찾고 있습니다. <small>4초가 넘었습니다. 연결이 느린 것 같아요.</small>'), 4000)
  try {
    const [home, work] = [await pick('home'), await pick('work')]
    const [r, t] = await Promise.all([call('commute', { home, work }), call('weather', { home }).catch(() => null)]); if (n !== turn) return
    temp = t; $('#temp').textContent = t ? `${t.day} ${t.temp}도` : '기온 못 읽음'
    const radio = document.querySelector('[value=temp]'); radio.disabled = !t; if (!t && radio.checked) document.querySelector('[value=cold]').checked = true
    route = r; ran = { home, work }; train = r.go.km > 25 ? undefined : 'near'; rush = undefined
    $('#ends').innerHTML = [home, work, home].map(p => `<span>${esc(p.short)}</span>`).join('')
    $('#map').className = ''; lineup(); begin()
    // 새 길은 옅은 데서 서서히 진해지며 나타난다
    if (!calm.matches) ink.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200, easing: 'ease-out' })
    call('rush', { home, work }).then(t => { if (n === turn) { rush = t; costs() } }, () => { if (n === turn) { rush = 'error'; costs() } })
    if (!train) call('train', { home, work }).then(t => { if (n === turn) { train = t.train; costs() } }, () => { if (n === turn) { train = 'error'; costs() } })
  } catch (x) { if (n !== turn) return; route = ran = null; drawMap(); $('#odo').textContent = ''; for (const l of lanes) { l.className = 'lane'; l.querySelector('.run').style.width = 0; l.querySelector('.say').innerHTML = ''; l.querySelector('.near').hidden = true } status(esc(x.message), true) }
  finally { clearTimeout(slow); if (n === turn) btn.disabled = false }
}
// 달릴 차의 순위: 고른 질문, 고르지 않았으면 거리에 맞춰 종합이나 장거리
let list = first
const ask = $('#ask')
function lineup() {
  const auto = !route ? first : route.go.km >= FAR ? longList(data) : data, v = ask.value
  ask.options[0].textContent = route ? `자동: ${auto.text ?? '전기차 종합 순위'}` : `자동: 편도 ${FAR}km부터 장거리 질문`
  const next = v === 'all' ? data : v ? data.lists.find(l => l.slug === v) : auto
  if (next === list) return
  list = next; cars = next.cars
  $('#lanes').innerHTML = lanesHtml(next); $('#from').innerHTML = source(next)
  lanes = [...document.querySelectorAll('.lane')]
}
// 길을 찾는 동안에는 옛 길로 다시 달리지 않는다. 찾고 나면 새 조건으로 달린다
const again = () => { if ($('#start').disabled) return; lineup(); if (route) begin() }
ask.onchange = again
const opt = () => ({ season: document.querySelector('[name=season]:checked').value, workCharge: $('#workCharge').checked, temp: temp?.temp })
const season = () => ({ cold: '겨울', warm: '상온', temp: temp ? `${temp.day} ${temp.temp}도` : '겨울' })[opt().season]
const need = () => opt().workCharge ? Math.max(route.go.km, route.back.km) : total()
const total = () => route.go.km + route.back.km

function begin() {
  const { go, back } = route, o = opt(), mine = ++lap
  js = cars.map(c => judge(c, go.km, back.km, o)); names = {}
  for (const l of lanes) l.querySelector('.turn').style.left = go.km / total() * 100 + '%'
  const s = js.flatMap((j, i) => j.at == null ? [] : [{ i, p: posAt(route, j.at) }])
  if (s.length) call('regions', { points: s.map(({ p }) => ({ x: p[0], y: p[1] })) }).then(r => { if (mine === lap) { s.forEach(({ i }, k) => { names[i] = r.names[k] }); if (dist >= total()) finish() } }, () => {})
  $('#after').hidden = true
  cancelAnimationFrame(raf)
  for (const l of lanes) l.style.transform = ''
  arrange(lanes.map((_, i) => i))
  if (calm.matches || document.hidden) return finish()
  // 휴대폰은 결론의 줄 수가 달라, 나올 높이를 미리 재서 비워 둔다. 도착할 때 화면이 밀리지 않는다
  const s0 = $('#status'); s0.style.minHeight = ''
  if (narrow.matches) { status(verdict()); s0.style.minHeight = s0.offsetHeight + 'px' }
  const t0 = performance.now(), ms = 7000
  // 휴대폰은 결론이 나올 표지판에서 거리 숫자가 올라간다. 숫자는 화면 낭독기가 읽지 않는다
  status(`${narrow.matches ? `<span class="pick" aria-hidden="true"><span id="leg">출근길</span><em id="km">0km</em></span> <span class="rest">${cars.length}대가 함께 달립니다</span>` : `${cars.length}대가 함께 출발했습니다.`}<small>${ask.value ? '' : `편도 ${FAR}km ${go.km >= FAR ? '이상은' : '미만은'} `}${list.slug ? `“${esc(list.text)}”` : '전기차 종합'} 순위의 차로 달립니다.</small>`)
  const tick = t => { const f = Math.min(1, (t - t0) / ms); frame(total() * f); if (f < 1) raf = requestAnimationFrame(tick); else finish() }
  raf = requestAnimationFrame(tick)
}
function frame(d) {
  dist = d
  const T = total(), home = d >= T, limit = need(), when = season()
  js.forEach((j, i) => {
    const l = lanes[i], end = j.at != null && d >= j.at, run = l.querySelector('.run'), st = end ? j.state : home ? 'back' : ''
    run.style.width = Math.min(d, j.state === 'stop' ? j.at : T) / T * 100 + '%'
    run.style.setProperty('--at', (j.at ?? 0) / Math.max(d, 1) * 100 + '%')
    l.querySelector('.mark').style.left = (j.at ?? 0) / T * 100 + '%'
    l.className = `lane ${st} ${home ? 'home' : ''}`
    l.querySelector('.near').hidden = !(home && j.at != null)
    const r = range([j.lo, j.hi]), at = j.at != null && legText(j.at, route.go.km)
    l.querySelector('.say').innerHTML = st === 'stop' ? `<b>멈춤, ${at}</b><small>${esc(names[i] ?? '')} <span class="r">(${r})</span></small>`
      : st === 'trim' ? `<b>트림에 따라, ${at}</b><small>${esc(names[i] ?? '')} <span class="r">(${r})</span></small>`
      : st === 'back' ? `<b>돌아옴</b><small>${Math.floor(j.lo - limit)}km 넘게 남음 <span class="r">(${r})</span></small>` : `<b>${when} ${r}</b><small>&nbsp;</small>`
  })
  const out = d < route.go.km, leg = out ? '출근길' : '퇴근길', km = `${Math.round(out ? d : d - route.go.km)}km`, big = $('#km')
  if (big) { big.textContent = km; $('#leg').textContent = leg }
  $('#odo').textContent = home ? `왕복 ${Math.round(T)}km, 통행료 ${(route.go.toll + route.back.toll).toLocaleString()}원` : big ? '' : `${leg} ${km}`
  drawMap()
}
// 줄을 새 순서로 놓는다. slide면 원래 자리에서 미끄러져 온다
function arrange(order, slide) {
  const ol = $('#lanes'), to = order.map(i => lanes[i])
  if (to.every((l, k) => l === ol.children[k])) return
  const top = new Map(lanes.map(l => [l, l.offsetTop]))
  ol.append(...to)
  if (!slide || calm.matches || document.hidden) return
  const move = lanes.map(l => [l, top.get(l) - l.offsetTop]), t0 = performance.now(), put = k => { for (const [l, d] of move) l.style.transform = k < 1 && d ? `translateY(${d * (1 - k * k * (3 - 2 * k))}px)` : '' }
  const tick = t => { const f = Math.min(1, Math.max(0, (t - t0) / 900)); put(f); if (f < 1) raf = requestAnimationFrame(tick) }
  put(0); raf = requestAnimationFrame(tick)
}
// 결론 한 줄과 까닭
function verdict() {
  const c = s => js.filter(j => j.state === s).length, stop = c('stop'), trim = c('trim'), n = js.length
  const b = best(js, need()), left = i => Math.floor(js[i].lo - need())
  pickd = b != null && left(b) >= SPARE ? b : null // 여유가 모자란 차는 권하지 않는다
  const far = farOrder(js)[0], end = (j, w = '멈춤') => j.at == null ? `${Math.floor(j.lo - need())}km만 남음` : `${legText(j.at, route.go.km)}에서 ${j.state === 'trim' ? '트림에 따라 ' : ''}${w}`
  const head = stop ? `${n}대 중 ${stop}대는 못 돌아옵니다` : trim ? `${trim}대는 트림에 따라 멈춥니다` : `${n}대 모두 돌아옵니다`
  // 종합 순위가 아닌 질문으로 달릴 때도 종합 1위가 이 길에서 어떻게 되는지 알려 준다
  const t = list.slug ? judge(data.cars[0], route.go.km, route.back.km, opt()) : null
  const same1 = t && data.cars[0].key === cars[0].key
  const tail = t ? ` <button type="button" class="all">${same1 ? '' : `종합 1위 ${esc(data.cars[0].name)}${t.at == null && t.lo - need() >= SPARE ? '도 돌아옴' : `: ${end(t)}`}. `}종합 순위로 달리기</button>` : ''
  const why = b != null && pickd == null ? `가장 나은 ${esc(cars[b].name)}도 ${left(b)}km만 남습니다. 가는 길에 충전하세요.` : pickd == null ? `가장 멀리 가는 ${esc(cars[far].name)}도 ${legText(js[far].at, route.go.km)}에서 ${js[far].state === 'stop' ? '멈춥니다' : '멈출 수 있습니다'}.` : `${list.slug ? '이 질문' : '종합'} 추천 ${cars[pickd].rank}위, ${Math.floor(js[pickd].lo - need())}km 남기고 왕복.${pickd ? ` 1위 ${esc(cars[0].name)}: ${end(js[0])}.` : ''}`
  return `${pickd != null ? `<span class="pick">왕복되는 추천 차 <em>${esc(cars[pickd].name)}</em></span> <span class="rest">${head}</span>` : stop === n ? `${n}대 모두 충전 없이는 못 돌아옵니다` : b != null ? '여유 있게 돌아오는 차가 없습니다' : '확실히 돌아오는 차가 없습니다'}<small>${why} ${$('#workCharge').checked ? '집과 직장에서 충전' : '집에서만 충전'}${opt().season === 'temp' && temp.temp < COLD ? ', 영하 7도 아래라 더 짧을 수 있음' : ''}.${stale()}${tail}</small>`
}
function finish() {
  frame(total())
  arrange(farOrder(js), true)
  status(verdict())
  if (pickd != null) lanes[pickd].classList.add('pick')
  nextText(); saveText()
  $('#after').hidden = false
  costs()
}
const stale = () => (Date.now() - Date.parse(data.week)) / 864e5 > 9 ? ` 새 측정을 아직 받지 못해 ${data.week} 순위를 보여 줍니다.` : ''
let pickd = null
// 다음 할 일: 멈추는 곳, 결론, 비용 차례로 넘어간다
const step = () => (Math.min(2, tabs.findIndex(t => t.getAttribute('aria-selected') === 'true')) + 1) % 3
const nextText = () => { $('#next').textContent = ['멈추는 곳 보기', '한 달 유지비 보기', '결론 보기'][step()] }
$('#next').onclick = () => { const t = tabs[step()]; show(t); t.focus({ preventScroll: true }); toPanel(true) }
$('#status').onclick = e => { if (e.target.closest('.all')) { ask.value = 'all'; again() } }
$('#lanes').onclick = e => { const b = e.target.closest('.near'); if (b) near(b.closest('.lane').dataset.i) }
async function near(i) {
  const [x, y] = posAt(route, js[i].at)
  $('#dlg-h').textContent = `${cars[i].name}, 멈춘 곳에서 가까운 충전소`; $('#dlg-b').textContent = '찾고 있습니다.'; $('#dlg').showModal()
  try {
    const { items } = await call('chargers', { x, y })
    $('#dlg-b').innerHTML = items.length ? `<ul>${items.map(c => `<li><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a> ${(c.m / 1000).toFixed(1)}km</li>`).join('')}</ul>` : '가까운 곳에서 누구나 쓸 만한 충전소를 찾지 못했습니다.'
  } catch (x) { $('#dlg-b').textContent = '충전소를 읽지 못했습니다. 닫고 다시 눌러 주세요.' }
}

// 한 달 유지비
const P = data.price
$('#unit').innerHTML = `<option value="${P.slow}">완속 ${P.slow}원</option><option value="${P.fast}">초급속 ${P.fast}원</option>`
const num = (id, d, lo = 0, hi = Infinity) => { const v = $('#' + id).value; return Math.min(hi, Math.max(lo, v === '' || !Number.isFinite(+v) ? d : +v)) }
const days = () => num('days', 22, 1, 31)
const link = (n, slug) => `<a href="${G}e/${encodeURIComponent(slug)}">${esc(n)}</a>`
// 지금 차에서 이 차로 바꾸면
// 차값에서 빼는 돈: 지금 차 판 값, 전기차는 차종별 국비와 전환지원금, 직접 넣은 지방 보조금까지. 국비가 없는 차는 지방 보조금도 없다
const anew = () => $('#buy').value === 'new' // 지금 차가 없거나 어차피 새로 사는 사람. 판 값과 전환지원금이 없다
const off = (c, ev) => ((anew() ? 0 : num('trade', 0)) + (ev && c.aid ? c.aid + (!anew() && $('#ice').checked ? c.swap : 0) + num('aid', 0) : 0)) * 1e4
const swap = (c, ev) => payback({ km: total(), days: days(), gas: P.gas, now: num('now', 10, 3, 40), eff: c.eff, unit: ev ? +$('#unit').value : P.gas, price: c.price && c.price * 1e4, off: off(c, ev) })
const END0 = $('#end-b').innerHTML
function noCost() { $('#bars').innerHTML = ''; $('#cost-h').textContent = '한 달 유지비'; $('#cost-note').textContent = '길을 찾으면 차 유지비와 기차 요금이 나옵니다.'; $('#last-l').hidden = true; $('#end-b').innerHTML = END0; $('#end-t').innerHTML = '' }
// 내 비용 순위: 추천받은 차와 지금 차, 기차를 한 달에 드는 돈으로 줄 세운다. 차값은 7년으로 나눈다. 유지비 탭과 결론 탭이 이 계산 하나를 같이 쓴다. 유지비 탭은 차값을 뺀 run만, 결론 탭은 차값을 더한 cost를 보인다
const KIND = { ev: '전기차', hev: '하이브리드', gas: '휘발유' }
const won = v => `${(Math.round(Math.abs(v) / 1000) / 10).toLocaleString()}만 원`
function ranking() {
  const d = days(), toll = route.go.toll + route.back.toll, t2 = rush?.go ? rush : { go: route.go.min, back: route.back.min }, min = Math.round((t2.go + t2.back) / 2), unit = +$('#unit').value
  const run = (eff, u) => driveCost({ km: total(), toll, days: d, eff, unit: u }) + num('park', 0), now = { now: 1, cost: run(num('now', 10, 3, 40), P.gas) }
  const make = (c, k, i) => { const ev = k === 'ev', own = run(c.eff, ev ? unit : P.gas), cost = burden(c.price * 1e4 - off(c, ev), own); return { c, k, i, years: swap(c, ev).years, cost, run: own, car: cost - own } }
  const by = a => [...a].sort((x, y) => x.cost - y.cost)
  // 전기차는 맨 위의 추천과 같은 기준으로, 왕복하고 30km 넘게 남는 차만
  // 질문을 자동으로 두면 종합 순위의 차도 함께 견준다. 편도 100km 앞뒤에서 질문이 바뀌어도 결론이 뒤집히지 않는다
  const more = ask.value || !list.slug ? [] : data.cars.filter(c => !cars.some(x => x.key === c.key)).map(c => ({ c, i: -1, j: judge(c, route.go.km, route.back.km, opt()) }))
  const pool = [...cars.map((c, i) => ({ c, i, j: js[i] })), ...more], can = pool.filter(({ j }) => j.state === 'back' && j.lo - need() >= SPARE), evs = can.filter(r => r.c.price).map(r => make(r.c, 'ev', r.i)), ev = by(evs)
  // 휘발유와 하이브리드는 GenRank 순위가 앞선 세 대씩만 결론에 견준다. 값만 싼 작은 차가 늘 이기지 않게 한다
  const all = Object.fromEntries(['hev', 'gas'].map(k => [k, data.fuel.filter(f => f.kind === k).map(c => make(c, k))])), hev = by(all.hev.slice(0, 3)), gas = by(all.gas.slice(0, 3))
  // 새로 살 때는 지금 차 대신, GenRank 순위가 가장 앞선 휘발유 승용차를 기준으로 견준다
  const fresh = anew(), ref = fresh ? all.gas.find(r => !r.c.cat.endsWith('suvs')) ?? all.gas[0] : now
  if (fresh) for (const r of [...evs, ...all.hev, ...all.gas]) r.years = extra(r, ref)
  const t = train && typeof train === 'object' ? train : null, last = $('#last').value
  const ride = t && { t: 1, from: t.from, to: t.to, count: t.count, min: (t.first?.min ?? 0) + waiting(t.count) + t.min + (last === 'car' ? Math.round((t.lastKm ?? 0) * 2) : t.last?.min ?? 0), cost: trainCost(t, d, { type: last, eff: ev[0]?.c.eff ?? 5, unit }) }
  const top = evs.find(r => r.i === pickd), kind = document.querySelector('[name=kind]:checked').value
  const rows = by([...new Set([...(kind === 'all' ? [...evs.slice(0, 5), ev[0], hev[0], gas[0]] : kind === 'ev' ? ev : all[kind]), ride, ref])].filter(Boolean))
  return { ...decide({ now: fresh ? Infinity : now.cost, train: ride, cars: [...ev, ...hev, ...gas], min }), ref, fresh, low: by([...ev, ...all.hev, ...all.gas])[0], ride, pool, can, ev, top, rows, kind, min, d }
}
// GenRank 종합 순위: 전기차, 승용차, SUV 목록에서 몇 위인가. 고른 질문의 순위는 쓰지 않는다
const ranked = r => r.k === 'ev' ? ['전기차', r.c.all ? `${r.c.all}위` : '100위 밖'] : [r.c.cat.endsWith('suvs') ? 'SUV' : '승용차', `${r.c.rank}위`]
const label = (r, R) => r.now ? ['지금 차', `${num('now', 10, 3, 40)}km/L`] : r.t ? ['기차', `${esc(r.from)}→${esc(r.to)}, 편도 ${r.min}분`] : [link(r.c.name, r.c.slug), `${r.k === 'ev' ? '' : `${KIND[r.k]}, `}${ranked(r).join(' ')}${r === R.top ? ', 추천 차' : ''}${r === R.ref ? ', 비교 기준' : ''}`]
const chosen = (r, { pick, best }) => pick === 'both' ? r.t || r.c && r.c === best.c : pick === 'train' ? r.t : pick === 'car' ? r.c && r.c === best.c : r.now
function ending(R) {
  const { pick, best, ref, fresh, low, ride, can, ev, top, rows, min, d } = R, km = Math.round(total()), n = r => esc(r.c.name), gap = r => ref.cost - r.cost, who = fresh ? `${n(ref)}보다` : '지금 차보다'
  const save = r => `한 달 ${won(gap(r))} ${gap(r) >= 0 ? '덜' : '더'} 듭니다`
  let h, p
  const but = ride && best && ride.cost < best.cost ? ` 기차가 더 싸지만 ${ride.count < 6 ? `하루 ${ride.count}번뿐입니다` : `편도 ${ride.min}분으로 차(${min}분)보다 오래 걸립니다`}.` : '', far = min > FARMIN ? ` 다만 편도 ${min}분을 매일 운전해야 합니다.` : ''
  if (fresh && pick === 'both') { h = `기차로 다니거나 ${n(best)}, 둘 다 괜찮습니다`; p = `한 달에 기차는 ${won(ride.cost)}, ${n(best)} 새 차는 차값까지 넣어 ${won(best.cost)}입니다. 편도는 기차 ${ride.min}분쯤(기다리는 시간 포함), 차 ${min}분입니다.` }
  else if (fresh && pick === 'train') { h = '차를 새로 사기보다 기차로 다니는 편이 낫습니다'; p = `${who} ${save(ride)}. 편도 ${ride.min}분쯤(기다리는 시간 포함)이고 차로는 ${min}분입니다.${min > FARMIN ? ' 매일 운전하기에는 먼 길입니다.' : ''}` }
  else if (fresh) {
    h = `새로 산다면 ${n(best)}부터 보세요`
    p = `추천이 앞선 차 가운데 한 달 부담이 ${won(best.cost)}으로 가장 적습니다.${best === ref ? '' : ` ${who} ${save(best)}. ${best.years === 0 ? '차값도 더 쌉니다.' : best.years === null ? '운행비는 더 들지만 차값이 쌉니다.' : `더 낸 차값은 ${span(best.years)}이면 돌아옵니다.`}`}${low !== best && low.cost < best.cost ? ` 순위가 뒤인 차 중에는 ${n(low)}, ${won(low.cost)}으로 더 적습니다.` : ''}${far}${but}`
  } else if (pick === 'both') { const w = best.k === 'gas' ? '휘발유차' : KIND[best.k]; h = `기차와 ${w}, 둘 다 괜찮습니다`; p = `지금 차보다 기차는 한 달 ${won(gap(ride))}, ${w}(${n(best)})는 차값까지 넣어 ${won(gap(best))} 덜 듭니다. 편도는 기차 ${ride.min}분쯤(기다리는 시간 포함), 차 ${min}분입니다.` }
  else if (pick === 'train') { h = '기차로 다니는 편이 낫습니다'; p = `지금 차보다 ${save(ride)}. 편도 ${ride.min}분쯤(기다리는 시간 포함)이고 차로는 ${min}분입니다.${min > FARMIN ? ' 매일 운전하기에는 먼 길입니다.' : ''}` }
  else if (pick === 'car') { h = `${n(best)}, 바꾸는 것을 고려해 보세요`; p = `차값까지 넣어도 지금 차보다 ${save(best)}. 본전까지 ${span(best.years)}.${far}${but}` }
  else { h = pick === 'near' ? '바꿀지 말지 경계입니다. 서두르지 않아도 됩니다' : '지금 차를 계속 타는 편이 낫습니다'; p = best ? `추천이 앞선 차 가운데 가장 싼 ${n(best)}도 차값까지 넣으면 지금 차보다 ${save(best)}. 본전까지 ${span(best.years)}.` : '' }
  // AI 추천 순위와 내 비용 순위의 차이
  const cheap = ev[0], more = cheap && top && top !== cheap ? top.cost - cheap.cost : 0
  const felt = !can.length ? `왕복 ${km}km를 ${SPARE}km 넘게 남기고 돌아오는 전기차가 이 목록에 없습니다.${opt().workCharge ? '' : ' 직장에서 충전할 수 있으면 “직장에서도 충전”을 켜 보세요.'}`
    : more > 0 ? `왕복되는 전기차 가운데 AI 추천은 ${n(top)}, 비용은 ${n(cheap)}. 두 차의 차이는 한 달 ${won(more)}, ${GOOD}년이면 ${Math.round(more * GOOD * 12 / 1e4).toLocaleString()}만 원입니다.`
    : top ? `AI 추천이 앞선 ${n(cheap)}, 전기차 가운데 비용도 가장 적습니다.` : `AI 추천이 앞선 ${esc(pickd != null ? cars[pickd].name : can[0].c.name)}, 차값을 확인하지 못해 비용 순위에서 뺐습니다.`
  const felts = r => { if (r === ref) return '<span>기준</span>'; const g = gap(r), one = Math.abs(g) / d; if (Math.abs(g) < 1000) return '<span>거의 같음</span>'; return `<span class="${g >= 0 ? 'less' : 'more'}">${won(g)} ${g >= 0 ? '덜' : '더'}</span><small>하루 ${(Math.round(one / 100) * 100).toLocaleString()}원</small>` }
  const time = rush?.go ? `차로 출근 <b>${rush.go}분</b>(8시 출발), 퇴근 <b>${rush.back}분</b>(18시 출발). 월~금 예상 평균입니다.` : `차로 출근 <b>${route.go.min}분</b>, 퇴근 <b>${route.back.min}분</b>. ${rush ? '출퇴근 시간 예상을 읽지 못해 지금 교통 기준입니다.' : '지금 교통 기준, 월~금 평균을 읽는 중입니다.'}`
  $('#end-b').innerHTML = `<h2>${h}</h2><p>${time}</p><p>${p}</p><p>${felt}</p>`
  $('#end-t').innerHTML = `<div class="scroll"><table><thead><tr><th>내 비용 순위</th><th><a href="${G}c/products-vehicles-ev">GenRank</a> 순위</th><th>한 달 부담</th><th>${who} (예상)</th><th>본전까지</th></tr></thead><tbody>${rows.map((r, i) => { const [a, b] = label(r, R), sub = r.c ? [r.k !== 'ev' && KIND[r.k], r === R.top && '추천 차', r === ref && '비교 기준'].filter(Boolean).join(', ') : b; return `<tr class="${chosen(r, R) ? 'yes' : ''}"><td><i>${i + 1}</i><b>${a}</b><small>${sub}</small></td><td class="rank${r.c ? '' : ' none'}">${r.c ? `${ranked(r)[1]}<small>${ranked(r)[0]}</small>` : '-'}</td><td><b>${won(r.cost)}</b>${r.c ? `<small>차값 ${won(r.car)}</small>` : ''}</td><td data-who="${who}">${felts(r)}</td><td${r.c && r !== ref ? '' : ' class="none"'}>${r.c && r !== ref ? span(r.years) : '-'}</td></tr>` }).join('')}</tbody></table></div>${train === undefined ? '<p class="src">기차 요금을 읽는 중입니다. 읽으면 순위가 바뀔 수 있습니다.</p>' : train === 'error' ? '<p class="src">기차 요금을 읽지 못해 뺐습니다.</p>' : ''}`
}
// 접어 둔 기타 정보에 지금 쓰는 값을 한 줄로 보인다
const etc = () => { const fresh = anew(); for (const k of ['now', 'trade', 'ice']) $('#' + k).closest('label').hidden = fresh; $('#etc-b').textContent = `${fresh ? '차를 새로 삼' : `${num('now', 10, 3, 40)}km/L`}, 월 ${days()}일${!fresh && num('trade', 0) ? `, 시세 ${num('trade', 0).toLocaleString()}만원` : ''}` }
function costs() {
  etc()
  if (!route || dist < total()) return
  const ok = train && typeof train === 'object', last = $('#last')
  $('#last-l').hidden = !ok
  if (ok) { last.options[1].disabled = !train.lastKm; if (!train.last) last.value = train.lastKm ? 'car' : 'bus' }
  const R = ranking(), { rows, kind, pool, can, ev } = R
  ending(R); remember()
  let note = ''
  if (ok) {
    const car = last.value === 'car'
    note = `기차에는 ${train.first ? '역까지 버스·지하철 요금' : ''}${train.first && (car || train.last) ? '과 ' : ''}${car ? '내려서 전기차 충전비' : train.last ? '내려서 버스·지하철 요금' : ''}${train.first || car || train.last ? '을 더했고 ' : ''}정기권 할인은 뺐습니다. `
  } else note = train === undefined ? '기차 요금을 읽는 중입니다. ' : train === 'near' ? '25km 안쪽 출근길이라 기차 비교는 뺐습니다. ' : train === 'error' ? '기차 요금을 읽지 못했습니다. ' : '집과 직장 20km 안에 바로 이어지는 기차역이 없습니다. '
  const run = r => r.run ?? r.cost, bars = [...rows].sort((a, b) => run(a) - run(b)), max = run(bars.at(-1)), one = kind === 'all' ? bars[0] : bars.find(r => r.k === kind) // 지금 차와 기차는 차값이 없어 cost가 곧 유지비
  $('#cost-h').textContent = one ? `${kind === 'all' ? '이 가운데 유지비가 가장 적은 것은' : `${KIND[kind]} 가운데 유지비가 가장 적은 차는`} ${one.now ? '지금 차' : one.t ? '기차' : one.c.name}, ${won(run(one))}` : '한 달 유지비'
  $('#bars').innerHTML = bars.map(r => { const [a, b] = label(r, R); return `<li class="${r.t ? 't' : r.now ? 'now' : r.k}${chosen(r, R) ? ' best' : ''}"><div><b>${a}</b><small>${b}</small></div><div class="v"><i style="--w:${(run(r) / max).toFixed(3)}"></i><span>${won(run(r))}</span></div></li>` }).join('')
  const out = pool.length - can.length, blank = can.length - ev.length
  $('#cost-note').textContent = `유지비는 한 달 연료비, 통행료, 주차료입니다. 차값은 결론 탭에서 함께 따지고, 보험, 세금, 정비비는 뺐습니다. 초록은 결론에서 고른 것입니다. ${kind === 'all' ? '종류마다 몇 대만 놓았습니다. ' : ''}${kind === 'all' || kind === 'ev' ? `${out ? `왕복하고 ${SPARE}km 넘게 남지 않는 전기차 ${out}대는 뺐습니다. ` : ''}${blank ? `차값을 확인하지 못한 전기차 ${blank}대도 뺐습니다. ` : ''}` : ''}${note}이 사이트의 계산입니다.`
}
// 차 종류 고르기는 두 탭이 함께 움직인다
for (const x of document.querySelectorAll('[name=kind],[name=kind2]')) x.onchange = () => { document.querySelectorAll(`[name=kind][value=${x.value}],[name=kind2][value=${x.value}]`).forEach(y => { y.checked = true }); costs() }
for (const x of document.querySelectorAll('#mycar input,#buy,#unit,#last')) x.oninput = costs
document.querySelectorAll('[name=season],#workCharge').forEach(x => { x.onchange = again })

// 지도: 카카오 길 좌표로 그린 약도
const pen = document.createElement('canvas').getContext('2d')
function drawMap() {
  const W = svg.clientWidth, H = svg.clientHeight
  if (!W || $('#map').className) return // 다른 탭을 보는 중. 돌아오면 ResizeObserver가 다시 그린다
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  if (!route) { ink.innerHTML = `<text class="none" x="${W / 2}" y="${H / 2}" text-anchor="middle">출발하면 길이 그려집니다</text>`; return }
  const all = [...route.go.path, ...route.back.path], k = Math.cos(all[0][1] * Math.PI / 180)
  const X = all.map(p => p[0] * k), Y = all.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y)
  const s = Math.min((W - 165) / (x1 - x0 || 1e-6), (H - 90) / (y1 - y0 || 1e-6)), rw = (x1 - x0) * s, ox = 40 + (W - 165 - rw) / 2, oy = (H - (y1 - y0) * s) / 2
  const xy = p => [ox + (p[0] * k - x0) * s, oy + (y1 - p[1]) * s], line = l => 'M' + l.path.map(p => xy(p).map(v => v.toFixed(1)).join()).join('L')
  const [A, B] = [xy(route.go.path[0]), xy(route.go.path.at(-1))]
  const pins = js.flatMap((j, i) => j.at != null && dist >= j.at ? [{ p: xy(posAt(route, j.at)), n: cars[i].name, s: j.state }] : []).sort((a, b) => a.p[1] - b.p[1])
  // 차 이름은 길 오른쪽에 한 줄로 세운다. 아래쪽 끝 이름과 겹치지 않게 그 위에서 멈추고, 끝 이름은 차 이름 줄을 넘지 않게 왼쪽으로 민다
  const lx = ox + rw + 16, floor = Math.min(H - 12, Math.max(A[1], B[1], 14 + 22 * pins.length - 4) + 4)
  let y = 26; for (const p of pins) { p.y = y = Math.max(y, p.p[1] + 5); y += 22 }
  y = floor; for (const p of [...pins].reverse()) { p.y = Math.min(p.y, y); y = p.y - 22 }
  pen.font = '700 14px "Pretendard Variable","Malgun Gothic",sans-serif'
  const ends = [[A, ran.home], [B, ran.work]].map(([q, p], i) => { const t = p?.short ?? '', w = pen.measureText(t).width / 2, x = Math.max(w + 6, pins.length ? Math.min(q[0], lx - 8 - w) : q[0])
    // 멈춘 점에 덜 가리는 쪽(위나 아래)에 이름을 쓴다
    const hit = d => pins.filter(({ p: [a, b] }) => Math.abs(a - x) < w + 8 && b > q[1] + d - 20 && b < q[1] + d + 12).length
    const near = (i ? B[1] >= A[1] : A[1] > B[1]) ? 28 : -16, far = 12 - near, dy = hit(far) < hit(near) ? far : near
    return `<circle class="end" cx="${q[0]}" cy="${q[1]}" r="8"/><text x="${x}" y="${q[1] + dy}" text-anchor="middle">${esc(t)}</text>` }).join('')
  const run = dist < total() ? xy(posAt(route, dist)) : null
  ink.innerHTML = `<path class="base" d="${line(route.back)}"/><path class="base" d="${line(route.go)}"/><path class="mid" d="${line(route.go)}"/>${ends}`
    + pins.map(p => `<path class="lead" d="M${p.p[0]} ${p.p[1]}L${lx - 4} ${p.y - 5}"/><text x="${lx}" y="${p.y}">${esc(p.n)}</text>`).join('')
    // 확실히 멈춘 차의 점이 위에 오게 그린다
    + [...pins].sort((a, b) => (a.s === 'stop') - (b.s === 'stop')).map(p => `<circle class="${p.s === 'stop' ? 'pin' : 'maybe'}" cx="${p.p[0]}" cy="${p.p[1]}" r="${p.s === 'stop' ? 7 : 8}"/>`).join('')
    + (run ? `<circle class="pack" cx="${run[0]}" cy="${run[1]}" r="11"/>` : '')
}
new ResizeObserver(drawMap).observe(svg)

// 결과 내보내기: 상세 주소는 넣지 않는다
const title = () => `${ran.home.short} ↔ ${ran.work.short} ${Math.round(total())}km`
$('#share').onclick = async e => {
  const b = e.currentTarget, stops = js.flatMap((j, i) => j.state === 'stop' ? [`${cars[i].name}(${legText(j.at, route.go.km)})`] : [])
  const text = `${season()} 출근길 ${title()}\n${list.slug ? `“${list.text}” ` : ''}AI가 추천한 전기차 ${js.length}대 중 ${stops.length}대가 멈춤${stops.length ? ': ' + stops.join(', ') : ''}${js.some(j => j.state === 'trim') ? `, ${js.filter(j => j.state === 'trim').length}대는 트림에 따라 멈춤` : ''}\n추천 순위 출처: GenRank.com (${data.week}), 멈춘 자리는 인증 거리로 계산`
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); b.textContent = '문구를 복사했습니다'; setTimeout(() => { b.textContent = '문구 보내기' }, 2500) } }
  catch (x) { if (x.name !== 'AbortError') b.textContent = '보내지 못했습니다. 다시 눌러 주세요' }
}
$('#png').onclick = () => {
  const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, g = c.getContext('2d'), F = (w, s) => { g.font = `${w} ${s}px "Pretendard Variable","Malgun Gothic",sans-serif` }
  const fit = (t, w, s, max) => { do F(w, s--); while (g.measureText(t).width > max && s > 20) }
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f2623'; g.fillRect(0, 0, W, 300); g.fillStyle = '#fff'
  fit(title(), 700, 62, 960); g.fillText(title(), 60, 120)
  const n = js.filter(j => j.state === 'stop').length; F(600, 42); g.fillText(`${season()}, AI 추천 전기차 ${js.length}대 중 ${n}대가 멈춤`, 60, 210)
  farOrder(js).forEach((i, k) => {
    const j = js[i], y = 370 + k * 88, w = 620, x = 400
    g.fillStyle = '#17211c'; F(700, 32); g.fillText(cars[i].name, 60, y + 12)
    g.fillStyle = '#dfe5e2'; g.fillRect(x, y - 12, w, 24); g.fillStyle = j.state === 'back' ? '#16803f' : '#9aa39e'; g.fillRect(x, y - 12, w * (j.at ?? total()) / total(), 24); if (j.state === 'trim') { g.fillStyle = '#a5d3b5'; g.fillRect(x + w * j.at / total(), y - 12, w * (1 - j.at / total()), 24) }
    g.fillStyle = j.state === 'back' ? '#fff' : '#1f2623'; g.fillRect(x + w * route.go.km / total() - 1, y - 18, 3, 36)
    if (j.at != null) { g.fillStyle = '#17211c'; g.fillRect(x + w * j.at / total() - 5, y - 20, 10, 40); if (j.state === 'trim') { g.fillStyle = '#fff'; g.fillRect(x + w * j.at / total() - 2, y - 17, 4, 34) } }
  })
  g.fillStyle = '#56635c'; F(400, 26); g.fillText(`출처: GenRank.com ${list.slug ? `“${list.text}”` : '전기차 순위'} ${data.week}. 멈춘 자리는 인증 주행거리로 계산한 값`, 60, 1260); g.fillText('초록 막대: 돌아옴, 검은 표시: 멈춤, 흰 속: 짧은 트림만 멈춤, 가운데 선: 직장', 60, 1300)
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '겨울 출근길.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000) })
}
$('#cost-how').textContent = `차 비용은 연료비, 통행료, 넣은 주차료를 더한 값입니다. 휘발유는 1L ${P.gas.toLocaleString()}원(오피넷 전국 평균, ${P.gasDate.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3')}), 전기는 공공 충전요금 완속 ${P.slow}원과 초급속 ${P.fast}원, 연비는 한국에너지공단 표시연비로, 트림이 3개 이상 등록된 가장 최근 연도의 평균입니다(그런 해가 없으면 최근 연도). 난방을 쓰는 겨울에는 더 듭니다. 기차 요금은 다음 평일 열차의 어른 요금(국토교통부 TAGO 열차정보)입니다.`
// 탭. 휴대폰에서는 위에 붙어 있으므로, 누르면 그 탭의 처음으로 간다
function toPanel(always) { const y = $('.top').getBoundingClientRect().bottom + scrollY + 12; if (narrow.matches && (always || scrollY > y)) scrollTo({ top: y, behavior: calm.matches ? 'auto' : 'smooth' }) }
const tabs = [...document.querySelectorAll('[role=tab]')]
function show(t) { for (const x of tabs) { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on } nextText() }
tabs.forEach((t, i) => {
  t.onclick = () => { show(t); toPanel() }
  t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; show(n); n.focus() } }
})
$('#f').addEventListener('submit', () => show(tabs[0]))

// 내 길 저장: 다시 열면 칸을 채우고, 저장한 뒤 바뀐 순위와 다음 출근날 기온으로 보여 준다
const rankOf = l => Object.fromEntries(l.cars.map(c => [c.key, c.rank])), current = v => data.lists.find(l => l.slug === v) ?? data
const spot = ({ name, sub }) => ({ name, sub }), same = () => !ran || ['home', 'work'].every(k => kept[k].name === ran[k].name && kept[k].sub === ran[k].sub) && kept.workCharge === opt().workCharge && kept.ask === ask.value
const saveText = () => { $('#save').textContent = !kept ? '내 길 저장·알림' : same() ? '저장한 길·알림' : '이 길로 바꿔 저장'; $('#forget').hidden = !kept }
$('#save').onclick = () => {
  let ok = true; const was = kept
  try {
    if (!kept || !same()) {
      const k = { home: spot(ran.home), work: spot(ran.work), workCharge: opt().workCharge, ask: ask.value, list: list.slug ?? '', week: data.week, ranks: rankOf(list) }
      localStorage.setItem(KEEP, JSON.stringify(k)); kept = k
    }
  } catch { ok = false }
  saveText()
  $('#mine-h').textContent = ok ? was && was !== kept ? '이 길로 바꿔 저장했습니다' : was ? '저장해 둔 출근길입니다' : '내 출근길을 저장했습니다' : '이 브라우저는 저장을 막아 두었습니다'
  $('#mine-b').innerHTML = ok ? `<b>${esc(kept.home.name)} ↔ ${esc(kept.work.name)}</b><br>이 브라우저에만 있습니다. 다시 열면 길이 채워져 있고 바뀐 순위를 알려 줍니다.` : '길은 저장하지 못했지만 알림은 받을 수 있습니다.'
  $('#mine').showModal()
}
$('#forget').onclick = () => { try { localStorage.removeItem(KEEP) } catch { /* 저장된 것이 없음 */ } kept = null; saveText(); $('#mine').close() }
if (kept?.home?.name && kept.work?.name) {
  $('#home').value = kept.home.name; $('#work').value = kept.work.name; $('#workCharge').checked = !!kept.workCharge
  if ([...ask.options].some(o => o.value === kept.ask)) ask.value = kept.ask
  document.querySelector('[value=temp]').checked = true
  if (!kept.ask) first = current(kept.list)
  lineup()
  const l = current(kept.list), old = kept.week !== data.week
  const m = moves(old ? l.cars.map(c => ({ ...c, prev: kept.ranks?.[c.key] })) : l.cars)
  $('#i-news').innerHTML = `${old ? `${esc(kept.week)}에 저장한 뒤` : '지난주보다'} ${m.length ? `바뀐 순위: ${m.slice(0, 4).join(', ')}` : '순위는 그대로입니다'}.`
  if (old) try { localStorage.setItem(KEEP, JSON.stringify(kept = { ...kept, week: data.week, ranks: rankOf(l) })) } catch { /* 다음에 다시 */ }
} else kept = null
saveText()

// 첫 화면: 기존 결과 불러오기와 새로 시작하기. 결과는 이 브라우저에만 최근 5개를 두고, 불러오면 지금 순위와 차값으로 다시 계산한다
const PAST = 'results', VALS = { now: 10, trade: 0, aid: 0, days: 22, park: 0 }
let past = []
let fresh = true // 결과를 남긴 적이 없으면, 전에 저장한 내 길을 목록에 넣는다
try { const v = localStorage.getItem(PAST); fresh = v === null; past = JSON.parse(v) ?? [] } catch { /* 저장을 막은 브라우저 */ }
if (!Array.isArray(past)) past = []
if (fresh && kept) past = [{ home: kept.home, work: kept.work, workCharge: kept.workCharge, ask: kept.ask, season: 'temp' }]
const keepPast = () => { try { localStorage.setItem(PAST, JSON.stringify(past)) } catch { /* 저장을 막은 브라우저 */ } }
const samePast = (a, b) => ['home', 'work'].every(k => a[k].name === b[k].name && a[k].sub === b[k].sub)
function remember() {
  if (!ran || document.body.classList.contains('intro')) return
  const r = { at: Date.now(), home: spot(ran.home), work: spot(ran.work), workCharge: opt().workCharge, ice: $('#ice').checked, buy: $('#buy').value, season: opt().season, ask: ask.value, head: $('#end-b h2').textContent }
  for (const k in VALS) r[k] = num(k, VALS[k])
  past = [r, ...past.filter(p => !samePast(p, r))].slice(0, 5); keepPast()
}
function intro(form) {
  $('#i-pick').hidden = form || !past.length; $('#n-f').hidden = !$('#i-pick').hidden; $('#n-old').hidden = !past.length
  $('#i-list').innerHTML = past.map((p, i) => `<li><button type="button" data-i="${i}"><b>${esc(p.home.name)} → ${esc(p.work.name)}</b><span>${esc(p.head ?? '저장한 길')}</span><small>${p.at ? `${new Date(p.at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}, 월 ${esc(p.days)}일 출근, ${p.buy === 'new' ? '차를 새로 삼' : `지금 차 ${esc(p.now)}km/L`}` : '불러오면 계산합니다'}</small></button><button type="button" class="del" data-x="${i}" aria-label="${esc(p.home.name)}에서 ${esc(p.work.name)} 결과 지우기">지우기</button></li>`).join('')
}
const view = on => { document.body.classList.toggle('intro', on); scrollTo(0, 0) }
// 결과 화면으로 넘어간다. 집이나 직장이 비었으면 칸을 비운 채 넘어가 무엇이 필요한지 알린다
function open(r) {
  turn++; cancelAnimationFrame(raf); route = ran = null; $('#start').disabled = false; $('#after').hidden = true
  history.pushState({ run: 1 }, ''); view(false); show(tabs[0]); noCost()
  for (const k in VALS) $('#' + k).value = r[k] ?? VALS[k]
  $('#home').value = r.home?.name ?? ''; $('#work').value = r.work?.name ?? ''; $('#workCharge').checked = !!r.workCharge; $('#ice').checked = r.ice !== false; $('#buy').value = r.buy === 'new' ? 'new' : 'have'
  document.querySelector(`[name=season][value=${['warm', 'temp'].includes(r.season) ? r.season : 'cold'}]`).checked = true
  ask.value = [...ask.options].some(o => o.value === r.ask) ? r.ask : ''
  etc()
  const miss = [['home', '출발지'], ['work', '도착지']].filter(([k]) => !$('#' + k).value.trim())
  if (!miss.length) return $('#f').requestSubmit()
  lineup(); $('#lanes').innerHTML = lanesHtml(list); lanes = [...document.querySelectorAll('.lane')]
  $('#map').className = 'idle'; $('#odo').textContent = ''; $('#ends').innerHTML = '<span>집</span><span>직장</span><span>집</span>'; drawMap()
  status(`${miss.map(m => m[1]).join('와 ')}가 없어 계산할 수 없습니다<small>${miss.map(([k]) => k === 'home' ? '집' : '직장').join('과 ')} 칸을 채우고 출발을 누르면 계산합니다. 나머지 값은 그대로 넣어 두었습니다.</small>`, true)
  $('#' + miss[0][0]).focus({ preventScroll: true })
}
$('#n-f').onsubmit = e => {
  e.preventDefault(); want = null
  const r = { workCharge: $('#n-charge').checked }
  for (const k of ['home', 'work']) r[k] = { name: $('#n-' + k).value.trim() }
  for (const k of ['now', 'trade', 'aid', 'days']) if ($('#n-' + k).value !== '') r[k] = $('#n-' + k).value
  // 예시 길은 편도 100km 언저리라 자동으로 두면 날마다 질문이 바뀐다. 그대로면 전기차 종합 순위로 달린다
  if (['home', 'work'].every(k => r[k].name === $('#n-' + k).defaultValue)) r.ask = 'all'
  open(r)
}
// 칸을 누르면 들어 있는 예시 값이 골라져 바로 고쳐 쓸 수 있다
$('#n-f').addEventListener('focusin', e => { if (e.target.matches('input:not([type=checkbox])')) e.target.select() })
$('#i-new').onclick = () => { intro(true); $('#n-home').focus() }
$('#n-old').onclick = () => intro()
$('#i-list').onclick = e => {
  const b = e.target.closest('button'); if (!b) return
  if (b.dataset.x) { past.splice(+b.dataset.x, 1); keepPast(); return intro() }
  want = past[b.dataset.i]; place.home = place.work = null; open(want)
}
$('#back').onclick = () => history.back()
onpopstate = e => { const run = !!e.state?.run; if (!run) intro(); view(!run) }
history.replaceState(null, ''); etc(); intro(); document.body.classList.remove('wait')
$('#start').disabled = false // 여기까지 다 읽은 뒤에야 누를 수 있다
