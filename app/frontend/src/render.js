export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const G = 'https://www.genrank.com/ko-kr/'
export const range = ([a, b]) => Math.round(a) === Math.round(b) ? `${Math.round(a)}km` : `${Math.round(a)}~${Math.round(b)}km`
export const lane = (c, i) => `<li class="lane" data-i="${i}">
<div class="who"><a href="/car/${c.key}/">${esc(c.name)}</a><small><a href="${G}e/${encodeURIComponent(c.slug)}" title="GenRank.com에서 ${esc(c.full)} 보기">GenRank ${c.rank}위</a></small></div>
<div class="road"><i class="run"></i><i class="turn"></i><i class="mark"></i></div>
<div class="say"><b>겨울 ${range(c.cold)}</b><small>상온 ${range(c.warm)}</small></div><button type="button" class="near" hidden>충전소</button></li>`
// 첫 HTML에 들어가는 조각
export const shell = d => ({
  lanes: d.cars.map(lane).join('\n'),
  week: esc(d.week), n: d.cars.length, answers: d.answers, winter: d.winter, total: d.total, nq: d.questions.length,
  qs: d.questions.map(q => `<li><a href="/q/${q.slug}/">“${esc(q.text)}”</a> 답 ${q.answers}개 가운데 ${q.winter}개</li>`).join('\n'),
})
