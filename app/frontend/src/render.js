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
export const fact = ({ cars, answers, winter }) => {
  const top = cars.find(c => c.rank === 1); if (!top) return ''
  return `AI 추천 1위도 내 출근길에는 안 맞을 수 있습니다<small>1위 ${link(top)}${topic(top.name)} 겨울에 한 번 충전으로 ${range(top.cold)}, ${cars.length}대 중 <em>${place(cars, top)}등</em>입니다. 겨울 이야기를 꺼낸 AI 답은 ${answers}개 중 ${winter}개입니다. <button type="button" id="cold-b" aria-haspopup="dialog">참고 순위 보기</button></small>`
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
