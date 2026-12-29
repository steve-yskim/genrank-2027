// 화면의 동작. 순위, 질문, 측정 주는 모두 cars.json에서 온다. cars.json은 scripts/build_data.py가 GenRank.com API 응답으로 만든다
// 결과 뒤에 이어서 할 일: 멈춘 차의 충전소(#dlg), 총 예상비용·시간의 세부 내역(#calc), 그림·표 복사(copy.js), 결과 저장과 지난 결과(#keep), 저장한 길의 월요일 알림(alarm.js)
// 다시 열면: 지난번 내 답과 그 뒤 바뀐 순위·기름값을 첫 화면에 보여 주고(#last, last.js), 저장한 길(KEEP)을 채워 둔다(#i-news)
import data from './data/cars.json'
import { AGE, base, best, burden, buyTax, carTax, CLOSE, COLD, DAYS, decide, driveCost, eun, evCut, extra, fade, FARMIN, farOrder, handy, judge, legText, life, LIFE, pair, pickRide, posAt, ro, span, tollCut, town, trainCost, twins, waiting } from './logic.js'
import { watchBrand } from './brand.js'
import { copyImage, copyTable, table } from './copy.js'
import { call, MSG, rest, status, tellSlow } from './messages.js' // 비거나, 늦거나, 실패했을 때의 글
import { dayOf, lastHtml, SAMPLES, seen, TWO } from './last.js' // 첫 화면의 지난번 내 답
import { esc, FAR, G, guestOf, lanesHtml, longList, moves, range, source } from './render.js'

watchBrand(); document.fonts?.load('16px GenRankName', 'GenRank.com').catch(() => {}) // 복사하는 그림이 쓰기 전에 읽어 둔다
const $ = s => document.querySelector(s), svg = $('#map>svg'), ink = $('#ink')
let first = longList(data), cars = first.cars, lanes = [...document.querySelectorAll('.lane')]
const calm = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 1279px)') // 왼쪽에 조건 판을 펴 둘 자리가 없는 폭. 휴대폰과 태블릿이 같은 틀을 쓴다
narrow.onchange = () => { $('#status').style.minHeight = ''; tuck(true) }
const lock = on => { $('#after').inert = $('#copy').inert = $('#next').inert = on } // 단추 줄은 늘 같은 자리에 있고, 길을 찾는 동안만 눌리지 않는다
const place = { home: null, work: null }
// 지금 화면의 결과가 나온 집과 직장. 칸을 고쳐도 다음 출발 전에는 바뀌지 않는다
let ran = null
// 예시 길은 종합 순위로 고정해 연다. 사람이 고른 질문이 아니면(asked), 결과 화면에서 길을 바꿀 때 자동으로 돌린다
let asked = false, opened = ''
const typed = () => ['home', 'work'].map(k => $('#' + k).value.trim()).join('|')
// 저장한 내 길. 이 브라우저에만 있고 좌표는 넣지 않는다
const KEEP = 'my-commute'
let kept = null, temp = null
try { kept = JSON.parse(localStorage.getItem(KEEP)) } catch { /* 저장을 막은 브라우저 */ }
let route = null, train, rush, js = [], guest = null, // guest: 비교용 종합 1위 차
   names = {}, raf = 0, turn = 0, lap = 0, dist = 0

$('#w-go').onclick = () => $('#f').requestSubmit()

// 집과 직장 칸의 높이를 글에 맞춘다. field-sizing을 아는 브라우저는 CSS가 한다
const tall = () => { if (!CSS.supports('field-sizing', 'content')) for (const x of document.querySelectorAll('.place textarea')) { x.style.height = 'auto'; if (x.scrollHeight) x.style.height = x.scrollHeight + 'px' } }
addEventListener('resize', tall); addEventListener('focusin', e => { if (e.target.matches('.place textarea')) tall() }); addEventListener('load', tall)
// 고치지 않을 때 보이는 한 줄. 휴대폰의 결과 화면은 칸이 좁아 시·도를 뺀 동네 이름을 쓴다
const lineOf = () => { for (const x of document.querySelectorAll('.place textarea')) { const s = x.nextElementSibling, v = x.value.trim(), w = v.split(/\s+/); s.textContent = !v ? x.placeholder : x.id.startsWith('n-') || innerWidth > 700 ? v : w.slice(w.length > 2 ? 1 : 0).join(' '); s.classList.toggle('ph', !v) } }
addEventListener('resize', lineOf); addEventListener('focusout', lineOf); addEventListener('load', lineOf); addEventListener('pageshow', lineOf)

// 장소 고르기
for (const box of ['home', 'work', 'n-home', 'n-work']) {
  const id = box.replace('n-', ''), input = $('#' + box), list = $(`#${box}-list`); let t, seq = 0
  const hide = () => { list.hidden = true }
  input.oninput = () => {
    if (/\n/.test(input.value)) input.value = input.value.replace(/\s*\n\s*/g, ' ').trim()
    tall()
    place[id] = null; guess[id] = ''; clearTimeout(t); const n = ++seq, m = turn
    if (input.value.trim().length < 2) return hide()
    t = setTimeout(async () => {
      try {
        const { items } = await call('search', { q: input.value }); if (n !== seq || m !== turn) return // 그사이 출발을 눌렀으면 목록을 띄우지 않는다
        list.innerHTML = items.length ? items.map((p, i) => `<li><button type="button" data-i="${i}">${esc(p.name)}<small>${esc(p.sub)}</small></button></li>`).join('') : `<li><button type="button">${MSG.noPlace}</button></li>`
        list.hidden = false
        list.onclick = e => { const b = e.target.closest('button'), p = b && items[b.dataset.i]; if (p) { place[id] = p; input.value = p.name; tall(); lineOf() } hide() }
      } catch { hide() }
    }, 300)
  }
  input.parentNode.addEventListener('focusout', e => { if (!input.parentNode.contains(e.relatedTarget)) hide() })
  input.parentNode.addEventListener('keydown', e => { if (e.key === 'Escape') hide() })
  // 여러 줄 칸이지만 줄은 저절로만 바뀐다. 엔터는 계산하기이고, 자판의 “다음”(손으로 누르는 화면의 집 칸)은 직장 칸으로 간다
  input.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return
    e.preventDefault()
    if (id === 'home' && matchMedia('(pointer: coarse)').matches) $('#' + box.replace('home', 'work')).focus(); else if (!input.form.querySelector('.big,#start').disabled) input.form.requestSubmit()
  })
}
let want = null // 불러온 결과의 집과 직장. 이름이 같은 다른 곳으로 가지 않게 한다
const guess = { home: '', work: '' }
// 칸에 친 이름으로 찾은 후보. 목록에서 골랐거나 불러온 곳이면 하나뿐이고 틀림없다
async function find(id) {
  if (place[id]) return { l: [place[id]], keep: true }
  const q = $('#' + id).value.trim()
  if (q.length < 2) throw new Error(MSG.short(id === 'home' ? '집' : '직장'))
  const { items } = await call('search', { q })
  if (!items.length) throw new Error(`“${esc(q)}” ${MSG.noPlace}`)
  const known = items.find(p => [want, kept].some(k => k?.[id]?.sub === p.sub && k[id].name === p.name))
  return known ? { l: [known] } : { l: twins(q, items), q, same: items.filter(p => p.sub !== '주소' && base(p.name) === base(q)) }
}
// 같은 이름이 여러 도시에 있으면 상대쪽에 가까운 곳으로 하고, 어디로 계산했는지 알린다
async function ends() {
  const [h, w] = [await find('home'), await find('work')], got = pair(h.l, w.l)
  // 아주 먼 길은 장소를 잘못 찾았을 수 있어 늘 알린다(고성군청처럼 다른 도의 것을 검색이 돌려주지 않을 때)
  const long = Math.hypot((got[0].x - got[1].x) * 88.8, (got[0].y - got[1].y) * 111) > 200
  ;['home', 'work'].forEach((id, i) => {
    const { l, q, same, keep } = [h, w][i], p = place[id] = got[i]; if (keep) return
    guess[id] = !q || p.sub === '주소' || !long && l.length === 1 && base(p.name) === base(q) && same.every(x => town(x) === town(p)) ? '' : ` “${esc(q)}”${eun(q)} ${esc(p.name)}(${esc(p.sub.split(' ').slice(0, 2).join(' '))})${ro(p.name.replace(/\(.*?\)$/, ''))} 계산했습니다. 다른 곳이면 목록에서 골라 주세요.`
  })
  return got
}

$('#f').onsubmit = async e => {
  e.preventDefault()
  rest(0); lap++
  if (!asked && ask.value === 'all' && typed() !== opened) ask.value = ''
  const n = ++turn, btn = $('#start'); btn.disabled = true; cancelAnimationFrame(raf)
  $('#home-list').hidden = $('#work-list').hidden = true; lock(true); running = false; noCost(); $('#cost-h').innerHTML = $('#end-h').innerHTML = MSG.finding
  status(MSG.finding)
  tuck(true)
  const slow = tellSlow(() => n === turn)
  try {
    const [home, work] = await ends()
    const [r, t] = await Promise.all([call('commute', { home, work }), call('weather', { home }).catch(() => null)]); if (n !== turn) return
    temp = t; $('#temp').textContent = t ? `${t.day} 예보 ${t.temp}도` : MSG.weather
    const radio = document.querySelector('[value=temp]'); radio.disabled = !t; if (!t && radio.checked) document.querySelector('[value=cold]').checked = true
    route = r; ran = { home, work }; train = undefined; rush = undefined
    $('#ends').innerHTML = [home, work, home].map(p => `<span>${esc(p.short)}</span>`).join('')
    $('#map').className = ''; lineup(); condText(); begin(); toPanel()
    // 새 길은 옅은 데서 서서히 진해지며 나타난다
    if (!calm.matches) ink.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200, easing: 'ease-out' })
    call('rush', { home, work }).then(t => { if (n === turn) { rush = t; costs() } }, () => { if (n === turn) { rush = 'error'; costs() } })
    call('train', { home, work, near: r.go.km <= 25 }).then(t => { if (n === turn) { train = t; costs() } }, () => { if (n === turn) { train = 'error'; costs() } })
  } catch (x) { if (n !== turn) return; route = ran = null; noCost(); drawMap(); $('#odo').textContent = ''; for (const l of lanes) { l.className = l.classList.contains('guest') ? 'lane guest' : 'lane'; l.querySelector('.run').style.width = 0; l.querySelector('.say').innerHTML = ''; l.querySelector('.near').hidden = true } if (x.wait) rest(x.wait); else status(esc(x.message), true) }
  finally { clearTimeout(slow); if (n === turn) { btn.disabled = false; condText() } }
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
  $('#lanes').innerHTML = lanesHtml(next, data); $('#from').innerHTML = source(next)
  lanes = [...document.querySelectorAll('.lane')]
}
// 길을 찾는 동안에는 옛 길로 다시 달리지 않는다. 찾고 나면 새 조건으로 달린다
const again = () => { etc(); if ($('#start').disabled) return; lineup(); condText(); if (route) begin() }
ask.onchange = () => { asked = true; again() }
const opt = () => ({ season: document.querySelector('[name=season]:checked').value, workCharge: $('#workCharge').checked, temp: temp?.temp })
const season = () => ({ cold: '겨울', warm: '상온', temp: temp ? `${temp.day} ${temp.temp}도` : '겨울' })[opt().season]
// 좁은 화면: 집과 직장 칸은 맨 윗줄에 늘 있고, 나머지 조건은 왼쪽 책갈피를 누르면 나오는 서랍에 있다
let sliding
const folded = () => $('#pull').getAttribute('aria-expanded') === 'false'
const condText = () => {
  // 좁은 칸에는 시도를 뺀 이름을 보인다. 찾은 곳의 이름이 아니라 친 글에서 만들어, 계산이 끝나도 글이 바뀌지 않는다
  lineOf()
  // 서랍이 열리면 입력칸이 그리로 옮겨 가므로, 윗줄에는 같은 모양의 그림을 남긴다
  document.querySelectorAll('#row b').forEach((b, i) => { b.textContent = innerWidth > 700 ? $(['#home', '#work'][i]).value : $(['#home', '#work'][i] + ' ~ .short').textContent })
  $('#cond').disabled = $('#start').disabled
}
// 서랍은 다 들어간 뒤에 맨 윗줄로 돌아온다. 그래야 밀려 들어가는 모습이 보인다
function tuck(on) {
  const s = $('#sign'), slide = on && !folded() && narrow.matches && !calm.matches, done = () => { s.classList.remove('out'); s.classList.toggle('fold', on) }
  if (on && narrow.matches && s.contains(document.activeElement) && document.activeElement !== $('#pull')) document.activeElement.blur() // 결과를 자판이 가리지 않게
  clearTimeout(sliding); $('#pull').setAttribute('aria-expanded', !on); $('#pull').textContent = on ? '조건' : '접기'; condText()
  if (slide) { s.classList.add('out'); sliding = setTimeout(done, 220) } else done()
}
const pull = () => { if (folded()) mark($('#pull')); tuck(!folded()); $('#pull').focus({ preventScroll: true }) }
$('#pull').onclick = pull
for (const k of ['home', 'work']) { $('#' + k).addEventListener('input', condText); $('#' + k).parentNode.addEventListener('focusout', condText) }
const need = () => opt().workCharge ? Math.max(route.go.km, route.back.km) : total()
const total = () => route.go.km + route.back.km

const every = () => guest ? [...js, guest.j] : js
function begin() {
  const { go, back } = route, o = opt(), mine = ++lap
  js = cars.map(c => judge(c, go.km, back.km, o)); names = {}
  const g = guestOf(list, data); guest = g && { c: g, j: judge(g, go.km, back.km, o) }
  for (const l of lanes) l.querySelector('.turn').style.left = go.km / total() * 100 + '%'
  const s = every().flatMap((j, i) => j.at == null ? [] : [{ i, p: posAt(route, j.at) }])
  if (s.length) call('regions', { points: s.map(({ p }) => ({ x: p[0], y: p[1] })) }).then(r => { if (mine === lap) { s.forEach(({ i }, k) => { names[i] = r.names[k] }); if (dist >= total()) finish() } }, () => {})
  lock(false)
  cancelAnimationFrame(raf)
  for (const l of lanes) l.style.transform = ''
  arrange(lanes.map((_, i) => i))
  if (calm.matches || document.hidden || $('#p-stop').hidden) return finish() // 다른 탭을 보고 있으면 달리지 않고 결과만 바꾼다
  // 비용과 결론은 길을 찾은 순간 정해진다. 차가 다 달릴 때까지 기다리지 않고 바로 보인다
  verdict(); costs(); running = true
  // 휴대폰은 결론의 줄 수가 달라, 나올 높이를 미리 재서 비워 둔다. 도착할 때 화면이 밀리지 않는다
  const s0 = $('#status'); s0.style.minHeight = ''
  if (narrow.matches) { status(verdict()); s0.style.minHeight = s0.offsetHeight + 'px' }
  const t0 = performance.now(), ms = 2000
  // 휴대폰은 결론이 나올 표지판에서 거리 숫자가 올라간다. 숫자는 화면 낭독기가 읽지 않는다
  status(`${narrow.matches ? `<span aria-hidden="true"><span id="leg">출근길</span> <em id="km">0km</em>, </span>${cars.length}대가 함께 달립니다` : `${cars.length}대가 함께 출발했습니다`}<small>${ask.value ? '' : `편도 ${FAR}km ${go.km >= FAR ? '이상은' : '미만은'} `}${list.slug ? `“${esc(list.text)}”` : '전기차 종합'} 순위의 차로 달립니다.</small>`)
  const tick = t => { const f = Math.min(1, (t - t0) / ms); frame(total() * f); if (f < 1) raf = requestAnimationFrame(tick); else finish() }
  raf = requestAnimationFrame(tick)
}
function frame(d) {
  dist = d
  const T = total(), home = d >= T, limit = need(), when = season()
  every().forEach((j, i) => {
    const l = lanes[i], end = j.at != null && d >= j.at, run = l.querySelector('.run'), st = end ? j.state : home ? 'back' : ''
    run.style.width = Math.min(d, j.state === 'stop' ? j.at : T) / T * 100 + '%'
    run.style.setProperty('--at', (j.at ?? 0) / Math.max(d, 1) * 100 + '%')
    l.querySelector('.mark').style.left = (j.at ?? 0) / T * 100 + '%'
    l.className = `lane ${guest && i === js.length ? 'guest' : ''} ${st} ${home ? 'home' : ''} ${j.at != null && j.at <= route.go.km ? 'out' : ''}`
    l.querySelector('.near').hidden = !(home && j.at != null)
    const r = range([j.lo, j.hi]), at = j.at != null && legText(j.at, route.go.km)
    l.querySelector('.say').innerHTML = st === 'stop' ? `<b>멈춤, ${at}</b><small>${esc(names[i] ?? '')} <span class="r">(${r})</span></small>`
      : st === 'trim' ? `<b>일부 멈춤, ${at}</b><small>${esc(names[i] ?? '')} <span class="r">(${r})</span></small>`
      : st === 'back' ? `<b>돌아옴</b><small>${Math.floor(j.lo - limit)}km 넘게 남음 <span class="r">(${r})</span></small>` : `<b>${when} ${r}</b><small>&nbsp;</small>`
  })
  const out = d < route.go.km, leg = out ? '출근길' : '퇴근길', km = `${Math.round(out ? d : d - route.go.km)}km`, big = $('#km')
  if (big) { big.textContent = km; $('#leg').textContent = leg }
  $('#odo').textContent = `왕복 ${Math.round(T)}km, 통행료 ${(route.go.toll + route.back.toll).toLocaleString()}원`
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
  const tick = t => { const f = Math.min(1, Math.max(0, (t - t0) / 450)); put(f); if (f < 1) raf = requestAnimationFrame(tick) }
  put(0); raf = requestAnimationFrame(tick)
}
// 결론 한 줄과 까닭
function verdict() {
  const c = s => js.filter(j => j.state === s).length, stop = c('stop'), trim = c('trim'), n = js.length
  const left = i => Math.floor(js[i].lo - need())
  pickd = best(js)
  const far = farOrder(js)[0], end = j => `${legText(j.at, route.go.km)}에서 ${j.state === 'trim' ? '일부 모델이 ' : ''}멈춥니다`
  const head = stop ? `${n}대 중 ${stop}대는 돌아오지 못${trim ? `하고, ${trim}대는 일부 모델만 돌아옵니다` : '합니다'}` : trim ? `${n}대 중 ${trim}대는 일부 모델이 멈춥니다` : `${n}대 모두 돌아옵니다`
  // 종합 순위가 아닌 질문으로 달릴 때도 종합 1위가 이 길에서 어떻게 되는지 알려 준다
  const t = guest?.j ?? (list.slug ? js[cars.findIndex(c => c.key === data.cars[0].key)] : null)
  const same1 = t && data.cars[0].key === cars[0].key
  const tail = t && !same1 ? ` 종합 1위 ${esc(data.cars[0].name)}${t.at == null ? '도 돌아옵니다' : `${eun(data.cars[0].name)} ${end(t)}`}.` : ''
  const why = pickd == null ? `가장 멀리 가는 ${esc(cars[far].name)}도 ${legText(js[far].at, route.go.km)}에서 ${js[far].state === 'stop' ? '멈춥니다' : '멈출 수 있습니다'}.` : `${head}. ${esc(cars[pickd].name)}${eun(cars[pickd].name)} ${list.slug ? '이 질문' : '종합'} 순위 ${cars[pickd].rank}위${pickd ? `이고, ${cars[0].rank}위 ${esc(cars[0].name)}${eun(cars[0].name)} ${end(js[0])}` : '입니다'}.`
  return `${pickd != null ? `GenRank.com 전기차 추천 중에 왕복되고 순위가 가장 높은 것은 <em>${esc(cars[pickd].name)}</em><span class="sep">, </span><span class="num"><b>${left(pickd)}km</b> 넘게 남음</span>` : stop === n ? MSG.noCar(n) : '확실히 돌아오는 차가 없습니다'}<small>${$('#workCharge').checked ? '집과 직장에서 충전하면' : '집에서만 충전하면'} ${why}${opt().season === 'temp' && temp.temp < COLD ? ' 영하 7도 아래라 실제로는 더 짧을 수 있습니다.' : ''}${pickd != null && later(cars[pickd]) < need() ? ` 지금은 돌아오지만 ${year(life(total() * days() * 12))} 뒤 배터리가 줄면 겨울에는 어렵습니다.` : ''}${stale()}${tail}${guess.home}${guess.work}</small>`
}
function finish() {
  running = false
  frame(total())
  arrange([...farOrder(js), ...(guest ? [js.length] : [])], true)
  status(verdict())
  if (pickd != null) lanes[pickd].classList.add('pick')
  nextText(); saveText()
  costs()
}
const stale = () => (Date.now() - Date.parse(data.week)) / 864e5 > 9 ? MSG.old(data.week) : ''
let auto = 'off', used = 0, autoAt = 0, autoRaf // 자동 넘김: on 넘기는 중, pause 멈춤, off 끝났거나 켜지 않음. used: 지금 탭을 보여 준 시간(ms)
let pickd = null, running = false // running: 차가 달리는 중
// 다음 할 일: 멈추는 곳, 결론, 비용 차례로 넘어간다
const step = () => (Math.min(2, tabs.findIndex(t => t.getAttribute('aria-selected') === 'true')) + 1) % 3
const SHORT = ['왕복', '유지비', '결론']
const nextText = () => { $('#next').title = `${auto === 'on' ? '건너뛰기' : '다음'}: ${tabs[step()].textContent.trim()}`; $('#next').setAttribute('aria-label', $('#next').title); $('#next').textContent = auto === 'on' ? '건너뛰기' : `다음: ${SHORT[step()]}` }
$('#next').onclick = () => { const t = tabs[step()]; show(t); t.focus({ preventScroll: true }); toPanel() }
$('#lanes').onclick = e => { const b = e.target.closest('.near'); if (b) near(b.closest('.lane').dataset.i) }
async function near(i) {
  const [x, y] = posAt(route, every()[i].at)
  $('#dlg-h').textContent = `${(cars[i] ?? guest.c).name}, 멈춘 곳에서 가까운 충전소`; $('#dlg-b').textContent = '찾고 있습니다.'; $('#dlg').showModal()
  try {
    const { items } = await call('chargers', { x, y })
    $('#dlg-b').innerHTML = items.length ? `<ul>${items.map(c => `<li><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a> ${(c.m / 1000).toFixed(1)}km</li>`).join('')}</ul>` : MSG.noCharger
  } catch (x) { $('#dlg-b').textContent = MSG.charger }
}

// 한 달 유지비
const P = data.price
$('#unit').innerHTML = $('#n-unit').innerHTML = `<option value="${P.slow}">완속 ${P.slow}원</option><option value="${P.fast}">초급속 ${Math.round(P.fast)}원</option>`
const num = (id, d, lo = 0, hi = Infinity) => { const v = $('#' + id).value; return Math.min(hi, Math.max(lo, v === '' || !Number.isFinite(+v) ? d : +v)) }
// 한계를 넘는 값은 칸에도 고쳐 적는다
for (const x of document.querySelectorAll('#mycar input[type=number],#n-etc input[type=number]')) x.addEventListener('change', () => { if (x.value === '') return; const v = Math.min(x.max === '' ? Infinity : +x.max, Math.max(+x.min, +x.value)); if (v !== +x.value) { x.value = v; if (route && !x.id.startsWith('n-')) costs() } })
const days = () => num('days', DAYS, 1, 31)
const link = (n, slug) => `<a href="${G}e/${encodeURIComponent(slug)}">${esc(n)}</a>`
// 내 차에서 이 차로 바꾸면
// 신차비용에서 빼는 보조금: 전기차는 차종별 국비와 전환지원금, 직접 넣은 지방 보조금까지. 국비가 없는 차는 지방 보조금도 없다
const anew = () => $('#buy').value === 'new' // 내 차가 없거나 어차피 새로 사는 사람. 판 값과 전환지원금이 없다
const off = (c, ev) => (ev && c.aid ? c.aid + (!anew() && $('#ice').checked ? c.swap : 0) + num('aid', 0, 0, 2000) : 0) * 1e4, trade = () => anew() ? 0 : num('trade', 0) * 1e4
// 고른 트림의 신차비용, 보조금, 겨울 거리를 붙인 차. 3은 중간 트림에 직접 넣은 옵션값을 더한다
const LEVEL = ['가장 싼 트림', '중간 트림', '가장 비싼 트림', '중간 트림에 옵션값을 더한 값']
const lev = () => num('trim', 1, 0, 3)
const pickLv = c => { if (!c.lv) return c; const x = c.lv[lev() === 3 ? 1 : lev()]; return { ...c, ...x, price: x.price + (lev() === 3 ? num('opt', 0, 0, 9000) : 0) } }
const HEAD0 = ['cost-h', 'end-h'].map(i => [i, $('#' + i).innerHTML])
let board = null // 유지비와 결론 탭에 지금 보이는 순위. 복사할 때 쓴다
function noCost() { board = null; $('#bars').innerHTML = ''; for (const [i, h] of HEAD0) $('#' + i).innerHTML = h; $('#cost-note').textContent = ''; $('#end-b').innerHTML = ''; $('#end-t').innerHTML = '' }
// 내 비용 순위: 추천받은 차와 내 차, 대중교통을 총 예상비용으로 줄 세운다. 총 예상비용은 차 한 대를 30만km나 15년까지 타는 동안의 신차비용과 유지비이고, 안에서는 한 달 값(cost)으로 견준다. 유지비 탭과 결론 탭이 이 계산 하나를 같이 쓴다. 유지비 탭은 신차비용을 뺀 run만, 결론 탭은 신차비용을 더한 cost를 보인다
const KIND = { ev: '전기차', hev: '하이브리드', gas: '휘발유' }
// 고르는 탭은 GenRank 분류(전기차, 승용차, SUV)에 하이브리드를 더했다. GenRank에서 하이브리드는 승용차와 SUV 안에 섞여 있어, 여기서도 두 탭에 함께 나온다
const GROUP = { ev: '전기차', hev: '하이브리드', cars: '승용차', suvs: 'SUV' }, groupOf = (c, k) => k === 'ev' ? 'ev' : c.cat.endsWith('suvs') ? 'suvs' : 'cars'
const inTab = (r, kind) => !!r.c && (kind === 'hev' ? r.k : r.g) === kind
const fuelTag = r => r.k === 'ev' || r.c.name.includes(KIND[r.k]) ? '' : KIND[r.k]
const MOVE = 180 // 하루 왕복 시간(분)이 이보다 길면 이사도 권한다
// 차액은 부호 대신 말로 적는다. 복사하는 표에는 계산할 수 있게 부호를 쓴다
const sign = gap => gap >= 0 ? '-' : '+' // 기준보다 덜 들면 -, 더 들면 +
const won = v => `${(Math.round(Math.abs(v) / 1000) / 10).toLocaleString()}만 원`
// 수명이 다할 때의 겨울 거리. 계절을 상온으로 골라도 매일 다니려면 겨울을 나야 하므로 늘 겨울로 본다
const later = c => fade(c.cold[0], life(total() * days() * 12))
function ranking() {
  const d = days(), toll = route.go.toll + route.back.toll, t2 = rush?.go ? rush : { go: route.go.min, back: route.back.min }, min = Math.round((t2.go + t2.back) / 2), unit = +$('#unit').value
  const years = life(total() * d * 12), run = (eff, u, cc, age) => driveCost({ km: total(), toll, days: d, eff, unit: u }) + num('park', 0) + Math.round(carTax(cc, years, age) / 12)
  const make = (c, k, i, j) => { const ev = k === 'ev', full = run(c.eff, ev ? unit : P.gas, c.cc), cut = ev ? tollCut(toll, d, years, Date.now()) : { month: 0, mean: 0 }, net = Math.max(0, c.price * 1e4 - off(c, ev)) + buyTax(c.price * 1e4, { ev, mini: c.key === 'ray-ev' || c.cc <= 1000, now: Date.now() }); return { c, k, g: groupOf(c, k), i, cost: burden(net, full - cut.mean, years), run: Math.round(full - cut.month), full, net, ...(j && { late: Math.floor(later(c) - need()) }) } }
  const by = a => [...a].sort((x, y) => x.cost - y.cost)
  // 전기차는 고른 트림의 겨울 거리로 다시 보아, 왕복하는 차만 견준다
  // 질문을 자동으로 두면 종합 순위의 차도 함께 견준다. 편도 100km 앞뒤에서 질문이 바뀌어도 결론이 뒤집히지 않는다
  const more = ask.value || !list.slug ? [] : data.cars.filter(c => !cars.some(x => x.key === c.key)).map(c => ({ c, i: -1 }))
  const pool = [...cars.map((c, i) => ({ c, i })), ...more].map(({ c, i }) => { const x = pickLv(c); return { c: x, i, j: judge(x, route.go.km, route.back.km, opt()) } }), can = pool.filter(({ j }) => j.state === 'back'), evs = can.filter(r => r.c.price).map(r => make(r.c, 'ev', r.i, r.j)), ev = by(evs)
  // 휘발유와 하이브리드는 승용차와 SUV마다 GenRank 순위가 앞선 세 대씩만 결론에 견준다. 순위가 낮고 값만 싼 차가 이기지 않게 한다
  const all = Object.fromEntries(['hev', 'gas'].map(k => [k, data.fuel.filter(f => f.kind === k).map(c => make(pickLv(c), k))])), front = a => by(['cars', 'suvs'].flatMap(g => a.filter(r => r.g === g).slice(0, 3))), hev = front(all.hev), gas = front(all.gas)
  const fresh = anew(), next = all.gas.find(r => r.g === 'cars') ?? all.gas[0], old = run(num('now', 10, 3, 40), P.gas, num('cc', 1598), Math.round(num('mile', 10) / AGE))
  const now = { now: 1, run: old, more: Math.round(total() * d * 12 * years / 1e4), cost: burden(trade(), old, years) }
  // 대중교통: 카카오에 요금이 있으면 지하철·버스, 없는 먼 길은 기차
  const { transit: a, train: t } = train && typeof train === 'object' ? train : {}
  const bus = a && { t: 1, name: '대중교통', sub: `${a.via}${a.transfers ? `, 환승 ${a.transfers}번` : ''}`, count: Infinity, min: a.min, cost: 2 * a.fare * d }
  const rail = t && { t: 1, name: '기차', sub: `${t.from}→${t.to}`, count: t.count, min: (t.first?.min ?? 0) + waiting(t.count) + t.min + (t.last?.min ?? Math.round((t.lastKm ?? 0) * 2)), cost: trainCost(t, d) }, all1 = pickRide(bus, rail, min)
  // 대중교통으로 다녀도 내 차는 보통 팔지 않는다. 그대로 두면 자동차세와 시세(없어지는 값)가 남는다. 보험은 다른 차처럼 뺀다
  const keep = !fresh && num('stay', 1) === 1
  if (all1 && keep) { all1.run = all1.cost + Math.round(carTax(num('cc', 1598), years, Math.round(num('mile', 10) / AGE)) / 12); all1.cost = burden(trade(), all1.run, years) }
  // 차보다 두 배 넘게, 30분 넘게 더 걸리는 대중교통은 견주지 않는다
  const slow = all1 && all1.min >= 2 * min && all1.min > min + 30 ? all1 : null, ride = slow ? null : all1
  // 차가 없는 사람은 지금 대중교통으로 다닌다고 보고 그것을 기준으로 견준다. 다닐 만한 대중교통이 없으면 GenRank 순위가 가장 앞선 휘발유 승용차가 기준이다
  const ref = !fresh ? now : handy(ride, min) ? ride : next
  for (const r of [...evs, ...all.hev, ...all.gas]) r.years = extra({ net: r.net, run: r.full }, !fresh ? { net: trade(), run: old } : ref.t ? { net: 0, run: ref.cost } : { net: ref.net, run: ref.full }) // 곧 끝나는 통행료 할인은 본전 계산에 넣지 않는다
  const top = evs.find(r => r.i === pickd), kind = document.querySelector('[name=kind]:checked').value, each = ['cars', 'suvs'].flatMap(g => [all.hev, all.gas].map(a => by(a).find(r => r.g === g))) // 전체에는 승용차와 SUV의 하이브리드와 휘발유차를 총 예상비용이 가장 적은 것으로 하나씩. 탭을 바꿔도 그 탭의 가장 싼 차가 전체에 있다
  const rows = by([...new Set([...(kind === 'all' ? [...evs.slice(0, 5), ev[0], ev.find(r => r.late >= 0), ...each] : kind === 'ev' ? ev : [...all.hev, ...all.gas].filter(r => inTab(r, kind))), ride, ref])].filter(Boolean))
  const end = decide({ now: fresh ? Infinity : now.cost, train: ride, cars: [...ev.filter(r => r.late >= 0), ...hev, ...gas], min })
  if (ref.t && end.pick === 'both' && ref.cost < end.best.cost) end.pick = 'train' // 이미 대중교통으로 다니는 사람에게 돈이 더 드는 차를 함께 권하지 않는다
  return { slow, ...end, ...((train === undefined || rush === undefined) && { pick: 'wait' }), ref, fresh, low: by([...ev, ...all.hev, ...all.gas])[0], ride, keep, pool, can, ev, top, rows, kind, min, years }
}
// GenRank 종합 순위: 전기차, 승용차, SUV 목록에서 몇 위인가. 고른 질문의 순위는 쓰지 않는다
const rankUrl = r => `${G}c/products-vehicles-${r.k === 'ev' ? 'ev' : r.g}`
const ranked = r => r.k === 'ev' ? ['전기차', r.c.all ? `${r.c.all}위` : '100위 밖'] : [GROUP[r.g], `${r.c.rank}위`]
// 이름 뒤에 붙는 말: 기차와/대중교통과, 기차가/대중교통이, 기차나/대중교통이나
const wa = s => s + (eun(s) === '은' ? '과' : '와'), ga = s => s + (eun(s) === '은' ? '이' : '가'), na = s => eun(s) === '은' ? '이나' : '나', nun = s => s + eun(s)
const year = y => y < 1 ? `${Math.max(1, Math.round(y * 12))}개월` : `${Math.round(y * 10) / 10}년`
// 시간을 누르면 어떻게 나온 값인지 보인다. 비용을 누를 때와 같은 창을 쓴다
const mins = m => `<button type="button" class="why" data-time aria-haspopup="dialog" title="시간 계산 보기">${m}분</button>`
const label = (r, R) => r.now ? ['내 차', `${num('now', 10, 3, 40)}km/L`, `지금 ${num('mile', 10)}만km, 앞으로 ${r.more}만km 더`] : r.t ? [r.name, `${esc(r.sub)}, 편도 ${mins(r.min)}${R.keep ? ', 내 차 유지' : ''}${r === R.ref ? ', 비교 기준' : ''}`] : [link(r.c.name, r.c.slug), `${fuelTag(r) && `${fuelTag(r)}, `}${ranked(r).join(' ')}${r === R.top ? ', 추천 차' : ''}${r === R.ref ? ', 비교 기준' : ''}`]
// 대중교통 요금과 출퇴근 시간을 다 읽기 전(wait)에는 고른 것이 없다
const chosen = (r, { pick, best }) => pick === 'wait' ? false : pick === 'both' ? r.t || r.c && r.c === best.c : pick === 'train' ? r.t : pick === 'car' ? r.c && r.c === best.c : r.now
function ending(R) {
  const { pick, best, ref, fresh, low, ride, can, top, rows, min, years } = R, km = Math.round(total()), n = r => r.t ? r.name : esc(r.c.name), who = fresh ? `${n(ref)}보다` : '내 차보다'
  // 총 예상비용: 한 달 값에 그 기간의 달수를 곱한다
  const all = v => `${Math.round(Math.abs(v) * years * 12 / 1e4).toLocaleString()}만 원`, gap = r => ref.cost - r.cost, less = r => `<span class="num">${who} <b>${all(gap(r))}</b> ${gap(r) >= 0 ? '덜' : '더'} 듭니다.</span>`
  const N = ride?.name, term = `${year(years)} 총 예상비용`, trip = ride && `편도는 ${N} ${mins(ride.min)}쯤${N === '기차' ? '(기다리는 시간 포함)' : ''}, 차 ${mins(min)}(${rush?.go ? '출퇴근 평균' : '지금 교통 기준'})입니다.${fresh ? '' : R.keep ? ' 내 차는 팔지 않고 두어 자동차세를 더했습니다.' : ' 내 차는 처분한다고 보았습니다.'}`
  const back = r => r.years > 0 && r.years <= years ? ` 신차비용은 ${span(r.years)}이면 아낀 유지비로 돌아옵니다.` : ''
  const but = ride && best && ride.cost < best.cost ? ` ${ga(N)} 더 싸지만 ${ride.count < 6 ? `하루 ${ride.count}번뿐입니다` : `편도 ${mins(ride.min)}으로 차(${mins(min)})보다 오래 걸립니다`}.` : '', far = min > FARMIN ? ` 다만 편도 ${min}분을 매일 운전해야 합니다.` : ''
  const em = t => `<em${t === N ? ' class="rail"' : ''}>${t}</em>` // 결론에서 권하는 것은 표와 같은 초록, 대중교통은 어디서나 파랑
  // 대중교통을 권할 때도, 차로 다닌다면 어느 차인지 함께 답한다
  const byCar = !best ? '' : fresh ? ` 차를 산다면 ${n(best)}부터 보세요. ${year(years)}에 ${all(best.cost)}입니다.` : best.cost < ref.cost * (2 - CLOSE) ? ` 차로 다닌다면 ${n(best)}${ro(best.c.name)} 바꾸는 편이 덜 듭니다.` : ' 차로 다닌다면 내 차를 계속 타도 됩니다.'
  // 권하는 것으로 다녀도 하루 왕복 3시간이 넘으면 이사도 권한다. 둘 다 괜찮을 때는 빠른 쪽으로 본다
  const daily = 2 * (pick === 'train' ? ride.min : pick === 'both' ? Math.min(ride.min, min) : min), move = pick !== 'wait' && daily > MOVE, hours = `${Math.floor(daily / 60)}시간${daily % 60 ? ` ${daily % 60}분` : ''}`
  let h, p
  if (pick === 'wait') { h = '대중교통과 비교하고 있습니다'; p = '대중교통 요금과 출퇴근 시간을 읽는 중입니다. 아래 순위는 차끼리 먼저 비교한 것입니다.' }
  else if (pick === 'both') { h = fresh ? `${em(N)}${ro(N)} 다니거나 ${em(n(best))}, 둘 다 괜찮습니다` : `${em(N)}${wa(N).at(-1)} ${em(best.k === 'gas' ? '휘발유차' : KIND[best.k])}, 둘 다 괜찮습니다`; p = `${term}은 ${N} ${all(ride.cost)}, ${n(best)} ${all(best.cost)}${fresh ? '' : `, 내 차 ${all(ref.cost)}`}입니다. ${trip}` }
  else if (pick === 'train') { h = fresh ? `차를 새로 사기보다 ${em(N)}${ro(N)} 다니는 편이 낫습니다` : `${em(N)}${ro(N)} 다니는 편이 낫습니다`; p = `${N}의 ${term}은 ${all(ride.cost)}${ride === ref ? '입니다.' : `으로 ${less(ride)}`} ${trip}${min > FARMIN ? ' 매일 운전하기에는 먼 길입니다.' : ''}${byCar}` }
  else if (fresh) {
    h = `새로 산다면 ${em(n(best))}부터 보세요`
    p = `${term}이 ${all(best.cost)}으로 순위가 높은 차 가운데 가장 적습니다.${best === ref ? '' : ` ${less(best)}`}${low !== best && low.cost < best.cost ? ` 순위가 낮은 차 중에는 ${n(low)}, ${all(low.cost)}으로 더 적습니다.` : ''}${far}${but}`
  } else if (pick === 'car') { h = `${em(n(best))}${ro(best.c.name)} 바꾸는 ${move ? '것, 혹은 이사를' : '것을'} 고려해 보세요`; p = `${term}이 ${all(best.cost)}으로 ${less(best)}${back(best)}${far}${but}` }
  else { h = pick === 'near' ? '바꿀지 말지 경계입니다. 서두르지 않아도 됩니다' : `${em('내 차')}를 계속 타는 편이 낫습니다`; p = best ? `내 차의 ${term}은 ${all(ref.cost)}입니다. 순위가 높은 차 가운데 가장 싼 ${n(best)}${gap(best) > 0 ? `도 ${all(best.cost)}으로 ${all(gap(best))} 덜 드는 데 그칩니다` : `도 ${all(best.cost)}으로 ${all(gap(best))} 더 듭니다`}.${ride && ride.cost < ref.cost ? but : ''}` : '' }
  const never = min > 240 && !['wait', 'train', 'both'].includes(pick)
  if (never) h = '날마다 차로 다니기는 어려운 거리입니다'
  if (move) { if (never || pick !== 'car' || fresh) h += '. 혹은 이사를 고려해 보세요'; p += ` 하루 왕복에 ${hours}이 걸립니다.` }
  // AI 추천 순위와 총 예상비용 순위의 차이
  const cheap = R.ev.find(r => r.late >= 0) ?? R.ev[0], more = cheap && top && top !== cheap ? top.cost - cheap.cost : 0
  const felt = !can.length ? `왕복 ${km}km를 충전 없이 돌아오는 전기차가 이 목록에 없습니다.${opt().workCharge ? '' : ' 직장에서 충전할 수 있으면 기타 정보의 “직장에서도 충전”을 켜 보세요.'}`
    : top?.late < 0 && cheap?.late >= 0 ? `추천 차 ${n(top)}${eun(top.c.name)} ${year(years)} 뒤 배터리가 줄면 왕복하지 못할 수 있어, 전기차 가운데 ${n(cheap)}${ro(cheap.c.name)} 비교했습니다.`
    : more > 0 ? `추천 차는 ${n(top)}, 전기차 가운데 총 예상비용이 가장 적은 것은 ${n(cheap)}. ${all(more)} 차이입니다.`
    : top ? `추천 차 ${n(top)}, 전기차 가운데 총 예상비용도 가장 적습니다.` : `추천 차 ${esc(pickd != null ? cars[pickd].name : can[0].c.name)}, 신차비용을 확인하지 못해 총 예상비용 순위에서 뺐습니다.`
  const felts = r => { if (r === ref) return '<span>기준</span>'; const g = gap(r); if (Math.abs(g) < 1000) return '<span>거의 같음</span>'; return `<span class="${g >= 0 ? 'less' : 'more'}">${sign(g)}${all(g)}</span><small>한 달 ${sign(g)}${won(g)}</small>` }
  const time = rush?.go ? `차로 출근 ${mins(rush.go)}(8시 출발), 퇴근 ${mins(rush.back)}(18시 출발). 월~금 예상 평균입니다.` : `차로 출근 ${mins(route.go.min)}, 퇴근 ${mins(route.back.min)}. ${rush ? MSG.rush : '지금 교통 기준, 월~금 평균을 읽는 중입니다.'}`
  // 비교 기간이 어디서 나왔는지 첫 줄에 적는다
  const run = km * days() * 12, full = run * LIFE.years >= LIFE.km, why = full ? `수명을 ${LIFE.km / 1e4}만km로 가정하면 ${year(years)}을 타게 됩니다.` : `수명을 ${LIFE.years}년으로 가정하면 ${Math.round(run * LIFE.years / 1e4)}만km를 타게 됩니다.`
  const row = (r, i) => {
    const [a, b, c] = label(r, R), sub = r.c ? [fuelTag(r), r.c.trim, r.late < 0 && `${year(years)} 뒤 배터리가 줄면 왕복 못 함`, r === top && '추천 차', r === ref && '비교 기준'].filter(Boolean).join(', ') : r.t ? `${esc(r.sub)}${R.keep ? ', 내 차 유지' : ''}${r === ref ? ', 비교 기준' : ''}` : c, slow = r.t ? r.min - min : 0
    return `<tr class="${chosen(r, R) ? 'yes' : ''}${r.t ? ' rail' : ''}${r.late < 0 ? ' later' : ''}"${r === ref ? ' data-ref' : ''}><td><i>${i + 1}</i><b>${a}</b><small>${sub}</small></td><td class="rank${r.c ? '' : ' none'}">${r.c ? `<a href="${rankUrl(r)}" title="GenRank.com ${ranked(r)[0]} 순위 보기">${ranked(r)[1]}<small>${ranked(r)[0]}</small></a>` : '-'}</td><td class="took">${mins(r.t ? r.min : min)}${slow ? `<small>차보다 ${Math.abs(slow)}분 ${slow > 0 ? '느림' : '빠름'}</small>` : ''}</td>`
      + `<td><button type="button" class="why" data-r="${i}" aria-haspopup="dialog" title="계산 보기">${all(r.cost)}</button>${r.c ? `<small>신차비용·취득세 ${Math.round(r.net / 1e4).toLocaleString()}만 원</small>` : ''}</td><td data-who="${fresh ? n(ref) : '내 차'} 대비">${felts(r)}</td></tr>`
  }
  $('#end-h').innerHTML = `<span>${h}</span><small>${p}</small>`; $('#end-b').innerHTML = `<p>${time} ${why}</p><p>${felt}</p>`
  // 순위 링크는 고른 차 종류의 GenRank 목록으로. 하이브리드는 순위가 가장 앞선 차가 있는 목록(같으면 총 예상비용이 적은 쪽), 전체는 전기차
  const lead = R.kind === 'hev' ? rows.filter(r => r.c && r.k === 'hev').sort((a, b) => a.c.rank - b.c.rank || a.cost - b.cost)[0]?.g ?? 'cars' : R.kind === 'all' ? 'ev' : R.kind
  $('#end-t').innerHTML = `<div class="scroll"><table><thead><tr><th>총 예상비용 순위<small> (수명 ${year(years)} 가정)</small></th><th><a href="${G}c/products-vehicles-${lead}" title="GenRank.com ${GROUP[lead]} 순위">GenRank</a> 순위</th><th>예상 편도 시간</th><th>${term}<small> (${full ? LIFE.km / 1e4 : Math.round(run * LIFE.years / 1e4)}만km, 누르면 계산)</small></th><th>${fresh ? n(ref) : '내 차'} 대비 ${year(years)} 차액 (예상)</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>${train === undefined ? '<p class="src">대중교통 요금을 읽는 중입니다. 읽으면 순위가 바뀔 수 있습니다.</p>' : train === 'error' ? `<p class="src">${MSG.skip}</p>` : train.lost ? `<p class="src">${MSG.skipFare(train.lost)}</p>` : ''}`
  $('#end-trim').textContent = lev() === 3 ? `중간 트림에 옵션값 ${num('opt', 0, 0, 9000).toLocaleString()}만 원을 더한 값` : `${LEVEL[lev()]} 출고가, 옵션 뺌`
  $('#end-term').textContent = `총 예상비용은 차 한 대를 ${LIFE.km / 1e4}만km 또는 ${LIFE.years}년까지 탈 때의 신차비용, 취득세, 연료비, 통행료, 자동차세, 부대비용입니다. 이 길은 1년에 ${(Math.round(km * days() * 12 / 1000) / 10).toLocaleString()}만km라 ${year(years)}입니다. ${fresh ? '' : '내 차는 바꾸지 않고 끝까지 탄다고 보았고, 수리비는 뺐습니다. '}`
}
// 총 예상비용 하나를 항목으로 풀어 보인다. 값은 모두 ranking()과 같은 식이고, m은 한 달 값, w는 한 번 내는 값(원)이다
function bill(r, { years, keep }) {
  const d = days(), km = Math.round(total() * 10) / 10, n = v => Math.round(v).toLocaleString(), own = num('cc', 1598), age = Math.round(num('mile', 10) / AGE), toll = route.go.toll + route.back.toll, park = num('park', 0)
  const buy = [], run = [], add = (l, name, how, v) => { if (v) l.push({ name, how, v }) }, mon = (name, how, v) => add(run, name, how, v * years * 12)
  const sale = () => add(buy, '내 차 시세', '계속 가지고 있으면 없어지는 값', trade()), tax = (cc, a, who = '') => mon(`${who}자동차세`, cc ? `${n(cc)}cc, 지방교육세 포함, ${year(years)} 평균` : '전기차는 1년에 13만 원', Math.round(carTax(cc, years, a) / 12))
  if (r.t) {
    const { train: t, transit: a } = train
    const fare = (name, f) => f && mon(name, `편도 ${n(f)}원 × 2 × ${d}일`, f * 2 * d)
    if (r.name === '기차') { fare('집에서 역까지 버스·지하철', t.first?.fare); fare(`기차표 ${esc(t.from)}→${esc(t.to)}`, t.fare); fare('역에서 직장까지 버스·지하철', t.last?.fare) } else fare('버스·지하철 요금', a.fare)
    if (keep) { sale(); tax(own, age, '세워 두는 내 차 ') }
    const lastMin = r.name === '기차' && (t.last?.min ?? Math.round((t.lastKm ?? 0) * 2))
    return { buy, run, time: r.name === '기차' ? [t.first && ['집에서 역까지', t.first.min], ['역에서 기다림', waiting(t.count)], ['기차', t.min], lastMin && ['역에서 직장까지', lastMin]].filter(Boolean) : null }
  }
  const ev = r.k === 'ev', c = r.c, eff = r.now ? num('now', 10, 3, 40) : c.eff, unit = ev ? +$('#unit').value : P.gas
  if (r.now) sale()
  else {
    const mini = c.key === 'ray-ev' || c.cc <= 1000, w = c.price * 1e4, cut = Math.max(ev ? evCut(Date.now()) : 0, mini ? 75e4 : 0)
    add(buy, '차값', lev() === 3 ? '중간 트림에 옵션값을 더함' : `${esc(c.trim ?? '')} 출고가`, w)
    if (ev && c.aid) { add(buy, '국비 보조금', '2026년 차종별 금액', -c.aid * 1e4); add(buy, '전환지원금', '타던 내연기관차를 처분할 때', !anew() && $('#ice').checked ? -c.swap * 1e4 : 0); add(buy, '지방 보조금', '직접 넣은 값', -num('aid', 0, 0, 2000) * 1e4) }
    buy.push({ name: '취득세', how: `부가세 뺀 차값의 ${mini ? 4 : 7}%${cut ? `에서 최대 ${n(cut / 1e4)}만 원 감면` : ''}`, v: buyTax(w, { ev, mini, now: Date.now() }) })
  }
  mon(ev ? '충전비' : '기름값', `왕복 ${n(km)}km × ${d}일 ÷ ${ev ? '전비' : '연비'} ${Math.round(eff * 10) / 10}km/${ev ? 'kWh' : 'L'} × ${n(unit)}원`, total() / eff * unit * d)
  mon('통행료', `왕복 ${n(toll)}원 × ${d}일`, toll * d)
  if (ev) mon('통행료 할인', '전기차 20%, 2027년 말까지', -tollCut(toll, d, years, Date.now()).mean)
  tax(r.now ? own : c.cc, r.now ? age : 0)
  mon('부대비용', '기타 정보에 넣은 값(주차 등)', park)
  return { buy, run }
}
let shown = 0 // 총 예상비용 창에 보이는 줄
// 제목의 차 이름은 고르는 칸이다. 결론 표에 있는 차, 대중교통, 내 차를 창을 닫지 않고 바꿔 본다
function why(i, R) {
  const r = R.rows[i], { years, ref, fresh } = R, name = r.now ? '내 차' : r.t ? r.name : esc(r.c.name), b = bill(r, R), months = years * 12
  const man1 = v => `${v < 0 ? '-' : ''}${Math.round(Math.abs(v) / 1e4).toLocaleString()}만 원`, sum = l => l.reduce((a, x) => a + x.v, 0), gap = r.cost - ref.cost
  const box = (h, l, each) => l.length ? `<h3>${h}<b>${man1(sum(l))}</b></h3><ul>${l.map(x => `<li><span>${x.name}<small>${x.how}</small></span><span>${man1(x.v)}${each ? `<small>한 달 ${x.v < 0 ? '-' : ''}${won(x.v / months)}</small>` : ''}</span></li>`).join('')}</ul>` : ''
  const yr = total() * days() * 12, full = yr * LIFE.years >= LIFE.km
  $('#kinds3').hidden = false
  $('#calc-h').innerHTML = `<select id="calc-s" aria-label="총 예상비용을 볼 차">${R.rows.map((x, k) => `<option value="${k}">${x.now ? '내 차' : x.t ? x.name : esc(x.c.name)}</option>`).join('')}</select><span>${year(years)} 총 예상비용</span>`
  $('#calc-s').value = shown = i; $('#calc-s').onchange = e => { why(+e.target.value, R); $('#calc-s').focus() }
  $('#calc-b').innerHTML = `<p class="yr3"><b>${year(years)} 총 예상비용</b><span>수명 ${full ? `${LIFE.km / 1e4}만km` : `${LIFE.years}년`} 가정</span></p><p class="life3">${full ? `1년에 ${(Math.round(yr / 1000) / 10).toLocaleString()}만km를 달려, 수명 ${LIFE.km / 1e4}만km까지 ${year(years)}입니다.` : `수명을 ${LIFE.years}년으로 가정했습니다.`}</p>`
    + box(r.c ? '구매비용' : '내 차 시세', b.buy) + box(`유지비용 (${year(years)})`, b.run, 1)
    + `<p class="sum3"><span>총 예상비용</span><b>${man1(r.cost * months)}</b></p>${r === ref ? '' : `<p class="gap3">${fresh ? (ref.t ? ref.name : esc(ref.c.name)) : '내 차'} 대비 <b class="${Math.abs(gap) < 1000 ? '' : gap > 0 ? 'more' : r.t ? 'less rail' : 'less'}">${gap < 0 ? '-' : '+'}${man1(Math.abs(gap) * months)}</b></p>`}`
    + (b.time ? `<h3>편도 시간<b>${r.min}분</b></h3><ul>${b.time.map(([k, v]) => `<li><span>${k}</span><span>${v}분</span></li>`).join('')}</ul>` : '')
    + '<p class="src end3">정확한 수치는 상황에 따라 다소 변동될 수 있습니다.<br>보험·정비·수리비는 제외하였습니다.</p>'
  if (!$('#calc').open) { $('#calc').showModal(); $('#calc-s').focus() } $('#calc').scrollTop = 0
}
// 시간 하나를 항목으로 풀어 보인다: 차는 요일마다의 예상 시간, 대중교통은 타는 구간과 걷고 기다리는 시간
const hm = m => m < 60 ? `${Math.round(m)}분` : `${Math.floor(Math.round(m) / 60)}시간${Math.round(m) % 60 ? ` ${Math.round(m) % 60}분` : ''}`
function clock() {
  const { R } = board, r = R.ride ?? R.slow, d = days(), li = l => `<ul>${l.map(([k, how, v]) => `<li><span>${k}${how ? `<small>${how}</small>` : ''}</span><span>${v}분</span></li>`).join('')}</ul>`
  const each = k => rush?.days?.map(x => `${'일월화수목금토'[new Date(`${x.d.slice(0, 4)}-${x.d.slice(4, 6)}-${x.d.slice(6)}T00:00Z`).getUTCDay()]} ${x[k]}`).join(', ') ?? ''
  const car = rush?.go ? [['출근', `8시 출발${rush.days ? `: ${each('go')}` : ''}`, rush.go], ['퇴근', `18시 출발${rush.days ? `: ${each('back')}` : ''}`, rush.back]] : [['출근', '지금 교통 기준', route.go.min], ['퇴근', '지금 교통 기준', route.back.min]]
  let way = ''
  if (r) {
    const t = r.name === '기차' ? bill(r, R).time.map(([k, v]) => [k, k === '역에서 기다림' ? `하루 ${train.train.count}번, 배차 간격의 절반(많아야 20분)` : k === '기차' ? `${esc(train.train.from)} → ${esc(train.train.to)}, ${esc(train.train.grade)}` : '', v]) : (train.transit.rides ?? []).map(x => [`${x.by}${x.name ? ` ${esc(x.name)}` : ''}`, x.from && x.to ? `${esc(x.from)} → ${esc(x.to)}` : '', x.min])
    const rest = r.min - t.reduce((a, x) => a + x[2], 0); if (r.name !== '기차' && rest > 0) t.push([t.length ? '걷기, 기다리기' : '타고, 걷고, 기다리는 시간', '', rest])
    way = `<h3>${r.name}, 편도<b>${r.min}분</b></h3>${li(t)}`
  }
  const gap = r ? r.min - R.min : 0, month = m => hm(m * 2 * d)
  $('#kinds3').hidden = true; $('#calc-h').textContent = '편도 출퇴근 시간'
  $('#calc-b').innerHTML = `<h3>차, 출퇴근 평균<b>${R.min}분</b></h3>${li(car)}${way}`
    + (r ? `<p class="sum3"><span>편도 차이</span><b>${gap ? `${r.name}${ga(r.name).slice(r.name.length)} ${Math.abs(gap)}분 ${gap < 0 ? '빠름' : '느림'}` : '같음'}</b></p>` : '')
    + `<h3>한 달 출퇴근 시간<b>${d}일 왕복</b></h3><ul><li><span>차</span><span>${month(R.min)}</span></li>${r ? `<li><span>${r.name}</span><span>${month(r.min)}</span></li>` : ''}</ul>`
    + `<p class="src">${rush?.go ? '차는 다가오는 월~금 예상 시간의 평균이고, 공휴일은 다음 주 같은 요일로 봅니다. ' : ''}시간은 카카오 길찾기${r?.name === '기차' ? '와 국토교통부 열차 시간표' : ''} 기준입니다.</p>`
  $('#calc').showModal(); $('#calc').scrollTop = 0
}
document.addEventListener('click', e => { if (board && e.target.closest('[data-time]')) clock() })
$('#end-t').addEventListener('click', e => { const b = e.target.closest('.why[data-r]'); if (b && board) why(+b.dataset.r, board.R) })
$('#calc').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close() }
// 접어 둔 기타 정보에 지금 쓰는 값을 한 줄로 보인다
const etc = () => { const fresh = anew(); deep(''); $('#etc-b').textContent = [fresh ? '차 없음' : `${num('now', 10, 3, 40)}km/L`, `월 ${days()}일`, $('#workCharge').checked && '직장에서도 충전', !fresh && num('trade', 0) && `시세 ${num('trade', 0).toLocaleString()}만원`, num('park', 0) && `부대비용 ${num('park', 0).toLocaleString()}원`, lev() !== 1 && (lev() === 3 ? `옵션 ${num('opt', 0, 0, 9000).toLocaleString()}만원` : LEVEL[lev()]), changed('')].filter(Boolean).join(', ') }
// 결론을 자주 바꾸는 칸만 늘 보이고, 영향이 작은 칸은 '더 자세히'에 접어 둔다. 접혀 있어도 기본값에서 바꾼 값은 보인다. p는 첫 화면 칸이면 'n-'
const changed = p => {
  const e = k => $('#' + p + k), own = e('buy').value !== 'new', diff = (k, d) => e(k).value !== '' && +e(k).value !== d
  return [own && diff('cc', VALS.cc) && e('cc').selectedOptions[0]?.text, own && diff('mile', VALS.mile) && `${+e('mile').value}만km`, own && diff('stay', VALS.stay) && '대중교통이면 차 처분', diff('aid', VALS.aid) && `지방 보조금 ${(+e('aid').value).toLocaleString()}만원`, e('unit').selectedIndex > 0 && '초급속 충전', own && !e('ice').checked && '내연기관차 유지'].filter(Boolean).join(', ')
}
const deep = p => {
  const b = $('#' + p + 'deep'), box = $(p ? '#n-etc .fields' : '#mycar'), on = box.classList.contains('all'), own = $('#' + p + 'buy').value !== 'new', t = on ? '' : changed(p)
  for (const k of ['now', 'trade', 'cc', 'mile', 'stay', 'ice']) $('#' + p + k).closest('label').hidden = !own
  $('#' + p + 'opt').closest('label').hidden = $('#' + p + 'trim').value !== '3'
  b.setAttribute('aria-expanded', on); b.textContent = on ? '간단히' : '더 자세히'
  $('#' + p + 'chg').hidden = !t; $('#' + p + 'chg').textContent = t && `접어 둔 값: ${t}`
}
for (const p of ['', 'n-']) $('#' + p + 'deep').onclick = () => { $(p ? '#n-etc .fields' : '#mycar').classList.toggle('all'); deep(p) }
function costs() {
  etc()
  if (!route) return
  const R = ranking(), { rows, kind, pool, can, ev } = R, ok = !!R.ride
  ending(R)
  let note = ''
  if (R.ride?.name === '대중교통') note = '요금은 카카오맵 기준이고 정기권과 K-패스 할인은 뺀 값입니다. '
  else if (ok) {
    const { train: t } = train, add = [t.first && '역까지', t.last && '역에서 직장까지'].filter(Boolean).join(', ')
    note = `기차는 ${add ? `${add} 버스·지하철 요금을 더하고 정기권 할인은` : '정기권 할인을'} 뺀 값입니다. ${!t.last && t.lastKm > 1.5 ? '역에서 직장까지 요금은 찾지 못해 뺐습니다. ' : ''}`
  } else note = R.slow ? `${nun(R.slow.name)} 편도 ${R.slow.min}분으로 차(${R.min}분)의 두 배가 넘어 뺐습니다. ` : train === undefined ? MSG.reading : train === 'error' ? MSG.transit : train.lost ? MSG.fare(train.lost) : MSG.noTransit
  const run = r => r.run ?? r.cost, bars = [...rows].sort((a, b) => run(a) - run(b)), max = run(bars.at(-1)), one = kind === 'all' ? bars[0] : bars.find(r => inTab(r, kind)) // 내 차와 기차는 신차비용이 없어 cost가 곧 유지비
  $('#cost-h').innerHTML = one ? `${one.c ? `GenRank.com ${kind === 'all' ? '전체' : GROUP[kind]} 추천 중에` : '이 가운데'} 유지비가 가장 적은 것은 <em${one.t ? ' class="rail"' : ''}>${one.now ? '내 차' : one.t ? one.name : esc(one.c.name)}</em><span class="sep">, </span><span class="num"><b>${won(run(one))}</b></span><small>한 달 연료비, 통행료, 자동차세, 부대비용을 합한 예상치입니다. 결론에서는 이를 포함하여 신차비용, 수명 등을 고려합니다.</small>` : '한 달 유지비'
  board = { R, bars, one, max, run }
  // 유지비 탭의 답과 결론이 다르면 이어 읽히게 잇는다. 저장한 목록과 복사한 그림에는 넣지 않는다
  if (one && R.pick !== 'wait' && !chosen(one, R)) $('#end-h').prepend('그러나, ')
  $('#bars').innerHTML = bars.map(r => { const [a, b] = label(r, R); return `<li class="${r.t ? 't' : r.now ? 'now' : r.k}${r === one ? ' best' : ''}"${r === R.ref ? ' data-ref' : ''}><div><b>${a}</b><small>${r.c ? b.replace(ranked(r).join(' '), t => `<a href="${rankUrl(r)}" title="GenRank.com ${ranked(r)[0]} 순위 보기">GenRank ${t}</a>`) : b}</small></div><div class="v"><i style="--w:${(run(r) / max).toFixed(3)}"></i><span>${won(run(r))}</span></div></li>` }).join('')
  const out = pool.length - can.length, blank = can.length - ev.length
  $('#cost-note').textContent = `보험, 정비·수리비는 뺐습니다. ${bars.some(r => r.k === 'ev' && r.run < r.full) ? '전기차는 통행료 20% 할인(2027년 말까지)을 받은 값입니다. ' : ''}${one?.t ? '' : '초록은 유지비가 가장 적은 것입니다. '}${ok ? `파랑은 ${R.ride.name}입니다. ` : ''}${kind === 'all' ? '승용차와 SUV는 휘발유와 하이브리드에서 총 예상비용이 가장 적은 차를 하나씩 놓았습니다. ' : ''}${kind === 'all' || kind === 'ev' ? `${out ? `왕복하지 못하는 전기차 ${out}대는 뺐습니다. ` : ''}${blank ? `신차비용을 확인하지 못한 전기차 ${blank}대도 뺐습니다. ` : ''}` : ''}${note}`.trim()
}
// 차 종류 고르기는 두 탭이 함께 움직인다
for (const x of document.querySelectorAll('[name=kind],[name=kind2],[name=kind3]')) x.onchange = () => {
  const was = board?.R.rows[shown], id = r => r?.c?.key ?? (r?.now ? 'now' : r?.name)
  document.querySelectorAll(`[value=${x.value}]:is([name=kind],[name=kind2],[name=kind3])`).forEach(y => { y.checked = true }); costs()
  if (x.name !== 'kind3' || !board) return
  // 총 예상비용 창: 보던 것(차, 내 차, 대중교통)이 새 목록에도 있으면 그대로, 없으면 그 종류에서 총 예상비용이 가장 적은 차를 보인다
  const { rows } = board.R, same = rows.findIndex(r => id(r) === id(was)), i = same < 0 ? rows.findIndex(r => r.c) : same
  why(Math.max(0, i), board.R)
}
for (const x of document.querySelectorAll('#mycar input,#mycar select')) x.oninput = costs
document.querySelectorAll('[name=season],#workCharge').forEach(x => { x.onchange = again })

// 지도: OpenStreetMap 배경 위에 카카오 길 좌표를 그린다. 배경을 못 받으면 길만 보인다
const merc = ([x, y]) => [(x + 180) / 360, (1 - Math.asinh(Math.tan(y * Math.PI / 180)) / Math.PI) / 2]
let tiled = ''
// 화면의 왼쪽 위가 (x, y), 지구 한 바퀴가 s픽셀일 때의 타일. 달리는 동안 다시 받지 않게, 자리가 바뀔 때만 새로 놓는다
function tiles(x, y, s, W, H) {
  const key = [x, y, s, W, H].join(); if (key === tiled) return; tiled = key
  const z = Math.min(16, Math.max(5, Math.round(Math.log2(s / 256)))), n = 2 ** z, size = s / n, out = []
  for (let j = Math.floor(y * n); j <= (y + H / s) * n; j++) for (let i = Math.floor(x * n); i <= (x + W / s) * n; i++)
    out.push(`<image href="https://tile.openstreetmap.org/${z}/${i}/${j}.png" x="${(i / n - x) * s}" y="${(j / n - y) * s}" width="${size + .5}" height="${size + .5}"/>`)
  $('#tiles').innerHTML = out.join(''); $('#osm').textContent = '© OpenStreetMap'; $('#osm').setAttribute('x', W - 10); $('#osm').setAttribute('y', H - 10)
}
const pen = document.createElement('canvas').getContext('2d')
function drawMap() {
  const W = svg.clientWidth, H = svg.clientHeight
  if (!W || $('#map').className) return // 다른 탭을 보는 중. 돌아오면 ResizeObserver가 다시 그린다
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  if (!route) { $('#tiles').innerHTML = $('#osm').textContent = tiled = ''; ink.innerHTML = `<text class="none" x="${W / 2}" y="${H / 2}" text-anchor="middle">출발하면 길이 그려집니다</text>`; return }
  const all = [...route.go.path, ...route.back.path].map(merc)
  const X = all.map(p => p[0]), Y = all.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y)
  // 칸이 좁으면 차 이름을 빼고 길을 크게 그린다. 이름은 바로 옆 목록에 있다
  const slim = W < 260, side = slim ? 80 : 165
  const s = Math.min((W - side) / (x1 - x0 || 1e-8), (H - 90) / (y1 - y0 || 1e-8)), rw = (x1 - x0) * s, ox = 40 + (W - side - rw) / 2, oy = (H - (y1 - y0) * s) / 2
  const xy = p => { const [a, b] = merc(p); return [ox + (a - x0) * s, oy + (b - y0) * s] }, line = l => 'M' + l.path.map(p => xy(p).map(v => v.toFixed(1)).join()).join('L')
  tiles(x0 - ox / s, y0 - oy / s, s, W, H)
  const [A, B] = [xy(route.go.path[0]), xy(route.go.path.at(-1))]
  const pins = js.flatMap((j, i) => j.at != null && dist >= j.at ? [{ p: xy(posAt(route, j.at)), n: cars[i].name, s: j.state, out: j.at <= route.go.km }] : []).sort((a, b) => a.p[1] - b.p[1])
  // 차 이름은 길 오른쪽에 한 줄로 세운다. 아래쪽 끝 이름과 겹치지 않게 그 위에서 멈추고, 끝 이름은 차 이름 줄을 넘지 않게 왼쪽으로 민다
  const lx = ox + rw + 16, floor = Math.min(H - 12, Math.max(A[1], B[1], 14 + 22 * pins.length - 4) + 4)
  let y = 26; for (const p of pins) { p.y = y = Math.max(y, p.p[1] + 5); y += 22 }
  y = floor; for (const p of [...pins].reverse()) { p.y = Math.min(p.y, y); y = p.y - 22 }
  pen.font = '700 14px "Pretendard Variable","Malgun Gothic",sans-serif'
  const ends = [[A, ran.home], [B, ran.work]].map(([q, p], i) => { const t = p?.short ?? '', w = pen.measureText(t).width / 2, x = Math.max(w + 6, slim ? Math.min(q[0], W - w - 6) : pins.length ? Math.min(q[0], lx - 8 - w) : q[0])
    // 멈춘 점에 덜 가리는 쪽(위나 아래)에 이름을 쓴다
    const hit = d => pins.filter(({ p: [a, b] }) => Math.abs(a - x) < w + 8 && b > q[1] + d - 20 && b < q[1] + d + 12).length
    const near = (i ? B[1] >= A[1] : A[1] > B[1]) ? 28 : -16, far = 12 - near, dy = hit(far) < hit(near) ? far : near
    return `<circle class="end" cx="${q[0]}" cy="${q[1]}" r="8"/><text x="${x}" y="${q[1] + dy}" text-anchor="middle">${esc(t)}</text>` }).join('')
  const run = dist < total() ? xy(posAt(route, dist)) : null
  ink.innerHTML = `<path class="base" d="${line(route.back)}"/><path class="base" d="${line(route.go)}"/><path class="mid" d="${line(route.go)}"/>${ends}`
    + (slim ? [] : pins).map(p => `<path class="lead" d="M${p.p[0]} ${p.p[1]}L${lx - 4} ${p.y - 5}"/><text x="${lx}" y="${p.y}">${esc(p.n)}</text>`).join('')
    // 확실히 멈춘 차의 점이 위에 오게 그린다
    + [...pins].sort((a, b) => (a.s === 'stop') - (b.s === 'stop')).map(p => `<circle class="${p.s === 'stop' ? 'pin' : 'maybe'}${p.out ? ' out' : ''}" cx="${p.p[0]}" cy="${p.p[1]}" r="8"/>`).join('')
    + (run ? `<circle class="pack" cx="${run[0]}" cy="${run[1]}" r="11"/>` : '')
}
new ResizeObserver(drawMap).observe(svg)

// 복사: 지금 보는 탭을 그림이나 표로. 상세 주소는 넣지 않는다
const GREEN = '#16803f', RAIL = '#2f62a3', MORE = '#ab382c', GRAY = '#76807b'
const plain = h => { const d = document.createElement('div'); d.innerHTML = h; return d }
// 제목을 [글, 색]으로 나눈다. 달리는 중이면 결과 제목을 새로 만든다
function heading(id) {
  const d = plain(id === 'status' ? verdict() : $('#' + id).innerHTML), s = d.querySelector('small'); const sub = s?.textContent.trim() ?? ''; s?.remove()
  if (id === 'end-h' && d.firstChild?.nodeType === 3) d.firstChild.remove()
  const runs = []; const walk = (n, c) => n.childNodes.forEach(x => x.nodeType === 3 ? runs.push([x.data, c]) : walk(x, x.nodeName === 'EM' ? x.className === 'rail' ? RAIL : GREEN : c)); walk(d)
  return { title: runs, sub }
}
const RESULT = { back: '돌아옴', trim: '일부 모델만 멈춤', stop: '멈춤' }
function sheetStop() {
  const T = total(), order = farOrder(js), k = list.slug ? '질문 순위' : 'GenRank 순위', when = season()
  return {
    head: ['차', k, '결과', '남는 거리(km)', '멈추는 곳', '동네', `${when} 주행거리 최소(km)`, `${when} 주행거리 최대(km)`, '추천'],
    rows: order.map(i => { const j = js[i]; return [cars[i].name, cars[i].rank, RESULT[j.state], j.at == null ? Math.floor(j.lo - need()) : '', j.at == null ? '' : legText(j.at, route.go.km), j.at == null ? '' : names[i], Math.round(j.lo), Math.round(j.hi), i === pickd ? '추천 차' : ''] }),
    pic: () => ({
      ...heading('status'), cols: [{ h: '차', w: 290 }, { h: `${ran.home.short} → ${ran.work.short} → ${ran.home.short}`, w: 420 }, { h: `${when}, 왕복 ${Math.round(T)}km`, w: 330 }],
      rows: order.map(i => { const j = js[i], ok = j.state === 'back'; return { cells: [{ t: cars[i].name, s: `${k} ${cars[i].rank}위${i === pickd ? ', 추천 차' : ''}`, b: 1, c: i === pickd ? GREEN : null }, { w: j.state === 'stop' ? j.at / T : 1, track: 1, c: ok ? GREEN : '#9aa39e', mark: (j.at ?? 0) / T, maybe: j.state === 'trim', out: j.at != null && j.at <= route.go.km, turn: route.go.km / T }, { t: RESULT[j.state], b: 1, c: ok ? GREEN : null, s: ok ? `${Math.floor(j.lo - need())}km 넘게 남음` : `${legText(j.at, route.go.km)}${names[i] ? `, ${names[i]}` : ''}` }] } }),
      foot: `순위 출처: GenRank.com ${list.slug ? `“${list.text}”` : '전기차 종합 순위'}, 측정 주 ${data.week}. 멈춤은 인증 주행거리로 계산한 값입니다.`,
    }),
  }
}
// 표에 넣을 이름과 구분, 순위. 기차와 내 차는 순위가 없다
const who3 = r => r.c ? [r.c.name, r.k === 'ev' ? KIND.ev : `${GROUP[r.g]} ${KIND[r.k]}`, r.k === 'ev' ? r.c.all ?? '' : r.c.rank] : [r.t ? r.name : '내 차', '', '']
const small = (r, R) => plain(label(r, R)[1]).textContent
const COSTFOOT = () => `순위 출처: GenRank.com 전기차, 승용차, SUV 종합 순위, 측정 주 ${data.week}. ${title()}, 월 ${days()}일 출근. 금액은 예상치입니다.`
const title = () => `${ran.home.short} ↔ ${ran.work.short} 왕복 ${Math.round(total())}km`
function sheetCost() {
  const { R, bars, one, max, run } = board
  return {
    head: ['차', '구분', 'GenRank 순위', '한 달 유지비(원)', '비고'],
    rows: bars.map(r => [...who3(r), Math.round(run(r)), r === one ? '유지비가 가장 적음' : r.c ? r === R.ref ? '비교 기준' : '' : small(r, R)]),
    pic: () => ({ ...heading('cost-h'), cols: [{ h: '차', w: 400 }, { h: '한 달 유지비', w: 600 }], foot: COSTFOOT(),
      rows: bars.map(r => { const c = r.t ? RAIL : r === one ? GREEN : null; return { cells: [{ t: who3(r)[0], s: small(r, R), b: 1, c }, { w: run(r) / max, t: won(run(r)), c: c ?? (r.now ? INK : GRAY) }] } }) }),
  }
}
const INK = '#1a1f1c'
function sheetEnd() {
  const { R } = board, { rows, ref, years, fresh } = R, sum = v => Math.round(v * years * 12 / 1e4), base = who3(ref)[0], term = `${year(years)} 총 예상비용`
  return {
    head: [`총 예상비용 순위(수명 ${year(years)} 가정)`, '차', '구분', 'GenRank 순위', '예상 편도 시간(분)', `${term}(만 원)`, '보조금 빼고 취득세 더한 신차비용(만 원)', `${base} 대비 ${year(years)} 차액(만 원, 음수는 덜 듦)`, '한 달 차액(원)', '비고'],
    rows: rows.map((r, i) => [i + 1, ...who3(r), r.t ? r.min : R.min, sum(r.cost), r.c ? Math.round(r.net / 1e4) : '', r === ref ? 0 : -sum(ref.cost - r.cost), r === ref ? 0 : Math.round(r.cost - ref.cost), [chosen(r, R) && '권함', r === R.top && '추천 차', r === ref && '비교 기준', r.late < 0 && `${year(years)} 뒤 배터리가 줄면 왕복 못 함`, r.t && small(r, R)].filter(Boolean).join(', ')]),
    pic: () => ({ ...heading('end-h'), cols: [{ h: `총 예상비용 순위 (수명 ${year(years)} 가정)`, w: 380 }, { h: 'GenRank 순위', w: 150 }, { h: '예상 편도 시간', w: 150 }, { h: term, w: 260 }, { h: `${base} 대비 ${year(years)} 차액 (예상)`, w: 270 }], foot: COSTFOOT(),
      rows: rows.map((r, i) => {
        const pick = chosen(r, R), c = r.t ? RAIL : pick ? GREEN : null, g = ref.cost - r.cost, n = who3(r)[0], near = Math.abs(g) < 1000
        return { band: r === ref, cells: [{ t: `${i + 1}  ${n}`, b: 1, c, s: r.t ? small(r, R) : [r.c && fuelTag(r), r === R.top && '추천 차', r.c?.trim, r.late < 0 && '나중에 왕복 못 함'].filter(Boolean).join(', ') }, r.c ? { t: ranked(r)[1], s: ranked(r)[0] } : { t: '-' }, { t: `${r.t ? r.min : R.min}분` }, { t: `${sum(r.cost).toLocaleString()}만 원`, b: 1, c: pick ? c : null, s: r.c ? `신차비용·취득세 ${Math.round(r.net / 1e4).toLocaleString()}만 원` : '' },
          r === ref ? { t: '기준' } : near ? { t: '거의 같음' } : { t: `${sign(g)}${Math.abs(sum(g)).toLocaleString()}만 원`, b: 1, c: g >= 0 ? r.t ? RAIL : GREEN : MORE, s: `한 달 ${sign(g)}${won(g)}` }] }
      }) }),
  }
}
const sheet = () => [sheetStop, sheetCost, sheetEnd][tabs.findIndex(t => t.getAttribute('aria-selected') === 'true')]()
const copying = (id, f) => {
  const b = $(id), was = b.textContent; let t
  b.onclick = async () => {
    try { await f(sheet()); b.textContent = '복사됨' } catch { b.textContent = '복사 못 함' }
    clearTimeout(t); t = setTimeout(() => { b.textContent = was }, 2000)
  }
}
copying('#c-img', s => copyImage(s.pic())); copying('#c-tab', s => copyTable(table(s.head, s.rows)))
$('#cost-how').textContent = `휘발유 1L ${P.gas.toLocaleString()}원(오피넷 전국 평균, ${P.gasDate.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3')}), 전기 완속 ${P.slow}원, 초급속 ${Math.round(P.fast)}원(공공 충전요금)`
// 계산 방법은 팝업으로 연다. 바깥을 누르면 닫힌다
for (const b of document.querySelectorAll('.tops-b')) b.onclick = () => { $('#tops').showModal(); $('#tops').scrollTop = 0 }
$('#tops').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close() }
$('#how-b').onclick = () => { $('#how').showModal() }
// 좁은 화면은 탭 셋이 줄을 꽉 채우고, 계산 방법은 요약 아래 복사 단추 줄의 왼쪽에 온다
const seat = () => narrow.matches ? $('#copy').before($('#how-b'), $('#auto')) : ($('.tabs').append($('#how-b')), $('#next').after($('#auto')))
narrow.addEventListener('change', seat); seat()
if ($('#cold-b')) $('#cold-b').onclick = () => { $('#cold').showModal() }
// GenRank 링크는 새 탭에서 열어 보던 결과를 잃지 않게 한다
addEventListener('click', e => { const a = e.target.closest?.('a'); if (typeof a?.href === 'string' && a.href.startsWith(G)) { a.target = '_blank'; a.rel = 'noopener' } }, true)
// 어느 팝업이든 ESC로 닫는다
addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelector('dialog[open]')?.close() })
const parts = [...document.querySelectorAll('#how-t button')]
const part = t => { for (const x of parts) { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on } }
parts.forEach((t, i) => {
  t.onclick = () => part(t)
  t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = parts[(i + d + parts.length) % parts.length]; part(n); n.focus() } }
})
$('#how').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close() }
// 탭. 휴대폰에서는 위에 붙어 있으므로, 누르면 그 탭의 처음으로 간다
function toPanel() { if (narrow.matches) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }) } // 맨 윗줄과 결론이 한 화면에 들어간다
const tabs = [...document.querySelectorAll('.tabs [role=tab]')]
// 차 종류는 탭을 열 때마다 전체에서 시작한다
const allKinds = () => { const all = document.querySelectorAll('[value=all]:is([name=kind],[name=kind2],[name=kind3])'); if ([...all].every(x => x.checked)) return; all.forEach(x => { x.checked = true }); costs() }
function show(t) { if (t.getAttribute('aria-selected') !== 'true') allKinds(); for (const x of tabs) { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on } document.querySelectorAll('.head').forEach((h, i) => { h.hidden = tabs[i] !== t }); used = 0; if (auto !== 'off' && t === tabs[2]) auto = 'off'; autoText(); if (running && t !== tabs[0]) { cancelAnimationFrame(raf); finish() } } // 다른 탭으로 가면 달리기를 끝낸다
tabs.forEach((t, i) => {
  t.onclick = () => { show(t); toPanel() }
  t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; show(n); n.focus() } }
})
$('#f').addEventListener('submit', () => { show(tabs[0]); if (!calm.matches) play() })

// 자동 넘김: 출발을 누르면 왕복, 유지비, 결론을 차례로 보여 준다. 화면을 만지면 읽는 중으로 보고 멈춘다
const STAY = [4000, 4000], // 왕복은 차가 달리는 2초를 포함한다
  here = () => tabs.findIndex(t => t.getAttribute('aria-selected') === 'true')
const autoReady = () => route && !$('#start').disabled && (here() === 0 || (rush !== undefined && train !== undefined)) && !document.querySelector('dialog[open]')
function autoText() {
  const i = here(), on = auto === 'on', left = Math.max(1, Math.ceil((STAY[i] - used) / 1000))
  $('#auto').hidden = !route; $('#auto').className = auto
  $('.tabs').classList.toggle('auto', on); $('.tabs').style.setProperty('--p', on ? Math.min(1, used / STAY[i]) : 0)
  const say = on ? `<b>자동</b> ${autoReady() ? `${left}초 뒤 ${SHORT[i + 1]}` : '계산 중'}` : auto === 'pause' ? '<b>자동 멈춤</b>' : ''
  if ($('#auto-s').innerHTML !== say) $('#auto-s').innerHTML = say
  const b = on ? '멈춤' : auto === 'pause' ? '이어서' : '자동 보기'
  if ($('#auto-b').textContent !== b) { $('#auto-b').textContent = b; $('#auto-b').dataset.i = on ? 'stop' : 'go' }
  nextText()
}
function autoTick(t) {
  if (auto !== 'on') return
  if (!route && !$('#start').disabled) { auto = 'off'; return autoText() } // 길을 찾지 못했다
  if (autoReady()) used += Math.min(100, t - autoAt) // 다른 창을 보는 동안은 세지 않는다
  autoAt = t
  if (used >= STAY[here()] && !running) { show(tabs[here() + 1]); toPanel() } else autoText()
  autoRaf = requestAnimationFrame(autoTick)
}
const play = () => { cancelAnimationFrame(autoRaf); auto = 'on'; autoAt = performance.now(); autoText(); autoRaf = requestAnimationFrame(autoTick) }
const hold = () => { if (auto === 'on') { auto = 'pause'; autoText() } }
$('#auto-b').onclick = () => {
  if (auto === 'on') return hold()
  if (here() === 2) { show(tabs[0]); begin(); toPanel() } // 결론까지 봤으면 처음부터
  play()
}
for (const k of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(k, e => { if (!e.target.closest?.('#auto,#next')) hold() }, { passive: true })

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
// 첫 화면에서는 길을 저장하지 않고 알림만 받을 수 있다
const bell = () => { $('#mine-h').textContent = '새 순위 알림'; $('#mine-b').textContent = kept ? `저장한 길: ${kept.home.name} ↔ ${kept.work.name}` : '집과 직장을 넣지 않아도 알림을 받을 수 있습니다.'; $('#mine').showModal() }
$('#forget').onclick = () => { try { localStorage.removeItem(KEEP) } catch { /* 저장된 것이 없음 */ } kept = null; saveText(); $('#mine').close() }
if (kept?.home?.name && kept.work?.name) {
  $('#home').value = kept.home.name; $('#work').value = kept.work.name; $('#workCharge').checked = !!kept.workCharge
  if ([...ask.options].some(o => o.value === kept.ask)) ask.value = kept.ask
  document.querySelector('[value=temp]').checked = true
  if (!kept.ask) first = current(kept.list)
  lineup()
  const l = current(kept.list), old = kept.week !== data.week
  const m = moves(old ? l.cars.map(c => ({ ...c, prev: kept.ranks?.[c.key] })) : l.cars)
  // 종합 순위를 지난주와 견준 것은 첫 화면 맨 아래 줄에 이미 있다
  if (old || l.slug) $('#i-news').innerHTML = `${l.slug ? `“${esc(l.text)}”` : '전기차 종합'} 순위, ${old ? `${esc(kept.week)}에 저장한 뒤` : '지난주보다'} ${m.length ? `바뀐 차: ${m.slice(0, 4).join(', ')}` : '그대로입니다'}.`
  if (old) try { localStorage.setItem(KEEP, JSON.stringify(kept = { ...kept, week: data.week, ranks: rankOf(l) })) } catch { /* 다음에 다시 */ }
} else kept = null
saveText()

// 첫 화면: 입력칸은 늘 맨 위에 두고, 지난 결과는 오른쪽 사이드바에 둔다. 저장한 결과는 이 브라우저에만 열 개까지 두고, 불러오면 지금 순위와 신차비용으로 다시 계산한다
const PAST = 'results', VALS = { now: 10, mile: 10, trade: 0, aid: 0, days: DAYS, park: 0, trim: 1, opt: 0, cc: 1598, stay: 1 }
let past = []
let fresh = true // 결과를 남긴 적이 없으면, 전에 저장한 내 길을 목록에 넣는다
try { const v = localStorage.getItem(PAST); fresh = v === null; past = JSON.parse(v) ?? [] } catch { /* 저장을 막은 브라우저 */ }
if (!Array.isArray(past)) past = []
for (const p of past) if (typeof p?.head === 'string') p.head = p.head.replaceAll('지금 차', '내 차') // 예전에 저장한 결론의 말도 맞춘다
if (fresh && kept) past = [{ home: kept.home, work: kept.work, workCharge: kept.workCharge, ask: kept.ask, season: 'temp' }]
else if (fresh) past = [...SAMPLES] // 처음 온 사람은 저장하면 무엇이 보이는지 예시로 본다
const keepPast = () => { try { localStorage.setItem(PAST, JSON.stringify(past)); return true } catch { return false } }
// 결과 저장을 눌러야 첫 화면 목록에 남는다. 넣은 값과 결론이 모두 같으면 이미 저장된 것이다
const MAXPAST = 10
const sameKeep = (a, b) => ['home', 'work'].every(k => a[k].name === b[k].name && a[k].sub === b[k].sub) && [...Object.keys(VALS), 'workCharge', 'ice', 'buy', 'season', 'ask', 'head'].every(k => a[k] === b[k]) && (a.week ?? b.week) === b.week
const tell = (h, b) => { $('#msg-h').textContent = h; $('#msg-b').textContent = b; $('#msg').showModal() }
let keepT
$('#keep').onclick = () => {
  if (!ran || !board || board.R.pick === 'wait') return tell('아직 계산하고 있습니다', '대중교통 요금과 출퇴근 시간을 읽고 나면 저장할 수 있습니다. 잠시 뒤 다시 눌러 주세요.')
  const r = { at: Date.now(), week: data.week, home: spot(ran.home), work: spot(ran.work), workCharge: opt().workCharge, ice: $('#ice').checked, buy: $('#buy').value, season: opt().season, ask: ask.value, asked, head: $('#end-h').firstElementChild.textContent, seen: seen(board.R.best?.c, data) }
  for (const k in VALS) r[k] = num(k, VALS[k])
  if (past.some(p => !p.sample && sameKeep(p, r))) return tell('이미 저장되었습니다', '같은 조건의 결과가 첫 화면의 “지난 결과”에 있습니다.')
  const was = past; past = [r, ...past.filter(p => !p.sample)].slice(0, MAXPAST)
  if (!keepPast()) { past = was; return tell(...MSG.noSave) }
  if (was.length === MAXPAST) tell('저장했습니다', `결과는 ${MAXPAST}개까지 남아, 가장 오래된 것을 지웠습니다.`)
  $('#keep').textContent = '저장했습니다'; clearTimeout(keepT); keepT = setTimeout(() => { $('#keep').textContent = '결과 저장' }, 2000)
}
// 목록에서 비슷한 결과를 구분하게, 기본값과 다른 조건만 덧붙인다
const extras = p => esc([p.season === 'warm' && '상온', p.season === 'temp' && '출근날 기온', p.workCharge && '직장에서도 충전', p.buy !== 'new' && p.mile !== VALS.mile && p.mile != null && `${p.mile}만km`, p.buy !== 'new' && p.trade > 0 && `시세 ${p.trade}만원`, p.trim != null && p.trim !== 1 && (p.trim === 3 ? `옵션 ${p.opt}만원` : LEVEL[p.trim]), p.buy !== 'new' && p.stay === 0 && '대중교통이면 차 처분', p.aid > 0 && `지방 보조금 ${p.aid}만원`, p.park > 0 && `부대비용 ${(+p.park).toLocaleString()}원`, p.ask && p.ask !== 'all' && data.lists.find(l => l.slug === p.ask)?.text].filter(Boolean).map(t => `, ${t}`).join(''))
// 넓은 화면은 편 상태를 기억하고, 본문 옆에 자리가 남으면 처음부터 펴 둔다. 좁은 화면은 본문을 덮으므로 늘 접은 채로 시작한다
const SIDE = 'sidebar', wide = matchMedia('(min-width:1201px)'), both = matchMedia('(min-width:1880px)')
// 넓은 화면의 손잡이는 편 뒤에도 제자리에 남아 접는 단추가 된다
const grip = () => { const on = document.body.classList.contains('side') && wide.matches, b = $('#n-old'); b.innerHTML = on ? '접기' : `지난 결과 <b>${past.length}</b>`; b.setAttribute('aria-expanded', on); b.setAttribute('aria-label', on ? '지난 결과 접기' : `지난 결과 ${past.length}개 펼치기`) }
const bar = (on, save) => {
  document.body.classList.toggle('side', on); if (on && !both.matches && wide.matches) $('#n-etc').open = false; grip()
  if (save && wide.matches) try { localStorage.setItem(SIDE, on ? 1 : 0) } catch { /* 저장을 막은 브라우저 */ }
}
const sideStart = () => { let v = null; try { v = localStorage.getItem(SIDE) } catch { /* 저장을 막은 브라우저 */ } bar(!!past.length && wide.matches && (v === null ? innerWidth >= 1720 : v === '1')) }
const fold = () => { bar(false, true); $('#n-old').focus({ preventScroll: true }) }
function intro() {
  const p = (past[0]?.at || past[0]?.sample) && past[0].head ? past[0] : null
  $('#last').hidden = !p
  if (p) $('#last').innerHTML = lastHtml(p, data)
  $('#n-old').hidden = !past.length; grip(); $('#past-n').textContent = past.length; if (!past.length) bar(false)
  $('#i-list').innerHTML = past.map((p, i) => `<li><button type="button" data-i="${i}"><b>${esc(p.home.name)} ${TWO}${esc(p.work.name)}</b><span>${esc(p.head ?? '저장한 길')}</span><small>${p.at || p.sample ? `${dayOf(p)}, 월 ${esc(p.days)}일 출근, ${p.buy === 'new' ? '차 없음' : `내 차 ${esc(p.now)}km/L`}${extras(p)}` : '불러오면 계산합니다'}</small></button><button type="button" class="del" data-x="${i}" aria-label="${esc(p.home.name)}에서 ${esc(p.work.name)} 결과 지우기" title="지우기">×</button></li>`).join('')
}
const view = on => { document.body.classList.toggle('intro', on); scrollTo(0, 0) }
// 결과 화면으로 넘어간다. 집이나 직장이 비었으면 칸을 비운 채 넘어가 무엇이 필요한지 알린다
function open(r) {
  rest(0)
  turn++; cancelAnimationFrame(raf); route = ran = null; $('#start').disabled = false; lock(true)
  history.pushState({ run: 1 }, ''); view(false); show(tabs[0]); noCost()
  for (const k in VALS) $('#' + k).value = r[k] ?? VALS[k]
  $('#home').value = r.home?.name ?? ''; $('#work').value = r.work?.name ?? ''; $('#workCharge').checked = !!r.workCharge; $('#ice').checked = r.ice !== false; $('#buy').value = r.buy === 'new' ? 'new' : 'have'; if (r.unit) $('#unit').value = r.unit
  document.querySelector(`[name=season][value=${['warm', 'temp'].includes(r.season) ? r.season : 'cold'}]`).checked = true
  ask.value = [...ask.options].some(o => o.value === r.ask) ? r.ask : ''; asked = !!r.asked; opened = typed()
  // 예전에 저장한 결과에는 예시 길의 고정된 질문이 다른 길에 남아 있을 수 있다
  if (!asked && ask.value === 'all' && !/^서울(특별)?시청\|천안시청$/.test(opened)) ask.value = ''
  // 칸의 글과 다른, 앞서 찾아 둔 곳으로 가지 않게 한다
  for (const k of ['home', 'work']) if (place[k]?.name !== $('#' + k).value) { place[k] = null; guess[k] = '' }
  etc()
  const miss = [['home', '집'], ['work', '직장']].filter(([k]) => !$('#' + k).value.trim())
  if (!miss.length) return $('#f').requestSubmit()
  tuck(true); lineup(); $('#lanes').innerHTML = lanesHtml(list, data); lanes = [...document.querySelectorAll('.lane')]
  $('#map').className = 'idle'; $('#odo').textContent = ''; $('#ends').innerHTML = '<span>집</span><span>직장</span><span>집</span>'; drawMap()
  status(MSG.empty(miss.map(m => m[1]).join('과 ')), true)
  $('#' + miss[0][0]).focus({ preventScroll: true })
}
$('#n-f').onsubmit = e => {
  e.preventDefault(); want = null
  const r = { workCharge: $('#n-charge').checked, ice: $('#n-ice').checked, buy: $('#n-buy').value, unit: $('#n-unit').value }
  for (const k of ['home', 'work']) r[k] = { name: $('#n-' + k).value.trim() }
  for (const k of ['now', 'mile', 'cc', 'trade', 'stay', 'days', 'aid', 'park', 'trim', 'opt']) if ($('#n-' + k).value !== '') r[k] = $('#n-' + k).value
  // 예시 길은 편도 100km 언저리라 자동으로 두면 날마다 질문이 바뀐다. 그대로면 전기차 종합 순위로 달린다
  if (['home', 'work'].every(k => r[k].name === $('#n-' + k).defaultValue)) r.ask = 'all'
  open(r)
}
// 칸을 누르면 들어 있는 예시 값이 골라져 바로 고쳐 쓸 수 있다
$('#n-f').addEventListener('focusin', e => { if (e.target.matches('textarea,input:not([type=checkbox])')) e.target.select() })
// 넓은 화면의 기타 정보는 왼쪽에 펴진다. 양옆을 다 펼 자리가 없으면 한쪽만 편다
$('#n-etc').addEventListener('toggle', () => { if ($('#n-etc').open && wide.matches && !both.matches && document.body.classList.contains('side')) bar(false) })
// 좁은 화면의 기타 정보는 지난 결과처럼 본문을 덮는 서랍이다. 왼쪽에서 나오고, 접기나 바깥이나 Esc로 닫는다
const drawer = () => !wide.matches && $('#n-etc').open
const shut = () => { $('#n-etc').open = false; $('#n-etc summary').focus({ preventScroll: true }) }
$('#n-etc').addEventListener('toggle', () => { if (drawer()) requestAnimationFrame(() => requestAnimationFrame(() => $('#n-x').focus({ preventScroll: true }))) })
// 접기 책갈피는 누른 책갈피와 같은 높이에서 서랍 가장자리에 붙는다
const mark = b => { const r = b.getBoundingClientRect(); document.body.style.setProperty('--y', `${Math.max(6, Math.min(r.top, innerHeight - r.height - 8))}px`) }
$('#n-etc summary').addEventListener('click', e => mark(e.currentTarget))
$('#n-x').onclick = shut
const slid = () => narrow.matches && !document.body.classList.contains('intro') && !folded()
addEventListener('popstate', () => { if (!folded()) tuck(true) })
$('#n-f').addEventListener('submit', () => { if (drawer()) $('#n-etc').open = false })
$('#n-etc').addEventListener('input', () => deep('n-')); deep('n-')
$('#n-old').onclick = () => { if (wide.matches && document.body.classList.contains('side')) return fold(); mark($('#n-old')); bar(true, true); if (!wide.matches) requestAnimationFrame(() => requestAnimationFrame(() => $('#past-x').focus({ preventScroll: true }))) }
wide.addEventListener('change', grip)
$('#past-x').onclick = fold; $('#past-bg').onclick = () => slid() ? pull() : drawer() ? shut() : fold()
addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) { if (slid()) return pull(); if (drawer()) return shut() } if (e.key === 'Escape' && !e.defaultPrevented && document.body.matches('.intro.side') && !document.querySelector('dialog[open]')) fold() })
wide.onchange = () => { if (drawer()) $('#n-etc').open = false; sideStart() }
$('#i-list').onclick = e => {
  const b = e.target.closest('button'); if (!b) return
  if (b.dataset.x) { past.splice(+b.dataset.x, 1); keepPast(); intro(); return (document.querySelectorAll('#i-list .del')[Math.min(b.dataset.x, past.length - 1)] ?? $('#n-home')).focus({ preventScroll: true }) }
  want = past[b.dataset.i]; place.home = place.work = null; open(want)
}
$('#last').onclick = e => { if (e.target.closest('#bell')) return bell(); if (e.target.closest('button')) { want = past[0]; place.home = place.work = null; open(want) } }
// 예시 결과: 결론이 대중교통, 전기차, 내 차로 갈리는 길. 정해 둔 답이 아니라 누를 때 새로 계산한다
$('#ex').onclick = e => { const b = e.target.closest('button'); if (b) { want = place.home = place.work = null; open({ home: { name: b.dataset.home }, work: { name: b.dataset.work } }) } }
$('#back').onclick = () => history.back()
onpopstate = e => { const run = !!e.state?.run; if (!run) { hold(); intro(); sideStart() } view(!run) }
history.replaceState(null, ''); etc(); intro(); sideStart(); document.body.classList.remove('wait')
$('#start').disabled = false; condText() // 여기까지 다 읽은 뒤에야 누를 수 있다
