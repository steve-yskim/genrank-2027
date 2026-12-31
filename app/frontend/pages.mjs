// 추천 차와 질문마다 따로 열리는 정적 페이지, sitemap.xml, robots.txt를 만든다.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { SITE } from './site.mjs'
import { calendar } from './src/alarm.js'
import { DAYS, driveCost, man } from './src/logic.js'
import { esc, G, KINDS, kindCost, range, subject, topic, TRIPS } from './src/render.js'
const D = JSON.parse(readFileSync(new URL('./src/data/cars.json', import.meta.url), 'utf8'))
const at = p => new URL('./' + p, import.meta.url), ALL = [...D.cars, ...D.lists.flatMap(l => l.cars.map(c => ({ ...c, l })))].filter((c, i, a) => a.findIndex(x => x.key === c.key) === i), by = Object.fromEntries(ALL.map(c => [c.key, c])), P = D.price
const src = `<p class="src">추천과 순위 출처: <a href="https://www.genrank.com/ko-kr/">GenRank.com</a>, 측정 주 ${esc(D.week)}. 거리는 전기차 주행거리 인증정보(공공데이터포털)이며 실제 거리는 속도, 난방, 눈길에 따라 달라집니다.</p>`
const page = ({ path, og, title, desc, h1, body }) => {
  mkdirSync(at(path), { recursive: true })
  writeFileSync(at(path + 'index.html'), `<!doctype html>
<!-- pages.mjs가 cars.json(GenRank.com API 응답과 공공데이터)으로 만든 페이지. 매주 월요일에 다시 만든다 -->
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}/${path}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}/${path}"><meta property="og:image" content="${SITE}/og/${og}.png"><meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/phone.css"></head>
<body class="doc"><header class="sign"><a class="up" href="/"><img src="/logo-name.svg" alt="차바꾸까 첫 화면으로" width="95" height="64"></a><h1>${h1}</h1></header>
<main>${body}<p><a class="go" href="/">내 출근길로 달려 보기</a></p>
<nav aria-label="다른 페이지"><h2>다른 차</h2><p class="links">${ALL.map(c => `<a href="/car/${c.key}/">${esc(c.name)}</a>`).join(' ')}</p><h2>분류별 총 예상비용</h2><p class="links">${Object.entries(KINDS).map(([k, n]) => `<a href="/c/${k}/">${n}</a>`).join(' ')}</p><h2>AI에게 한 질문</h2><p class="links">${D.questions.map(q => `<a href="/q/${q.slug}/">${esc(q.text)}</a>`).join(' ')}</p></nav></main></body></html>
`)
  return path
}
const made = ALL.map(c => {
  const half = Math.floor(c.cold[0] / 2), drop = Math.round((1 - c.cold[1] / c.warm[1]) * 100)
  const qs = D.questions.flatMap(q => { const h = q.cars.find(x => x.key === c.key); return h ? [`<li><a href="${G}q/${q.slug}">“${esc(q.text)}”</a> AI ${q.answers}곳 가운데 ${h.ais.length}곳: ${h.ais.map(esc).join(', ')}</li>`] : [] }).join('')
  return page({
    path: `car/${c.key}/`, og: c.key, title: `${c.name} 겨울 주행거리 ${range(c.cold)}, 출퇴근 왕복 되나`,
    desc: `AI가 추천한 ${c.name}의 겨울 인증 거리는 ${range(c.cold)}, 상온은 ${range(c.warm)}입니다. 편도 몇 km까지 충전 없이 왕복되는지, 한 달 충전비가 얼마인지 봅니다.`,
    h1: `${esc(c.name)}, 겨울에 ${range(c.cold)}`,
    body: `<p class="lead">집에서만 충전하면 겨울에는 <b>편도 ${half}km</b>까지 왕복됩니다${c.cold[0] === c.cold[1] ? '' : ` (가장 짧은 트림 기준, 가장 긴 트림은 ${Math.floor(c.cold[1] / 2)}km)`}.</p>
<p>상온 거리는 ${range(c.warm)}입니다. 가장 긴 트림끼리 비교하면 겨울에 ${drop}% 줄어듭니다. ${D.cars.includes(c) ? `GenRank.com <a href="${G}c/products-vehicles-ev">전기차 순위</a>에서 <a href="${G}e/${encodeURIComponent(c.slug)}">${esc(c.full)}</a>${topic(c.full)} ${c.rank}위입니다.` : `<a href="${G}q/${c.l.slug}">“${esc(c.l.text)}”</a> 질문에서 <a href="${G}e/${encodeURIComponent(c.slug)}">${esc(c.full)}</a>${subject(c.full)} ${c.rank}위입니다.`}</p>
<h2>하루에 이만큼 달리면</h2><div class="scroll"><table><thead><tr><th>왕복</th><th>겨울, 집 충전만</th><th>한 달 충전비</th></tr></thead><tbody>${[40, 100, 200, 300].map(k => `<tr><td>${k}km</td><td>${k <= c.cold[0] ? '왕복됨' : k <= c.cold[1] ? '일부 모델만' : '중간에 멈춤'}</td><td>${man(driveCost({ km: k, toll: 0, days: DAYS, eff: c.eff, unit: P.slow }))}</td></tr>`).join('')}</tbody></table></div>
<p class="src">충전비는 한 달 ${DAYS}일 출근, 완속 ${P.slow}원/kWh, 표시연비 평균 ${c.eff}km/kWh로 계산한 예상치입니다. 통행료와 겨울 난방은 넣지 않았습니다.</p>
<h2>어느 AI가 추천했나</h2><ul>${qs}</ul>${src}` })
}).concat(D.questions.map(q => page({
  path: `q/${q.slug}/`, og: q.slug, title: `“${q.text}” AI 추천 차의 겨울 거리`,
  desc: `“${q.text}”에 AI ${q.answers}곳이 추천한 전기차에 겨울 인증 거리를 붙였습니다.`,
  h1: `“${esc(q.text)}”<br>AI 답에 겨울 거리를 붙이면`,
  body: `<p class="lead">AI ${q.answers}곳이 추천한 전기차에 겨울 인증 거리를 붙였습니다.</p><p><a href="${G}q/${q.slug}">GenRank.com에서 이 질문의 답 보기</a></p>
<div class="scroll"><table><thead><tr><th>차</th><th>꼽은 AI</th><th>겨울</th><th>겨울 편도 한계</th></tr></thead><tbody>${q.cars.map(h => [h, by[h.key]]).map(([h, c]) => `<tr><td><a href="/car/${c.key}/">${esc(c.name)}</a> <a class="g" href="${G}e/${encodeURIComponent(c.slug)}">GenRank</a></td><td>${h.ais.length}곳</td><td>${range(c.cold)}</td><td>${Math.floor(c.cold[0] / 2)}km</td></tr>`).join('')}</tbody></table></div>
<p class="src">전기차 순위 앞쪽 ${D.cars.length}대와 질문별 순위에 든 차만 실었습니다. 편도 한계는 가장 짧은 트림으로 충전 없이 왕복할 때의 계산값입니다.</p>${src}` }))).concat(Object.entries(KINDS).map(([k, n]) => {
  const { rows, low, years } = kindCost(D, k), top = rows[0], ev = k === 'ev', all = v => `${Math.round(v / 1e4).toLocaleString('ko-KR')}만`, y = v => `${Math.round(v * 10) / 10}년`, url = `${G}c/products-vehicles-${k}`, same = low.every(r => r === low[0]) ? low[0] : null
  const name = c => ev ? `<a href="/car/${c.key}/">${esc(c.name)}</a>` : esc(c.name)
  return page({
    path: `c/${k}/`, og: `c-${k}`, title: `AI 추천 ${n}, 출퇴근 거리별 총 예상비용`,
    desc: `GenRank.com AI 추천 ${n} ${rows.length}대를 출퇴근에 쓰면 얼마가 들까요. 하루 왕복 ${TRIPS.join(', ')}km마다 신차 가격, 세금, 연료비를 더한 총 예상비용을 견줍니다.`,
    h1: `AI 추천 ${n},<br>출퇴근 거리별 총 예상비용`,
    body: `<p class="lead">AI 추천 1위는 <b>${esc(top.c.name)}</b>, ${same ? `총 예상비용은 어느 거리에서나 <b>${esc(same.c.name)}</b>${same === top ? '도 1위로' : subject(same.c.name)} 가장 적습니다` : `총 예상비용이 가장 적은 차는 ${[...new Set(low)].map(r => `왕복 ${TRIPS.filter((_, i) => low[i] === r).join('·')}km면 <b>${esc(r.c.name)}</b>`).join(', ')}입니다`}.</p>
<div class="scroll"><table><thead><tr><th><a href="${url}">GenRank</a> 순위</th>${TRIPS.map((km, i) => `<th>왕복 ${km}km<br>${y(years[i])}</th>`).join('')}</tr></thead><tbody>${rows.map(({ c, all: v }) => `<tr><td>${c.rank}위 ${name(c)} <a class="g" href="${G}e/${encodeURIComponent(c.slug)}">GenRank</a></td>${v.map((x, i) => `<td>${x === null ? '못 돌아옴' : low[i].c === c ? `<b>${all(x)}</b>` : all(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
<p class="src">금액은 원입니다. 굵은 글씨는 그 거리에서 총 예상비용이 가장 적은 차입니다.${ev ? ' "못 돌아옴"은 겨울에 집에서만 충전하면 왕복하지 못하는 차입니다.' : ''} 총 예상비용은 차 한 대를 30만km 또는 15년까지 탈 때의 신차 가격(중간 트림), 취득세, ${ev ? '충전비' : '기름값'}, 자동차세입니다. 한 달 ${DAYS}일 출근, ${ev ? `완속 ${P.slow}원/kWh, 국비 보조금과 전환지원금을 뺀 값` : `휘발유 ${Math.round(P.gas).toLocaleString('ko-KR')}원/L`}으로 계산했고 통행료, 주차료, 보험, 정비비는 넣지 않았습니다. 신차 가격을 확인한 차만 실었습니다.</p>
<p class="src">순위 출처: <a href="https://www.genrank.com/ko-kr/">GenRank.com</a> <a href="${url}">${n} 순위</a>, 측정 주 ${esc(D.week)}. 연비는 한국에너지공단 표시연비${ev ? ', 겨울 거리는 전기차 주행거리 인증정보(공공데이터포털)' : ', 기름값은 오피넷 전국 평균'}입니다.</p>` })
}))
// 이번 주에 빠진 차의 페이지는 지운다
for (const d of ['car', 'q', 'c']) for (const n of readdirSync(at(d))) if (!made.includes(`${d}/${n}/`)) rmSync(at(`${d}/${n}/index.html`), { force: true })
mkdirSync(at('public'), { recursive: true })
writeFileSync(at('public/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', ...made].map(p => `<url><loc>${SITE}/${p}</loc><lastmod>${D.built}</lastmod></url>`).join('')}</urlset>\n`)
writeFileSync(at('public/robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
writeFileSync(at('public/alarm.ics'), calendar(SITE, D.built).ics)
console.log('페이지', made.length, SITE)
