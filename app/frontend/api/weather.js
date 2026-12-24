import { Fail, fetchJson, point, route } from './_lib.js'
// 다음 출근날(평일) 아침의 최저 기온(Open-Meteo). 공휴일은 가리지 않는다. 집 위치는 약 10km 단위로 뭉뚱그려 보낸다
export function nextDay(now) {
  const t = new Date(now + 9 * 36e5); let i = t.getUTCHours() < 12 ? 0 : 1 // 낮 12시(한국)부터는 내일을 본다
  while ([0, 6].includes((t.getUTCDay() + i) % 7)) i++
  return i
}
export default route(async b => {
  const { x, y } = point(b.home), i = nextDay(Date.now())
  const j = await fetchJson('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: y.toFixed(1), longitude: x.toFixed(1), daily: 'temperature_2m_min', timezone: 'Asia/Seoul', forecast_days: 4 }))
  const t = j.daily?.temperature_2m_min?.[i]
  if (typeof t !== 'number') throw new Fail('no_temp')
  return { day: ['오늘', '내일'][i] ?? '월요일', temp: Math.round(t) }
})
