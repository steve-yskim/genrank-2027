export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const G = 'https://www.genrank.com/ko-kr/'
// 질문을 고르지 않으면 편도 100km부터 장거리 질문의 순위를 쓴다
export const FAR = 100, LONG = 'electric-cars-long-distance-driving-ko'
export const range = ([a, b]) => Math.round(a) === Math.round(b) ? `${Math.round(a)}km` : `${Math.round(a)}~${Math.round(b)}km`
// 합친 트림의 순위까지 적는다: GenRank 1·6·7위 등
export const rankText = (c, gaps) => { const r = [c.rank, ...gaps.filter(g => g.same === c.rank).map(g => g.rank)]; return `GenRank ${r.slice(0, 3).join('·')}위${r.length > 3 ? ' 등' : ''}` }
export const lane = (c, i, gaps) => `<li class="lane" data-i="${i}">
<div class="who"><a href="/car/${c.key}/">${esc(c.name)}</a><small><a href="${G}e/${encodeURIComponent(c.slug)}" title="GenRank.com에서 ${esc(c.full)} 보기">${rankText(c, gaps)}</a></small></div>
<div class="road"><i class="run"></i><i class="turn"></i><i class="mark"></i></div>
<div class="say"><b>겨울 ${range(c.cold)}</b><small>상온 ${range(c.warm)}</small></div><button type="button" class="near" hidden>충전소</button></li>`
// d는 종합 순위(cars.json 전체)이거나 질문 하나의 순위(lists의 한 칸)
export const lanesHtml = d => d.cars.map((c, i) => lane(c, i, d.gaps)).join('\n')
const none = (g, top) => g.filter(g => !g.same && g.rank <= top).map(g => `${g.rank}위 ${esc(g.full)}`).join(', ')
export const source = l => l.slug ? `<a href="${G}q/${l.slug}">“${esc(l.text)}” 순위</a>${none(l.gaps, 10) ? `(${none(l.gaps, 10)}: 인증 자료 없어 뺌)` : ''}` : `<a href="${G}c/products-vehicles-ev">전기차 순위</a>`
// 첫 HTML에 들어가는 조각
export const shell = d => ({
  lanes: lanesHtml(d), source: source(d),
  options: d.lists.map(l => `<option value="${l.slug}">${esc(l.text)}</option>`).join(''),
  lists: `<p>위에서 질문을 고르면 그 질문에 AI가 추천한 차들이 달립니다. 고르지 않으면 편도 ${FAR}km 미만은 전기차 종합 순위, 그 이상은 “${esc(d.lists.find(l => l.slug === LONG)?.text ?? '')}” 순위를 씁니다. 질문마다 앞 20위 안에서 같은 차의 트림을 한 줄로 합쳐 많아야 10대까지 놓고, 인증 거리나 연비 자료가 없는 이름은 뺐습니다. 질문별 순위는 GenRank.com이 공개한 답과 점수 식으로 옮겨 계산했고, ${FAR}km 기준은 이 사이트가 정했습니다.</p>`,
  // 순위에서 번호가 비는 까닭
  gaps: d.gaps.map(g => `${g.rank}위 ${esc(g.full)}: ${g.same ? `${g.same}위 ${esc(d.cars.find(c => c.rank === g.same).full)}의 트림이라 한 줄로 합침` : '인증 거리 자료를 찾지 못해 뺌'}. `).join(''),
  week: esc(d.week), n: d.cars.length, answers: d.answers, winter: d.winter, total: d.total, nq: d.questions.length,
  qs: d.questions.map(q => `<li><a href="/q/${q.slug}/">“${esc(q.text)}”</a> 답 ${q.answers}개 가운데 ${q.winter}개</li>`).join('\n'),
})
