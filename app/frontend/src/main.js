import data from './data/cars.json'
import { best, COLD, driveCost, farOrder, judge, legText, man, posAt, SPARE, trainCost } from './logic.js'
import { esc, FAR, G, lanesHtml, longList, moves, range, rankText, source } from './render.js'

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
let route = null, train, js = [], names = {}, raf = 0, turn = 0, lap = 0, dist = 0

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
for (const id of ['home', 'work']) {
  const input = $('#' + id), list = $(`#${id}-list`); let t, seq = 0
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
async function pick(id) {
  if (place[id]) return place[id]
  const { items } = await call('search', { q: $('#' + id).value })
  if (!items.length) throw new Error(`“${esc($('#' + id).value)}”을(를) 찾지 못했습니다. 동네나 역 이름으로 넣어 보세요.`)
  return place[id] = items.find(p => p.sub === kept?.[id]?.sub && p.name === kept[id].name) ?? items[0]
}

$('#f').onsubmit = async e => {
  e.preventDefault()
  if (narrow.matches) $('.board').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }) // 휴대폰은 결과로 바로 내려간다
  lap++
  const n = ++turn, btn = $('#start'); btn.disabled = true; cancelAnimationFrame(raf)
  $('#home-list').hidden = $('#work-list').hidden = true; $('#after').hidden = true; noCost()
  status('길을 찾고 있습니다.')
  const slow = setTimeout(() => status('길을 찾고 있습니다. <small>4초가 넘었습니다. 연결이 느린 것 같아요.</small>'), 4000)
  try {
    const [home, work] = [await pick('home'), await pick('work')]
    const [r, t] = await Promise.all([call('commute', { home, work }), call('weather', { home }).catch(() => null)]); if (n !== turn) return
    temp = t; $('#temp').textContent = t ? `${t.day} ${t.temp}도` : '기온 못 읽음'
    const radio = document.querySelector('[value=temp]'); radio.disabled = !t; if (!t && radio.checked) document.querySelector('[value=cold]').checked = true
    route = r; ran = { home, work }; train = r.go.km > 25 ? undefined : 'near'
    $('#ends').innerHTML = [home, work, home].map(p => `<span>${esc(p.short)}</span>`).join('')
    $('#map').className = ''; lineup(); begin()
    // 새 길은 옅은 데서 서서히 진해지며 나타난다
    if (!calm.matches) ink.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200, easing: 'ease-out' })
    if (!train) call('train', { home, work }).then(t => { if (n === turn) { train = t.train; costs() } }, () => { if (n === turn) { train = 'error'; costs() } })
  } catch (x) { if (n !== turn) return; route = ran = null; drawMap(); $('#odo').textContent = ''; for (const l of lanes) { l.className = 'lane'; l.querySelector('.run').style.width = 0; l.querySelector('.say').innerHTML = ''; l.querySelector('.near').hidden = true } status(esc(x.message), true) }
  finally { clearTimeout(slow); btn.disabled = false }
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
  return `${pickd != null ? `<span class="pick">이 길에는 <em>${esc(cars[pickd].name)}</em></span> <span class="rest">${head}</span>` : stop === n ? `${n}대 모두 충전 없이는 못 돌아옵니다` : b != null ? '여유 있게 돌아오는 차가 없습니다' : '확실히 돌아오는 차가 없습니다'}<small>${why} ${$('#workCharge').checked ? '집과 직장에서 충전' : '집에서만 충전'}${opt().season === 'temp' && temp.temp < COLD ? ', 영하 7도 아래라 더 짧을 수 있음' : ''}.${stale()}${tail}</small>`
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
// 다음 할 일: 비용 탭에서는 멈추는 곳으로, 권할 차가 없으면 충전소로, 그 밖에는 비용으로
const halt = () => pickd == null ? farOrder(js).find(i => js[i].at != null) : undefined, onCost = () => !$('#cost').hidden
const nextText = () => { $('#next').textContent = onCost() ? '멈추는 곳 보기' : halt() != null ? '가는 길 충전소 찾기' : '한 달 비용 보기' }
$('#next').onclick = () => {
  if (!onCost() && halt() != null) return near(halt())
  const t = tabs[onCost() ? 0 : 1]; show(t); t.focus({ preventScroll: true }); toPanel(true)
}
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

// 한 달 비용
const P = data.price
$('#unit').innerHTML = `<option value="${P.slow}">완속 ${P.slow}원</option><option value="${P.fast}">초급속 ${P.fast}원</option>`
function noCost() { $('#bars').innerHTML = ''; $('#cost-h').textContent = '한 달에 드는 돈'; $('#cost-note').textContent = '길을 찾으면 차와 기차 비용이 나옵니다.'; $('#last-l').hidden = true }
function costs() {
  if (!route || dist < total()) return
  const days = Math.min(31, Math.max(1, +$('#days').value || 22)), park = Math.max(0, +$('#park').value || 0), unit = +$('#unit').value
  const base = { km: total(), toll: route.go.toll + route.back.toll, days }
  const ev = cars.map((c, i) => ({ n: c.name, u: c.slug, best: i === pickd, r: `${list.slug ? '질문' : 'GenRank'} ${rankText(c, list.gaps)}`, c: driveCost({ ...base, eff: c.eff, unit }) + park, s: js[i].state })).filter(r => r.s !== 'stop').sort((a, b) => a.c - b.c)
  const rows = [...ev.map(r => ({ n: r.n, u: r.u, best: r.best, d: r.r + (r.s === 'trim' ? ', 긴 트림만' : ''), c: r.c })), ...data.fuel.map(f => ({ n: f.name, u: f.slug, d: `참고, ${f.cat.endsWith('suvs') ? 'SUV' : '승용차'} ${f.rank}위, ${f.eff}km/L`, ref: 1, c: driveCost({ ...base, eff: f.eff, unit: P.gas }) + park }))]
  const ok = train && typeof train === 'object', lastSel = $('#last')
  $('#last-l').hidden = !ok
  let note = ''
  if (ok) {
    lastSel.options[1].disabled = !train.lastKm; if (!train.last) lastSel.value = train.lastKm ? 'car' : 'bus'
    const car = lastSel.value === 'car', e = ev[0] ? cars.find(c => c.name === ev[0].n).eff : 5
    rows.push({ t: 1, n: `${train.grade} ${train.from}→${train.to}`, d: `편도 ${train.fare.toLocaleString()}원, ${train.min}분`, c: trainCost(train, days, { type: lastSel.value, eff: e, unit }) })
    note = `기차에는 ${train.first ? '역까지 버스·지하철 요금' : ''}${train.first && (car || train.last) ? '과 ' : ''}${car ? '내려서 전기차 충전비' : train.last ? '내려서 버스·지하철 요금' : ''}${train.first || car || train.last ? '을 더했고 ' : ''}정기권 할인은 뺐습니다. `
  } else note = train === undefined ? '기차 요금을 읽는 중입니다. ' : train === 'near' ? '25km 안쪽 출근길이라 기차 비교는 뺐습니다. ' : train === 'error' ? '기차 요금을 읽지 못했습니다. ' : '집과 직장 20km 안에 바로 이어지는 기차역이 없습니다. '
  rows.sort((a, b) => a.c - b.c)
  const max = rows.at(-1).c, t = rows.find(r => r.t), car = rows.find(r => r.best) ?? rows.find(r => !r.t && !r.ref) ?? rows.find(r => !r.t)
  $('#cost-h').textContent = t && car ? (t.c < car.c ? `기차가 ${car.n}보다 한 달 ${man(car.c - t.c)} 쌉니다` : `${car.n}, 기차보다 한 달 ${man(t.c - car.c)} 쌉니다`) : '한 달에 드는 돈'
  $('#bars').innerHTML = rows.map(r => `<li class="${r.t ? 't' : r.ref ? 'ref' : r.best ? 'best' : ''}"><div><b>${esc(r.n)}</b><small>${r.u ? `<a href="${G}e/${encodeURIComponent(r.u)}">${esc(r.d)}</a>` : esc(r.d)}${r.best ? ' <em>이 길 추천</em>' : ''}</small></div><div class="v"><i style="--w:${(r.c / max).toFixed(3)}"></i><span>${man(r.c)}</span></div></li>`).join('')
  $('#cost-note').textContent = `${note}${cars.length > ev.length ? `길에서 멈추는 전기차 ${cars.length - ev.length}대는 뺐습니다. ` : ''}차값과 보험료도 뺐습니다. 이 사이트의 계산입니다.`
}
for (const id of ['days', 'park', 'unit', 'last']) $('#' + id).oninput = costs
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
  pen.font = '700 14px "IBM Plex Sans KR","Malgun Gothic",sans-serif'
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
  const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, g = c.getContext('2d'), F = (w, s) => { g.font = `${w} ${s}px "IBM Plex Sans KR","Malgun Gothic",sans-serif` }
  const fit = (t, w, s, max) => { do F(w, s--); while (g.measureText(t).width > max && s > 20) }
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#00623d'; g.fillRect(0, 0, W, 300); g.fillStyle = '#fff'
  fit(title(), 700, 62, 960); g.fillText(title(), 60, 120)
  const n = js.filter(j => j.state === 'stop').length; F(600, 42); g.fillText(`${season()}, AI 추천 전기차 ${js.length}대 중 ${n}대가 멈춤`, 60, 210)
  farOrder(js).forEach((i, k) => {
    const j = js[i], y = 370 + k * 88, w = 620, x = 400
    g.fillStyle = '#17211c'; F(700, 32); g.fillText(cars[i].name, 60, y + 12)
    g.fillStyle = '#dfe5e2'; g.fillRect(x, y - 12, w, 24); g.fillStyle = j.state === 'back' ? '#16803f' : '#7b8681'; g.fillRect(x, y - 12, w * (j.at ?? total()) / total(), 24); if (j.state === 'trim') { g.fillStyle = '#a5d3b5'; g.fillRect(x + w * j.at / total(), y - 12, w * (1 - j.at / total()), 24) }
    g.fillStyle = j.state === 'back' ? '#fff' : '#00623d'; g.fillRect(x + w * route.go.km / total() - 1, y - 18, 3, 36)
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
  status(`저장한 내 출근길입니다. 출발을 누르면 다음 출근날 기온으로 달립니다.<small>${old ? `${esc(kept.week)}에 저장한 뒤` : '지난주보다'} ${m.length ? `바뀐 순위: ${m.slice(0, 4).join(', ')}` : '순위는 그대로입니다'}.</small>`)
  if (old) try { localStorage.setItem(KEEP, JSON.stringify(kept = { ...kept, week: data.week, ranks: rankOf(l) })) } catch { /* 다음에 다시 */ }
} else kept = null
saveText()
$('#start').disabled = false // 여기까지 다 읽은 뒤에야 누를 수 있다
