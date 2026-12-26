import { judge, legText } from './logic.js'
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
const link = c => `<a href="${G}e/${encodeURIComponent(c.slug)}">${esc(c.name)}</a>`
// 이름 끝소리에 맞춘 은/는
export const subject = w => topic(w) === '은' ? '이' : '가'
export const topic = w => { const c = w.at(-1), k = c.charCodeAt(0) - 0xAC00; return (k >= 0 && k < 11172 ? k % 28 : /[013678LMNR]/i.test(c)) ? '은' : '는' }
// 첫 화면의 그림: 서울역에서 대전역까지 겨울에 왕복하면(카카오 길찾기 163km, 163km) 종합 1위 차와 장거리 질문에서 왕복되는 차가 어디까지 가나
const GO = 163, BACK = 163
const CAR = '<svg viewBox="0 0 58 26" aria-hidden="true"><path d="M3 20v-6c0-2 1-3 3-3.500l6-1.500 6-6c1-1 2-1.500 4-1.500h12c2 0 3 .5 4.500 1.700L45 9l8 1.500c2 .4 3 1.500 3 3.500v6z" fill="#fff"/><path d="M16 9.500l5-5c.6-.6 1-.8 2-.8h4v5.800zM30 3.700h4c1 0 1.700.2 2.500.9l5 4.900H30z" fill="#3b4340"/><circle cx="15" cy="20" r="5" fill="#1a1f1c" stroke="#fff" stroke-width="1.500"/><circle cx="44" cy="20" r="5" fill="#1a1f1c" stroke="#fff" stroke-width="1.500"/></svg>'
export const fact = d => {
  const { cars, answers, winter } = d, top = cars.find(c => c.rank === 1); if (!top) return ''
  const run = c => judge(c, GO, BACK, { season: 'cold' }), other = longList(d).cars.find(c => c.key !== top.key && run(c).state === 'back')
  const row = (c, tag) => {
    const { state, at, lo } = run(c), ok = state === 'back'
    return `<div class="trip${ok ? '' : ' stop'}" style="--at:${ok ? 100 : Math.round(at / (GO + BACK) * 1000) / 10}%"><div><span><b>${link(c)}</b><small>${tag}</small></span><strong>${ok ? `돌아옴, ${Math.floor(lo - GO - BACK)}km 남음` : `${state === 'trim' ? '일부 모델은 ' : ''}${legText(at, GO)}에서 멈춤`}</strong></div><div class="way"><i>${CAR}</i></div></div>`
  }
  return `<h2>AI 추천 1위도 내 출근길에는 안 맞을 수 있습니다</h2><p>겨울에 서울역↔대전역 왕복 ${GO + BACK}km를 달리면</p>
    <div class="ends3" aria-hidden="true"><span>집</span><span>직장</span><span>집</span></div>${row(top, 'AI 1위')}${other ? row(other, `장거리 ${other.rank}위`) : ''}
    <p>겨울 이야기를 꺼낸 AI 답은 ${answers}개 중 ${winter}개뿐입니다 <button type="button" id="cold-b" aria-haspopup="dialog">참고 순위 보기</button></p>`
}
export const coldRows = (cars, gaps) => [...cars].sort((a, b) => b.cold[1] - a.cold[1]).map(c => `<tr${c.rank === 1 ? ' class="ai1"' : ''}><td>${place(cars, c)}등</td><th scope="row">${link(c)}</th><td>${range(c.cold)}</td><td>${rankText(c, gaps)}</td></tr>`).join('')
// 첫 HTML에 들어가는 조각
export const shell = d => ({
  lanes: lanesHtml(longList(d), d), source: source(longList(d)),
  options: d.lists.map(l => `<option value="${l.slug}">${esc(l.text)}</option>`).join(''),
  long: esc(d.lists.find(l => l.slug === LONG)?.text ?? ''), moves: moves(d.cars).slice(0, 6).join(', ') || '지난주와 같음',
  // 순위에서 번호가 비는 까닭
  gaps: d.gaps.map(g => `${g.rank}위 ${esc(g.full)}: ${g.same ? `${g.same}위 ${esc(d.cars.find(c => c.rank === g.same).full)}의 트림이라 한 줄로 합침` : '국내 인증 거리 자료와 잇지 못해 뺌'}. `).join(''),
  fact: fact(d), answers: d.answers, winter: d.winter, cold: coldRows(d.cars, d.gaps), week: esc(d.week), priced: esc(d.price.checked), n: d.cars.length,
})
