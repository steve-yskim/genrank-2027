import { Fail, kakao, point, route } from './_lib.js'
// 카카오 결과 코드: 104는 두 곳이 5m 안쪽, 101~107은 그 자리 둘레의 도로를 쓸 수 없음, 1은 이어지는 길이 없음
export const why = c => c === 104 ? 'same' : c >= 101 && c <= 107 ? 'no_road' : 'no_route'
async function leg(a, b) {
  const j = await kakao('https://apis-navi.kakaomobility.com/v1/directions', { origin: `${a.x},${a.y}`, destination: `${b.x},${b.y}`, priority: 'RECOMMEND', avoid: 'ferries', roadevent: 1 }) // 공항처럼 출발지 앞 도로가 통제 중이어도 길을 찾는다
  const r = j.routes?.[0]
  if (!r || r.result_code !== 0) throw new Fail(why(r?.result_code), 422)
  const v = r.sections.flatMap(s => s.roads.flatMap(o => o.vertexes)), pts = []
  for (let i = 0; i < v.length; i += 2) pts.push([v[i], v[i + 1]])
  const step = Math.max(1, Math.ceil(pts.length / 240))
  return { km: r.summary.distance / 1000, min: Math.round(r.summary.duration / 60), toll: r.summary.fare.toll, path: pts.filter((_, i) => i % step === 0 || i === pts.length - 1) }
}
export default route(async b => {
  const h = point(b.home), w = point(b.work)
  const [go, back] = await Promise.all([leg(h, w), leg(w, h)])
  return { go, back }
})
