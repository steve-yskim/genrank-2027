import { Fail, fetchJson, kakao, point, route } from './_lib.js'
import ID from './_stations.js'
const TAGO = 'https://apis.data.go.kr/1613000/TrainInfo/GetStrtpntAlocFndTrainInfo'
// 다음 평일 (한국 날짜)
export function weekday(now = Date.now()) {
  const d = new Date(now + 9 * 3600e3)
  do d.setUTCDate(d.getUTCDate() + 1); while ([0, 6].includes(d.getUTCDay()))
  return d.toISOString().slice(0, 10).replaceAll('-', '')
}
async function near(p) {
  const j = await kakao('https://dapi.kakao.com/v2/local/search/keyword.json', { query: '기차역', ...p, radius: 20000, sort: 'distance', size: 15 }), out = []
  for (const d of j.documents) {
    const n = d.place_name.split(' ')[0].replace(/역$/, '')
    if (/기차|철도|KTX|SRT/.test(d.category_name) && !/폐역/.test(d.category_name + d.place_name) && ID[n] && !out.some(o => o.n === n)) out.push({ n, x: +d.x, y: +d.y, km: d.distance / 1000 })
  }
  return out.slice(0, 5)
}
const hm = s => +String(s).slice(8, 10) * 60 + +String(s).slice(10, 12)
async function trains(a, b, date) {
  const key = process.env.DATA_GO_KR_KEY
  if (!key) throw new Fail('no_key', 500)
  const q = new URLSearchParams({ serviceKey: decodeURIComponent(key), _type: 'json', depPlaceId: ID[a.n], arrPlaceId: ID[b.n], depPlandTime: date, numOfRows: '200' })
  const i = (await fetchJson(TAGO + '?' + q)).response?.body?.items?.item
  const l = (Array.isArray(i) ? i : i ? [i] : []).filter(t => +t.adultcharge > 0)
  if (!l.length) return null
  const min = t => (hm(t.arrplandtime) - hm(t.depplandtime) + 1440) % 1440
  const best = l.reduce((x, y) => min(y) < min(x) ? y : x)
  return { from: a, to: b, fare: +best.adultcharge, min: min(best), grade: best.traingradename.replace(/\(.*/, ''), count: l.length }
}
async function bus(a, b) {
  try {
    const j = await kakao('https://dapi.kakao.com/v2/routing/publictraffic', { start_x: a.x, start_y: a.y, end_x: b.x, end_y: b.y })
    const r = j.routes?.[0]?.properties ?? j.routes?.[0]
    const f = r?.fare?.value ?? r?.fare?.min
    return f ? { fare: f, min: Math.round(r.totalTime / 60) } : null
  } catch { return null }
}
// 역까지 가는 시간(대략 1km에 2분), 열차 시간, 기다리는 시간(하루 18시간 배차 간격의 절반, 많아야 1시간)을 더해 가장 빠른 짝
const door = t => t.min + 2 * (t.from.km + t.to.km) + Math.min(60, 540 / t.count)
export const pickTrain = l => l.reduce((x, y) => door(y) < door(x) ? y : x)
export default route(async b => {
  const h = point(b.home), w = point(b.work), date = weekday()
  const [A, B] = await Promise.all([near(h), near(w)])
  const pairs = A.flatMap(a => B.filter(c => c.n !== a.n).map(c => [a, c]))
  const got = await Promise.allSettled(pairs.map(([a, c]) => trains(a, c, date)))
  if (pairs.length && got.every(g => g.status === 'rejected')) throw got[0].reason
  const ok = got.flatMap(g => g.status === 'fulfilled' && g.value ? [g.value] : [])
  if (!ok.length) return { train: null }
  const t = pickTrain(ok)
  const [first, last, car] = await Promise.all([bus(h, t.from), bus(t.to, w),
    kakao('https://apis-navi.kakaomobility.com/v1/directions', { origin: `${t.to.x},${t.to.y}`, destination: `${w.x},${w.y}`, summary: 'true' }).then(j => j.routes[0].summary.distance / 1000).catch(() => null)])
  return { train: { from: t.from.n, to: t.to.n, fare: t.fare, min: t.min, grade: t.grade, count: t.count, date, first, last, lastKm: car } }
})
