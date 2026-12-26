// 화면과 무관한 계산만 모은다.
// 어디서 멈추나: at은 집에서 출발해 달린 총 거리(km), null이면 돌아온다
export function stopAt(range, go, back, workCharge) {
  if (!workCharge) return range < go + back ? range : null
  if (range < go) return range
  return range < back ? go + range : null
}
// 인증 시험은 상온 25도와 저온 영하 7도에서 한다. 그 사이 기온은 두 값을 직선으로 이어 어림하고, 더 추우면 저온 값을 쓴다
export const COLD = -7, WARM = 25
export function reach(car, season, temp) {
  if (season !== 'temp') return car[season]
  const f = Math.min(1, Math.max(0, ((temp ?? COLD) - COLD) / (WARM - COLD)))
  return car.cold.map((c, i) => c + (car.warm[i] - c) * f)
}
// 이 길에 권할 차: 왕복하는 차 가운데 추천 순위가 가장 앞선 것
export const best = js => { const i = js.findIndex(j => j.state === 'back'); return i < 0 ? null : i }
export function judge(car, go, back, { season, workCharge, temp }) {
  const [lo, hi] = reach(car, season, temp)
  const far = stopAt(hi, go, back, workCharge), near = stopAt(lo, go, back, workCharge)
  return { state: far != null ? 'stop' : near != null ? 'trim' : 'back', at: far ?? near, lo, hi }
}
// 멀리 간 순서: 돌아온 차(많이 남은 순), 트림에 따라 갈리는 차, 멈춘 차. 같으면 추천 순위
export function farOrder(js) {
  const g = { back: 0, trim: 1, stop: 2 }
  return js.map((_, i) => i).sort((a, b) => g[js[a].state] - g[js[b].state] || (js[b].at ?? js[b].lo) - (js[a].at ?? js[a].lo) || a - b)
}
export const legText = (at, go) => at <= go ? `가는 길 ${Math.round(at)}km` : `돌아오는 길 ${Math.round(at - go)}km`
// 한 달 차 비용: 연료 + 통행료
export function driveCost({ km, toll, days, eff, unit }) { return Math.round((km / eff * unit + toll) * days) }
// 전기차 고속도로 통행료 할인(유료도로법 시행령): 2027년 20%, 2027년 말까지. 그 뒤는 정해진 것이 없어 할인이 없다고 본다
export const TOLLCUT = { rate: 0.2, until: Date.parse('2028-01-01T00:00:00+09:00') }
// 앞으로 할인받을 달수(많아야 12달)와, 타는 기간(years) 전체로 고르게 나눈 한 달 할인액
export function tollCut(toll, days, years, now) {
  const left = Math.min(12, Math.max(0, (TOLLCUT.until - now) / (864e5 * 365 / 12))), month = left ? toll * TOLLCUT.rate * days : 0
  return { month, mean: month * Math.min(1, left / (years * 12)) }
}
// 지금 차를 바꾸면 한 달에 얼마를 아끼고 몇 년 만에 차값이 돌아오나. 통행료와 주차료는 어느 차든 같다고 본다
export const LONG = 15 // 15년이 넘으면 회수가 어렵다고 본다
export function payback({ km, days, gas, now, eff, unit, price, off = 0 }) {
  const save = Math.round(km * (gas / now - unit / eff) * days)
  return { save, years: price == null ? undefined : save > 0 ? Math.max(0, price - off) / (save * 12) : Infinity }
}
// 차 한 대를 얼마나 타나: 30만km는 요즘 차가 오래 간다고 보고 정한 값(국내 폐차 평균은 약 21만km), 15년은 국내 폐차 평균 연수. 출근 거리로 먼저 닿는 쪽까지 탄다고 본다
export const LIFE = { km: 30e4, years: 15 }
export const life = year => Math.min(LIFE.years, LIFE.km / year)
// 총비용을 그 기간의 달수로 나눈 한 달 값. 차값(보조금을 뺀 값)에 연료비, 통행료, 주차료를 더한다. 지금 차는 바꾸지 않고 끝까지 탄다고 보고, 차값 자리에 중고 시세(계속 타면 없어지는 값)를 넣는다
export const burden = (net, run, years) => Math.round(Math.max(0, net) / (years * 12) + run)
// 배터리는 해마다 평균 2.3% 준다(Geotab). years년 뒤의 겨울 거리
export const FADE = 0.023
export const fade = (km, years) => km * (1 - FADE * years)
// 결론. now는 지금 차의 한 달 비용, train은 {cost, min, count}, cars는 {cost}의 목록, min은 차로 가는 편도 시간(분)
// 기차는 하루 6번 넘게 다니고 차보다 30분 넘게 더 걸리지 않을 때만 고른다. 출퇴근 시간대로 편도 1시간 55분(약 100km)이 넘는 길을 매일 운전하라고 하지 않는다
// 기차와 가장 싼 차의 차이가 한 달 10만 원 안쪽이면 둘 다 괜찮다고 한다. 가장 싼 차와 지금 차의 차이가 5% 안쪽이면 경계다
export const FARMIN = 115, CLOSE = 1.05, ALIKE = 1e5
// 역에서 기다리는 시간(분): 하루 18시간 배차 간격의 절반. 드문 열차는 시간표에 맞춰 나가므로 많아야 20분
export const waiting = count => Math.round(Math.min(20, 540 / count))
export const handy = (t, min) => !!t && t.count >= 6 && t.min <= min + 30
export function decide({ now, train, cars, min }) {
  const best = [...cars].sort((a, b) => a.cost - b.cost)[0], ride = handy(train, min)
  if (ride && best && min <= FARMIN && best.cost < now && train.cost < now && Math.abs(best.cost - train.cost) < ALIKE) return { pick: 'both', best }
  if (ride && (min > FARMIN || train.cost < Math.min(now, best?.cost ?? Infinity))) return { pick: 'train', best }
  if (best && best.cost < now * (2 - CLOSE)) return { pick: 'car', best }
  return { pick: best && best.cost <= now * CLOSE ? 'near' : 'now', best }
}
// 새로 살 때: 기준 차보다 더 낸 차값을 아낀 운행비로 몇 년 만에 되찾나. 차값도 운행비도 적으면 0, 차값은 적은데 운행비가 더 들면 null
// net은 보조금을 뺀 차값, run은 한 달 운행비
export function extra(r, base) {
  const more = r.net - base.net, save = base.run - r.run
  return more <= 0 ? save >= 0 ? 0 : null : save > 0 ? more / (save * 12) : Infinity
}
export const span = y => y === 0 ? '바로' : y === null ? '차값이 더 쌈' :  y === undefined ? '차값 미확인' : y > LONG ? `${LONG}년 넘음` : y < 1 ? `약 ${Math.max(1, Math.ceil(y * 12))}개월` : `약 ${Math.round(y * 10) / 10}년`
// 기차 한 달 비용: 기차표에 역까지, 역에서 직장까지의 버스·지하철 요금을 더한다
export function trainCost(t, days) {
  return (t.fare + (t.first?.fare ?? 0) + (t.last?.fare ?? 0)) * 2 * days
}
// 가는 길과 오는 길을 이은 선에서 달린 거리 d(km)의 좌표
export function posAt(route, d) {
  const back = d > route.go.km, leg = back ? route.back : route.go, f = Math.min(1, (back ? d - route.go.km : d) / leg.km), p = leg.path
  const k = Math.cos(p[0][1] * Math.PI / 180), len = [0]
  for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot((p[i][0] - p[i - 1][0]) * k, p[i][1] - p[i - 1][1]))
  const t = f * len.at(-1); let i = 1
  while (i < p.length - 1 && len[i] < t) i++
  const u = (t - len[i - 1]) / (len[i] - len[i - 1] || 1)
  return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u]
}
export const man = w => w >= 9950 ? `${Math.round(w / 1000) / 10}만 원` : `${Math.round(w).toLocaleString('ko-KR')}원`
// 차 이름 뒤의 조사. 숫자와 영문은 읽는 소리를 따른다(3 삼, 6 육, 1 일, L 엘). tail은 받침 없음 0, ㄹ 8, 그 밖의 받침 1
const tail = name => {
  const c = name.trim().at(-1), k = c.charCodeAt(0) - 0xac00
  if (k >= 0 && k < 11172) return k % 28 === 8 ? 8 : k % 28 ? 1 : 0
  return '178LRlr'.includes(c) ? 8 : '036MNmn'.includes(c) ? 1 : 0
}
export const ro = name => tail(name) === 1 ? '으로' : '로'
export const eun = name => tail(name) ? '은' : '는'
// 장소 이름 견주기: 광역시·호선·청사 이름을 떼어 "서울시청"과 "서울특별시청", "중구청"과 "대구광역시 중구청"을 같은 이름으로 본다
export const base = s => s.replace(/\(.*?\)| \S*선$| \S*청사$|\s/g, '').replace('전남광주통합특별시', '광주시').replace(/특별자치|특별|광역/g, '').replace(/^(서울|부산|대구|인천|광주|대전|울산|세종)시(?=.+구청$)/, '')
export const town = p => p.sub.split(' ').slice(0, 2).join(' ').replace(/ \S+구$/, '')
// 도시마다 있는 곳(관공서, 역, 학교, 병원 등)은 같은 이름을 도시마다 하나씩. 회사는 본사가 있으면 본사, 없으면 맨 앞의 후보
const PUBLIC = /(청|역|공항|터미널|학교|대|병원|의료원|경찰서|소방서|우체국|법원|세무서|보건소)$/
export function twins(q, items) {
  const one = items[0], head = p => base(p.name).startsWith(base(q)) && /^본[사부]/.test(base(p.name).slice(base(q).length))
  if (one.sub === '주소') return [one]
  if (!PUBLIC.test(base(q))) return [items.find(head) ?? one]
  const same = items.filter(p => p.sub !== '주소' && base(p.name) === base(q)), l = same.length && !same.includes(one) && base(one.name).endsWith(base(q)) ? [...same, one] : same
  return l.length ? l.filter((p, i) => l.findIndex(x => town(x) === town(p)) === i) : [one]
}
// 후보가 여럿인 쪽은 상대쪽에 가장 가까운 곳으로 한다. 둘 다 여럿이면 집은 맨 앞의 것
export function pair(h, w) {
  const near = (l, o) => l.reduce((a, b) => Math.hypot((b.x - o.x) * .8, b.y - o.y) < Math.hypot((a.x - o.x) * .8, a.y - o.y) ? b : a)
  const a = w.length === 1 ? near(h, w[0]) : h[0]
  return [a, near(w, a)]
}
