import { AGE, burden, buyTax, carTax, DAYS, driveCost, judge, legText, life, ro, tollCut } from './logic.js'
import { MSG } from './messages.js'
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const G = 'https://www.genrank.com/ko-kr/'
// 질문을 고르지 않으면 편도 100km부터 장거리 질문의 순위를 쓴다
export const FAR = 100, LONG = 'electric-cars-long-distance-driving-ko'
export const range = ([a, b]) => Math.round(a) === Math.round(b) ? `${Math.round(a)}km` : `${Math.round(a)}~${Math.round(b)}km`
// 합친 트림의 순위까지 적는다: 1·6·7위 등
export const rankText = (c, gaps) => { const r = [c.rank, ...gaps.filter(g => g.same === c.rank).map(g => g.rank)]; return `${r.slice(0, 3).join('·')}위${r.length > 3 ? ' 등' : ''}` }
export const lane = (c, i, d, guest) => `<li class="lane${guest ? ' guest' : ''}" data-i="${i}">
<div class="who"><a href="/car/${c.key}/">${esc(c.name)}</a><small><a href="${G}e/${encodeURIComponent(c.slug)}" title="GenRank.com에서 ${esc(c.full)} 보기">${guest ? '비교: GenRank 종합 1위' : d.slug ? `질문 ${rankText(c, d.gaps)}, GenRank` : `GenRank ${rankText(c, d.gaps)}`}</a></small></div>
<div class="road"><i class="run"></i><i class="turn"></i><i class="mark"></i></div>
<div class="say"><b>겨울 ${range(c.cold)}</b><small>상온 ${range(c.warm)}</small></div><button type="button" class="near" hidden>충전소</button></li>`
// d는 종합 순위(cars.json 전체)이거나 질문 하나의 순위(lists의 한 칸)
// 질문 순위에 종합 1위 차가 없으면 비교용으로 맨 끝에 한 줄 더 놓는다. 추천과 대수에는 넣지 않는다
export const guestOf = (d, all) => d.slug && !d.cars.some(c => c.key === all.cars[0].key) ? all.cars[0] : null
export const lanesHtml = (d, all) => { const g = guestOf(d, all); return [...d.cars.map((c, i) => lane(c, i, d)), ...(g ? [lane(g, d.cars.length, d, true)] : [])].join('\n') }
const none = (g, top) => g.filter(g => !g.same && g.rank <= top).map(g => `${g.rank}위 ${esc(g.full)}`).join(', ')
export const source = l => l.slug ? `<a href="${G}q/${l.slug}">“${esc(l.text)}” 순위</a>${none(l.gaps, 10) ? `(${none(l.gaps, 10)}: 국내 인증 거리와 잇지 못해 뺌)` : ''}` : `<a href="${G}c/products-vehicles-ev">전기차 순위</a>`
// 지난주와 순위가 달라진 차
export const moves = cars => cars.filter(c => c.prev && c.prev !== c.rank).map(c => `${esc(c.name)} ${c.prev}→${c.rank}위`)
// 첫 HTML에 넣는 장거리 질문의 차 목록. 편도 100km 이상일 때도 자동으로 이 목록을 쓴다
export const longList = d => d.lists.find(l => l.slug === LONG) ?? d
// 첫 화면의 발견: 종합 1위 차가 겨울 인증 거리로는 몇 등인가. 매주 순위가 바뀌면 문장과 팝업도 바뀐다
const place = (cars, c) => cars.filter(x => x.cold[1] > c.cold[1]).length + 1
// 순위 글자도 그 차의 GenRank.com 페이지로 잇는다
const ranked = (c, text) => `<a href="${G}e/${encodeURIComponent(c.slug)}" title="GenRank.com에서 ${esc(c.full)} 순위 보기">${text}</a>`
const link = c => `<a href="${G}e/${encodeURIComponent(c.slug)}">${esc(c.name)}</a>`
// 이름 끝소리에 맞춘 은/는
export const subject = w => topic(w) === '은' ? '이' : '가'
export const topic = w => { const c = w.at(-1), k = c.charCodeAt(0) - 0xAC00; return (k >= 0 && k < 11172 ? k % 28 : /[013678LMNR]/i.test(c)) ? '은' : '는' }
// 첫 화면의 생각해볼 것 다섯 가지. 가정한 거리로 계산하고, 순위와 신차비용이 바뀌면 숫자도 바뀐다
// 1. 편도 175km를 상온에서 왕복하면 종합 1위 차와 장거리 질문에서 왕복되는 차가 어디까지 가나
const GO = 175, BACK = 175
const CAR = '<svg viewBox="0 0 58 26" aria-hidden="true"><path d="M3 20v-6c0-2 1-3 3-3.500l6-1.500 6-6c1-1 2-1.500 4-1.500h12c2 0 3 .5 4.500 1.700L45 9l8 1.500c2 .4 3 1.500 3 3.500v6z" fill="#fff"/><path d="M16 9.500l5-5c.6-.6 1-.8 2-.8h4v5.800zM30 3.700h4c1 0 1.700.2 2.500.9l5 4.900H30z" fill="#3b4340"/><circle cx="15" cy="20" r="5" fill="#1a1f1c" stroke="#fff" stroke-width="1.500"/><circle cx="44" cy="20" r="5" fill="#1a1f1c" stroke="#fff" stroke-width="1.500"/></svg>'
const man = v => `${Math.round(v / 1e4).toLocaleString('ko-KR')}만 원`
// 찾은 사실의 그림 한 장: 연한 바탕 위에 아이콘과 이름, 그 아래 흰 카드, 맨 아래 각주
const ICON = {
  car: 'M4 16v-3.5L6 7.500A2 2 0 0 1 8 6h8a2 2 0 0 1 2 1.500l2 5V16zM4 12.500h16M6 16v2.500M18 16v2.500M7.500 14.300h.01M16.500 14.300h.01',
  won: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M7.500 8.500l2.200 7L12 9.500l2.300 6 2.200-7M6.500 12h11',
  cold: 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500',
  scale: 'M12 4v16M7 20h10M5 7h14M5 7l-2.500 6.500a2.800 2.800 0 0 0 5 0zM19 7l-2.500 6.500a2.800 2.800 0 0 0 5 0z',
  bars: 'M4 20V9M10 20V4M16 20v-8M2.500 20h19',
}
const pane = (tone, icon, name, card, note = '') => `<div class="pane ${tone}"><div class="cap5"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[icon]}"/></svg></i>${name}</div>${card}${note}</div>`
const card5 = b => `<div class="card5">${b}</div>`
const going = d => {
  const top = d.cars.find(c => c.rank === 1), run = c => judge(c, GO, BACK, { season: 'warm' }), other = longList(d).cars.find(c => c.key !== top.key && run(c).state === 'back')
  const row = (c, tag) => {
    const { state, at, lo } = run(c), ok = state === 'back'
    return `<div class="trip${ok ? '' : ' stop'}" style="--at:${ok ? 100 : Math.round(at / (GO + BACK) * 1000) / 10}%"><div><span><b>${link(c)}</b><small>${tag}</small></span><strong>${ok ? `돌아옴, ${Math.floor(lo - GO - BACK)}km 남음` : `${state === 'trim' ? '일부 모델은 ' : ''}${legText(at, GO)}에서 멈춤`}</strong></div><div class="way"><i>${CAR}</i></div></div>`
  }
  return ['AI 추천 1위도 내 출근길에는 안 맞을 수 있습니다', `왕복 ${GO + BACK}km면 ${run(top).state === 'back' ? '충전 없이 돌아옴' : `${run(top).at > GO ? '퇴근' : '출근'}하다가 충전해야 할 수 있음`}`, pane('green', 'car', `<p>충전 없이 왕복 ${GO + BACK}km를 달리면(상온 인증 거리)</p>`, card5(`<div class="ends3" aria-hidden="true"><span>집</span><span>직장</span><span>집</span></div>${row(top, ranked(top, 'AI 1위'))}${other ? row(other, ranked(other, other.all ? `AI ${other.all}위` : `장거리 ${other.rank}위`)) : ''}`))]
}
// 2. 가까운 길을 다니면 종합 1위 차는 유지비가 적어도 신차비용 때문에 총 예상비용이 더 든다. 유지비 탭과 결론 탭의 기본값과 같은 식이다
export const NEAR = 10, MINE = { eff: 10, cc: 1598, km: 10 }
export function near(d, km = NEAR) {
  const top = d.cars.find(c => c.rank === 1), c = { ...top, ...top.lv?.[1] }, years = life(km * DAYS * 12); if (!c.price) return null
  const run = (eff, unit, cc, age) => driveCost({ km, toll: 0, days: DAYS, eff, unit }) + Math.round(carTax(cc, years, age) / 12), price = c.price * 1e4
  const net = Math.max(0, price - (c.aid ? c.aid + c.swap : 0) * 1e4) + buyTax(price, { ev: true, mini: c.key === 'ray-ev', now: Date.parse(d.built) })
  const ev = run(c.eff, d.price.slow), mine = run(MINE.eff, d.price.gas, MINE.cc, Math.round(MINE.km / AGE)), all = (n, m) => burden(n, m, years) * years * 12
  return { c, years, ev, mine, evAll: all(net, ev), mineAll: all(0, mine) }
}
const saving = d => {
  const t = near(d); if (!t || t.ev >= t.mine || t.evAll <= t.mineAll) return null
  const { c, years, ev, mine, evAll, mineAll } = t, m = v => `${(Math.round(v / 1000) / 10).toLocaleString('ko-KR')}만 원`, pct = (v, max) => `${Math.round(v / max * 1000) / 10}%`
  // 총 예상비용 막대 하나에 유지비와 신차비용을 잇고, 한 달 유지비를 그 안에 적는다. 유지비가 적어도 전체는 더 길 수 있다
  const row = (name, run, all, win) => { const fuel = run * years * 12, car = all - fuel; return `<div class="sum2${win ? ' win' : ''}"><div><b>${name}</b><strong>${man(all)}</strong></div><div class="way3"><i class="k2${fuel / evAll < .2 ? ' thin' : ''}" style="--at:${pct(fuel, evAll)}"><span>유지비 월 ${m(run)}<br>${years}년 ${man(fuel)}</span><span aria-hidden="true">월<br>${m(run).replace(' 원', '')}</span></i>${car > 0 ? `<i class="k3" style="--at:${pct(car, evAll)}"><span>신차비용·취득세<br>${man(car)}</span></i>` : ''}</div></div>` }
  return ['유지비가 저렴하다고 항상 유리한 것은 아닙니다', `왕복 ${NEAR}km면 내 차가 유리할 수도 있음`, `<p class="say2">유지비는 ${esc(c.name)}${subject(c.name)} 덜 들지만, <span>신차비용까지 생각하면 바꾸지 <em>않는</em> 것이 나을 수도 있습니다.</span></p>
    ${pane('blue', 'won', `<p>${years}년 총 예상비용 <span><i class="k2"></i>유지비</span> <span><i class="k3"></i>신차비용·취득세</span></p>`, card5(row(link(c), ev, evAll) + row('내 차', mine, mineAll, true)), `<p class="given">가정: 하루 왕복 ${NEAR}km, 한 달 ${DAYS}일, 내 차 연비 ${MINE.eff}km/L, 전기차 완속 충전·중간 트림</p>`)}`]
}
// 3. 같은 차의 상온(25도)과 겨울(영하 7도) 인증 거리. 가장 멀리 가는 트림끼리 견준다
const five5 = v => Math.round(v / 5) * 5 // 막대 안의 거리는 5km 단위로 적는다
// 1위 차를 추천한 AI 답 가운데 그 차의 겨울 거리를 km로 알려 준 답의 수. scripts/told.py가 매주 다시 센다
const told = (d, c) => d.told?.key === c.key && d.told.pick >= 10 ? `<p class="say2 told">${ranked(c, `이 차를 추천한 AI 답 ${d.told.pick}건`)} 가운데 겨울에 몇 km 가는지 알려 준 답은 <em>${d.told.km}건</em>입니다.<small>GenRank.com 전기차 질문 ${d.questions.length}개, 측정 주 ${d.told.from}~${d.told.to.slice(5)}</small></p>` : ''
const seasons = d => {
  const five = d.cars.slice(0, 5), max = Math.max(...five.map(c => c.warm[1])), cut = c => Math.round((1 - c.cold[1] / c.warm[1]) * 100), top = five[0], cuts = five.map(cut), at = 300, less = `겨울에 ${Math.min(...cuts)}~${Math.max(...cuts)}% 줄어듦`
  return ['전기차 차종이 동일하더라도 겨울에는 주행거리가 짧아집니다', told(d, top) ? `1위 차를 추천한 AI 답 ${d.told.pick}건 중 겨울 거리를 알려 준 답 ${d.told.km}건` : less, `${top.warm[1] >= at && top.cold[1] < at ? `<p class="say2">왕복 ${at}km면 ${esc(top.name)}${topic(top.name)} 여름에 돌아와도 겨울에는 멈춥니다.</p>` : ''}${told(d, top)}${pane('teal', 'cold', '<p>한 번 충전으로 가는 거리 <span><i class="k2"></i>겨울 -7도</span> <span><i class="k1"></i>여름 25도</span></p>', card5(five.map(c => `<div class="cmp two"><b>${link(c)}<small>${ranked(c, `AI ${rankText(c, d.gaps)}`)}</small></b><div class="way2 far2"><i style="--at:${Math.round(c.warm[1] / max * 1000) / 10}%"><em>${five5(c.warm[1])}km</em></i><i style="--at:${Math.round(c.cold[1] / max * 1000) / 10}%"><em>${five5(c.cold[1])}km</em></i></div></div>`).join('')), `<p class="given">AI 추천 상위 ${five.length}대의 인증 거리(${less}), 가장 멀리 가는 트림 기준, 5km 단위. <button type="button" id="cold-b" aria-haspopup="dialog">참고 순위 보기</button></p>`)}`]
}
// 4. 전국 출퇴근길 306곳을 넣어 본 결과(2026-12-28 계산). 매주 다시 세지 않으므로 날짜를 함께 적는다
const roads = () => {
  const swap = 91, even = 38, keep = 118 + 59, all = swap + even + keep // 118은 대중교통이나 기차, 59는 타던 차
  const part = (kind, label, n) => `<i class="${kind}" style="--n:${n}"><span>${label} <b>${n}건</b></span></i>`
  return ['차 바꾸는 것이 좋을지, 안 바꾸는 것이 좋을지 꼼꼼히 따져보고 결정하세요', `모의 테스트 300여 건 중 ${keep}건은 지금 차를 유지하는 편이 나음`, `<p class="say2">전국 출퇴근길 300여 건 테스트 결과, 지금 차를 유지하는 것이 좋은 경우도 <em>절반 이상(${keep}건)</em>이었습니다.</p>
    ${pane('green one', 'scale', '', `<div class="road4">${part('swap', '바꾸는게 유리 (전기차)', swap)}${part('even', '애매', even)}${part('stay', '내 차 유지 (대중교통 포함)', keep)}</div>`, `<p class="given">비교한 차: GenRank.com AI 추천 <a href="${G}c/products-vehicles-ev">전기차</a>, <a href="${G}c/products-vehicles-cars">승용차</a>, <a href="${G}c/products-vehicles-suvs">SUV</a><br>2026-12-28 기준. 현재 휘발유차 ${MINE.eff}km/L 가정</p>`)}`]
}
// 5. 싼 차를 권하지 않고, 더 내는 돈(기회비용)과 그 대가로 더 가는 겨울 거리를 나란히 보인다. 상위 다섯 대의 총 예상비용을 종합 1위 차와 견줘 출근일로 나눈다. 결론 탭의 기본값과 같은 식이다
// 길은 첫 화면 예시인 서울 강동구 천호동 ↔ 홍천군청, 거리와 통행료는 2026-12-27 길찾기 값
const ROAD = { go: 87.628, back: 89.429, toll: 11000, name: '서울 강동구 천호동 ↔ 홍천군청' }
// 분류(전기차, 승용차, SUV) 페이지: AI 추천 순위 옆에 하루 왕복 거리마다의 총 예상비용을 붙인다. 통행료와 주차료는 없다고 보고, 나머지는 결론 탭의 기본값과 같은 식이다
export const KINDS = { ev: '전기차', cars: '승용차', suvs: 'SUV' }, TRIPS = [40, 100, 200]
export function kindCost(d, kind) {
  const now = Date.parse(d.built), list = kind === 'ev' ? d.cars : d.fuel.filter(c => c.cat.endsWith('-' + kind))
  const rows = list.map(c => ({ ...c, ...c.lv?.[1] })).filter(c => c.price).sort((a, b) => a.rank - b.rank).map(c => {
    const ev = kind === 'ev', price = c.price * 1e4, net = Math.max(0, price - (ev && c.aid ? c.aid + c.swap : 0) * 1e4) + buyTax(price, { ev, mini: c.key === 'ray-ev' || c.cc <= 1000, now })
    return { c, all: TRIPS.map(km => { const years = life(km * DAYS * 12); return km > (ev ? c.cold[0] : Infinity) ? null : burden(net, driveCost({ km, toll: 0, days: DAYS, eff: c.eff, unit: ev ? d.price.slow : d.price.gas }) + Math.round(carTax(ev ? null : c.cc, years) / 12), years) * years * 12 }) }
  })
  return { rows, low: TRIPS.map((_, i) => rows.filter(r => r.all[i] !== null).reduce((a, b) => b.all[i] < a.all[i] ? b : a)), years: TRIPS.map(km => life(km * DAYS * 12)) }
}
export function daily(d) {
  const km = ROAD.go + ROAD.back, years = life(km * DAYS * 12), now = Date.parse(d.built)
  const of = c => {
    const v = { ...c, ...c.lv?.[1] }; if (!v.price || judge(v, ROAD.go, ROAD.back, { season: 'cold' }).state !== 'back') return null
    const price = v.price * 1e4, net = Math.max(0, price - (v.aid ? v.aid + v.swap : 0) * 1e4) + buyTax(price, { ev: true, mini: c.key === 'ray-ev', now })
    const run = driveCost({ km, toll: ROAD.toll, days: DAYS, eff: v.eff, unit: d.price.slow }) + Math.round(carTax(null, years) / 12) - tollCut(ROAD.toll, DAYS, years, now).mean
    return { c, net, cold: Math.round(v.cold[0]), month: burden(net, run, years) }
  }
  const [top, ...rest] = d.cars.slice(0, 5).map(of); if (!top || top.c.rank !== 1) return null
  const cars = rest.filter(Boolean).map(r => ({ ...r, day: (r.month - top.month) / DAYS, all: (r.month - top.month) * years * 12 })).sort((a, b) => b.day - a.day)
  return cars[0]?.day >= 1000 ? { top, cars, years } : null
}
const tollgate = d => {
  const t = daily(d); if (!t) return null
  const { top, cars } = t, years = Math.round(t.years * 10) / 10, dear = cars[0], n = c => esc(c.name)
  const won = v => `${(Math.round(Math.abs(v) / 100) * 100).toLocaleString('ko-KR')}원`, sign = v => v < 0 ? '-' : '+'
  return ['저렴하다고 무조건 나에게 좋은 차는 아닐 수도 있습니다', `${n(dear.c)}${topic(dear.c.name)} ${n(top.c)}보다 하루 ${won(dear.day)} 더 내고 가심비 충족`, `<p class="say2">오늘 ${n(dear.c)}${ro(dear.c.name)} 출근하시겠습니까? <span>하루 <em>${won(dear.day)}</em>으로 가심비를 채울 수도 있습니다. 나에게 맞는 신차, 숫자로 비교하고 가치로 선택하세요.</span></p>
    ${pane('blue', 'bars', `<p id="fare-h">더 내는 돈과 겨울철 주행거리<small>AI 추천 상위 5대${cars.length < 4 ? ` 중 왕복되는 ${cars.length + 1}대` : ''}</small></p>`, card5(`<table class="fare4" aria-labelledby="fare-h"><thead><tr><th scope="col">차</th><th scope="col">하루 비용</th><th scope="col">${years}년 비용</th><th scope="col">겨울철 주행거리</th></tr></thead><tbody><tr class="base4"><th scope="row">${link(top.c)}</th><td>기준</td><td>기준</td><td>${top.cold}km</td></tr>${cars.map(r => `<tr><th scope="row">${link(r.c)}</th><td>${sign(r.day)}${won(r.day)}</td><td>${sign(r.all)}${man(Math.abs(r.all))}</td><td>${r.cold}km</td></tr>`).join('')}</tbody></table>`), `<p class="given">예시: ${ROAD.name} 왕복 ${Math.round(ROAD.go + ROAD.back)}km</p>`)}`]
}
// 처음에는 모두 접어 두고, 하나를 펴면 나머지는 접힌다(details의 name)
export const fact = d => d.cars.some(c => c.rank === 1) ? [going, saving, seasons, roads, tollgate].map(f => f(d)).filter(Boolean).map(([h, s, b]) => `<details class="fx" name="fact"><summary><h2>${h}</h2><small>${s}</small></summary><div>${b}</div></details>`).join('') : ''
export const coldRows = (cars, gaps) => [...cars].sort((a, b) => b.cold[1] - a.cold[1]).map(c => `<tr${c.rank === 1 ? ' class="ai1"' : ''}><td>${place(cars, c)}등</td><th scope="row">${link(c)}</th><td>${range(c.cold)}</td><td>${rankText(c, gaps)}</td></tr>`).join('')
// 첫 HTML에 들어가는 조각
// 첫 화면 제목을 누르면 뜨는 이번 주 순위: 전기차, 승용차, SUV의 1~10위. 줄마다 그 차의 GenRank.com 페이지로 잇는다
const topLists = d => d.tops.map((t, i) => `<section><h3><a href="${G}c/${t.cat}">${['전기차', '승용차', 'SUV'][i]}</a></h3><ol>${t.cars.map(c => `<li><a href="${G}e/${encodeURIComponent(c.slug)}"><i>${c.rank}</i><span>${esc(c.name)}</span></a></li>`).join('')}</ol></section>`).join('')
// 계산 방법의 "안 될 때": 화면에 뜨는 글과 그때 할 일
const fails = d => [
  ['없는 장소', MSG.noPlace, '건물 이름이 안 나오면 가까운 역이나 동네로 넣어도 됩니다.'],
  ['느릴 때', MSG.slow.replace(/.*<small>|<\/small>/g, ''), '그대로 두면 찾는 대로 결과가 나옵니다.'],
  ['못 읽을 때', MSG.failed, '넣은 집과 직장은 그대로 남아 있습니다.'],
  ['왕복 차 없음', MSG.noCar(d.cars.length), '기타 정보에서 “직장에서도 충전”을 켜고 다시 보세요.'],
].map(([when, say, then]) => `<div><dt>${when}</dt><dd>“${say}”<small>${then}</small></dd></div>`).join('\n    ')
export const shell = d => ({
  fails: fails(d),
  tops: topLists(d),
  lanes: lanesHtml(longList(d), d), source: source(longList(d)),
  options: d.lists.map(l => `<option value="${l.slug}">${esc(l.text)}</option>`).join(''),
  long: esc(d.lists.find(l => l.slug === LONG)?.text ?? ''), moves: moves(d.cars).slice(0, 6).join(', ') || '지난주와 같음',
  // 순위에서 번호가 비는 까닭
  gaps: d.gaps.map(g => `${g.rank}위 ${esc(g.full)}: ${g.same ? `${g.same}위 ${esc(d.cars.find(c => c.rank === g.same).full)}의 트림이라 한 줄로 합침` : '국내 인증 거리 자료와 잇지 못해 뺌'}. `).join(''),
  fact: fact(d), cold: coldRows(d.cars, d.gaps), week: esc(d.week), top: d.cars.slice(0, 3).map(c => ranked(c, `${c.rank}위 ${esc(c.name)}`)).join(', '), priced: esc(d.price.checked), n: d.cars.length,
})
