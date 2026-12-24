// 화면과 무관한 계산만 모은다.
// 어디서 멈추나: at은 집에서 출발해 달린 총 거리(km), null이면 돌아온다
export function stopAt(range, go, back, workCharge) {
  if (!workCharge) return range < go + back ? range : null
  if (range < go) return range
  return range < back ? go + range : null
}
export function judge(car, go, back, { season, workCharge }) {
  const [lo, hi] = car[season]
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
export function trainCost(t, days, last) {
  const end = last.type === 'car' ? t.lastKm * 2 / last.eff * last.unit : (t.last?.fare ?? 0) * 2
  return Math.round((t.fare * 2 + (t.first?.fare ?? 0) * 2 + end) * days)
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
