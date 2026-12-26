import { Fail, kakao, point, route } from './_lib.js'
// 출퇴근 시간에 걸리는 시간: 다가오는 월~금(공휴일은 다음 주 같은 요일) 8시 출근, 18시 퇴근 출발의 예상 시간 평균
const OFF = new Set('20270101 20270208 20270209 20270301 20270503 20270505 20270513 20270719 20270816 20270914 20270915 20270916 20271004 20271011 20271227'.split(' '))
export function weekdays(now = Date.now()) {
  const l = {}, d = new Date(now + 9 * 3600e3)
  while (Object.keys(l).length < 5) {
    d.setUTCDate(d.getUTCDate() + 1)
    const w = d.getUTCDay(), s = d.toISOString().slice(0, 10).replaceAll('-', '')
    if (w > 0 && w < 6 && !l[w] && !OFF.has(s)) l[w] = s
  }
  return Object.values(l)
}
async function mean(a, b, hour, days) {
  const got = await Promise.allSettled(days.map(async d => {
    const j = await kakao('https://apis-navi.kakaomobility.com/v1/future/directions', { origin: `${a.x},${a.y}`, destination: `${b.x},${b.y}`, departure_time: d + hour, priority: 'RECOMMEND', avoid: 'ferries', roadevent: 1, summary: 'true' })
    return j.routes[0].summary.duration / 60
  }))
  const v = got.filter(r => r.status === 'fulfilled' && r.value > 0).map(r => r.value)
  if (v.length < 5) throw new Fail('no_rush') // 하루라도 빠지면 월~금 평균이 아니다
  return { mean: Math.round(v.reduce((s, x) => s + x, 0) / v.length), each: v.map(Math.round) }
}
export default route(async b => {
  const h = point(b.home), w = point(b.work), days = weekdays()
  const [go, back] = await Promise.all([mean(h, w, '0800', days), mean(w, h, '1800', days)])
  // days는 요일마다의 값. 화면에서 시간을 누르면 평균이 어떻게 나왔는지 보인다
  return { go: go.mean, back: back.mean, days: days.map((d, i) => ({ d, go: go.each[i], back: back.each[i] })) }
})
