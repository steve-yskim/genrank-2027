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
    const n = d.place_name.split(' ')[0].replace(/역$/, '').replace('여수엑스포', '여수EXPO')
    if (/기차|철도|KTX|SRT/.test(d.category_name) && !/폐역/.test(d.category_name + d.place_name) && ID[n] && !out.some(o => o.n === n)) out.push({ n, x: +d.x, y: +d.y, km: d.distance / 1000 })
  }
  return few(out)
}
// 열차 자료는 짧은 시간에 몰아 부르면 막힌다(429). 가까운 두 역과 가까운 큰 역 하나만 본다
const BIG = new Set(['서울', '용산', '수서', '광명', '수원', '천안아산', '오송', '대전', '동대구', '부산', '울산', '경주', '포항', '창원중앙', '마산', '진주', '익산', '전주', '광주송정', '목포', '여수EXPO', '순천', '강릉', '원주', '춘천', '청량리'])
export function few(l) {
  const a = l.slice(0, 2), big = l.slice(2).find(s => BIG.has(s.n))
  return big ? [...a, big] : l.slice(0, 3)
}
const hm = s => +String(s).slice(8, 10) * 60 + +String(s).slice(10, 12)
// 열차 시간표 서버는 같은 질문에도 가끔 내용 없이 UNKNOWN_ERROR만 준다. 곧 다시 물으면 답이 온다. 몰아 불러 막히면(429) 조금 더 기다려 한 번만 다시 묻는다
export async function again(ask, tries = 6, gap = 200) {
  for (let i = 1, held = false; ; i++) {
    try { const j = await ask(); if (j.response?.body) return j } catch (e) {
      if (e.code !== 'quota' || held) throw e
      held = true; await new Promise(r => setTimeout(r, gap * 6)); continue
    }
    if (i >= tries) throw new Fail('upstream_format')
    await new Promise(r => setTimeout(r, gap))
  }
}
// 공공데이터인 열차 시간표만 서버가 도는 동안 다시 쓴다. 카카오 결과는 담지 않는다
const seen = new Map()
async function items(dep, arr, date) {
  const k = `${dep}|${arr}|${date}`
  if (seen.has(k)) return seen.get(k)
  const key = process.env.DATA_GO_KR_KEY
  if (!key) throw new Fail('no_key', 500)
  const q = new URLSearchParams({ serviceKey: decodeURIComponent(key), _type: 'json', depPlaceId: ID[dep], arrPlaceId: ID[arr], depPlandTime: date, numOfRows: '200' })
  const j = await again(() => fetchJson(TAGO + '?' + q))
  const i = j.response.body.items?.item, l = (Array.isArray(i) ? i : i ? [i] : []).filter(t => +t.adultcharge > 0)
  if (seen.size > 2000) seen.clear()
  seen.set(k, l)
  return l
}
async function trains(a, b, date) {
  const l = await items(a.n, b.n, date)
  if (!l.length) return null
  const min = t => (hm(t.arrplandtime) - hm(t.depplandtime) + 1440) % 1440
  const best = l.reduce((x, y) => min(y) < min(x) ? y : x)
  return { from: a, to: b, fare: +best.adultcharge, min: min(best), grade: best.traingradename.replace(/\(.*/, ''), count: l.length }
}
// 집에서 직장까지 지하철·버스로만 가는 길. 카카오는 시내와 수도권에서만 요금을 준다. 먼 길은 요금이 없거나 결과가 없어 기차로 견준다
const VIA = { SUBWAY: '지하철', BUS: '버스', BUS_AND_SUBWAY: '지하철·버스' }
// rides는 타는 구간마다의 시간(분). 전체에서 이것을 뺀 나머지가 걷고 기다리는 시간이다
const rides = l => (l ?? []).map(s => s.properties ?? s).filter(s => VIA[s.type] && s.time > 0).map(s => ({ by: VIA[s.type], name: s.vehicles?.[0]?.name ?? '', from: s.stops?.[0]?.name ?? '', to: s.stops?.at(-1)?.name ?? '', min: Math.round(s.time / 60) }))
export function pickTransit(j) {
  const got = (j.routes ?? []).map(r => ({ ...(r.properties ?? r), steps: r.steps })).find(r => (r.fare?.value ?? r.fare?.min) > 0)
  if (!got) return null
  const l = rides(got.steps)
  return { fare: got.fare.value ?? got.fare.min, min: Math.round(got.totalTime / 60), via: VIA[got.type] ?? '지하철·버스', transfers: got.transfers ?? 0, ...(l.length && { rides: l }) }
}
const transit = async (h, w) => pickTransit(await kakao('https://dapi.kakao.com/v2/routing/publictraffic', { start_x: h.x, start_y: h.y, end_x: w.x, end_y: w.y }))
async function bus(a, b) {
  try {
    const j = await kakao('https://dapi.kakao.com/v2/routing/publictraffic', { start_x: a.x, start_y: a.y, end_x: b.x, end_y: b.y })
    const r = j.routes?.[0]?.properties ?? j.routes?.[0]
    const f = r?.fare?.value ?? r?.fare?.min
    return f ? { fare: f, min: Math.round(r.totalTime / 60) } : null
  } catch { return null }
}
const far = (a, b) => Math.hypot((a.x - b.x) * 88.8, (a.y - b.y) * 111)
// 기차로 다닐 만한 짝인가. 역을 오가는 길이 열차 길만큼 길거나(서울역에서 용산역까지 타고 성남으로), 집에서 직장까지 곧은 거리보다 40% 넘게 돌아가면(안산에서 수원으로 내려가 서울로) 아니다
export const worth = (a, b, h, w) => far(a, b) > 1.2 * (a.km + b.km) && a.km + far(a, b) + b.km < 1.4 * far(h, w)
// 역까지 가는 시간(대략 1km에 2분), 열차 시간, 기다리는 시간(하루 18시간 배차 간격의 절반, 많아야 1시간)을 더해 가장 빠른 짝
const door = t => t.min + 2 * (t.from.km + t.to.km) + Math.min(60, 540 / t.count)
export const pickTrain = l => l.reduce((x, y) => door(y) < door(x) ? y : x)
async function rail(h, w) {
  const date = weekday()
  const [A, B] = await Promise.all([near(h), near(w)])
  const pairs = A.flatMap(a => B.filter(c => c.n !== a.n && worth(a, c, h, w)).map(c => [a, c]))
  const got = await Promise.allSettled(pairs.map(([a, c]) => trains(a, c, date)))
  const ok = got.flatMap(g => g.status === 'fulfilled' && g.value ? [g.value] : [])
  // 일부라도 읽지 못했으면 기차가 없다고 말하지 않는다
  const lost = got.find(g => g.status === 'rejected')
  if (!ok.length && lost) throw lost.reason
  if (!ok.length) return null
  const t = pickTrain(ok)
  const [first, last, car] = await Promise.all([bus(h, t.from), bus(t.to, w),
    kakao('https://apis-navi.kakaomobility.com/v1/directions', { origin: `${t.to.x},${t.to.y}`, destination: `${w.x},${w.y}`, summary: 'true' }).then(j => j.routes[0].summary.distance / 1000).catch(() => null)])
  return { from: t.from.n, to: t.to.n, fare: t.fare, min: t.min, grade: t.grade, count: t.count, date, first, last, lastKm: car }
}
// near(차로 25km 안쪽)이면 기차는 찾지 않는다. 한쪽만 읽지 못하면 lost에 적고, 견줄 것이 하나도 없으면 실패로 알린다
export default route(async b => {
  const h = point(b.home), w = point(b.work)
  const [a, t] = await Promise.allSettled([transit(h, w), b.near ? null : rail(h, w)])
  const bad = [a, t].find(x => x.status === 'rejected')
  if (bad && !a.value && !t.value) throw bad.reason
  return { transit: a.value ?? null, train: t.value ?? null, ...(bad && { lost: bad === a ? '지하철·버스' : '기차' }) }
})
