// 다시 올 이유: 첫 화면에 지난번 내 답과, 저장한 뒤 그 답의 차 순위와 기름값이 어떻게 바뀌었는지 보여 준다
// 저장하는 것은 차 이름과 순위, 기름값뿐이고 이 브라우저에만 남는다
import { G, esc } from './render.js'
const spot = (d, slug) => {
  const ev = [...d.cars, ...d.lists.flatMap(l => l.cars)].find(c => c.slug === slug && c.all)
  if (ev) return { rank: ev.all, kind: '전기차' }
  const c = d.fuel.find(c => c.slug === slug)
  return c && { rank: c.rank, kind: c.cat.endsWith('suvs') ? 'SUV' : '승용차' }
}
// 결과를 저장할 때 함께 남길 값. c는 결론에서 권하거나 견준 차
export const seen = (c, d) => ({ gas: Math.round(d.price.gas), ...(c?.slug && { slug: c.slug, name: c.name, rank: spot(d, c.slug)?.rank }) })
// 아직 저장한 것이 없는 사람에게 보이는 예시 두 개. 측정 주 2026-12-20 순위와 그때 기름값으로 이 앱이 낸 답 그대로다. 화면에 예시라고 적고, 결과를 저장하면 사라진다
const EX = { sample: true, week: '2026-12-20', workCharge: false, ice: true, buy: 'have', season: 'cold', ask: '', asked: false, now: 10, mile: 10, trade: 0, aid: 0, days: 19, park: 0, trim: 1, opt: 0, cc: 1598, stay: 1 }
export const SAMPLES = [
  { ...EX, home: { name: '서산 동문동' }, work: { name: '대전시청' }, head: '돌핀으로 바꾸는 것, 혹은 이사를 고려해 보세요', seen: { gas: 1806, slug: 'byd-dolphin', name: '돌핀', rank: 4 } },
  { ...EX, home: { name: '청주 오송읍' }, work: { name: '서울 중구청' }, head: '기차로 다니는 편이 낫습니다', seen: { gas: 1806, slug: '기아-모닝', name: '모닝', rank: 3 } },
]
// 저장한 뒤 바뀐 점. 예전에 저장해 견줄 값이 없으면 빈 글
export function since(p, d) {
  const s = p.seen; if (!s) return ''
  if (p.week === d.week) return '이번 주 순위로 낸 답입니다. 새 순위는 월요일에 나옵니다.'
  const out = [], now = s.slug && spot(d, s.slug), gas = Math.round(d.price.gas) - s.gas
  if (s.rank) {
    const name = `<a href="${G}e/${encodeURIComponent(s.slug)}">${esc(s.name)}</a>`
    out.push(!now ? `${name} 이번 주 목록에 없음` : now.rank === s.rank ? `${name} ${now.kind} ${now.rank}위 그대로` : `${name} ${now.kind} ${Number(s.rank)}위 → <b>${now.rank}위</b>`)
  }
  out.push(gas ? `기름값 <b>${Math.abs(gas)}원 ${gas > 0 ? '오름' : '내림'}</b>` : '기름값 그대로')
  return `그 뒤 ${out.join(', ')}`
}
