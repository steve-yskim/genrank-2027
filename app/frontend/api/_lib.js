// 외부 API 호출 공통. 키는 서버 환경 변수에서만 읽고, 카카오 결과는 저장하지 않는다.
export class Fail extends Error {
  constructor(code, status = 502, wait) { super(code); this.code = code; this.status = status; this.wait = wait }
}
export async function fetchJson(url, init = {}) {
  let r
  try { r = await fetch(url, { ...init, signal: AbortSignal.timeout(9000) }) } catch { throw new Fail('upstream_timeout', 504) }
  if (r.status === 429) throw new Fail('quota', 429)
  if (!r.ok) throw new Fail('upstream_' + r.status)
  try { return await r.json() } catch { throw new Fail('upstream_format') }
}
export function kakao(url, params) {
  const key = process.env.KAKAO_REST_KEY
  if (!key) throw new Fail('no_key', 500)
  return fetchJson(url + '?' + new URLSearchParams(params), { headers: { Authorization: 'KakaoAK ' + key } })
}
// 우리나라 범위의 좌표만 받는다
export function point(p) {
  const x = Number(p?.x), y = Number(p?.y)
  if (!(x > 124 && x < 132 && y > 33 && y < 39)) throw new Fail('bad_point', 400)
  return { x, y }
}
// 다른 사이트에서 부르거나 한 사람이 몰아 부르는 것을 막는다 (무료 한도 보호, 서버 하나 안에서만 셈)
const hits = new Map()
function guard(req) {
  const o = req.headers?.origin
  if (o && new URL(o).host !== req.headers.host) throw new Fail('origin', 403)
  const ip = String(req.headers?.['x-forwarded-for'] ?? req.socket?.remoteAddress ?? '').split(',')[0], t = Date.now()
  if (hits.size > 5000) hits.clear()
  const l = (hits.get(ip) ?? []).filter(x => t - x < 60e3)
  // 결과 한 번에 열 번쯤 부르므로, 열두 자리가 빌 때까지 남은 초를 알려 준다
  if (l.length >= 60) throw new Fail('too_many', 429, Math.ceil((60e3 - (t - l[11])) / 1000))
  hits.set(ip, [...l, t])
}
export const route = fn => async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' })
  try { guard(req); res.status(200).json(await fn(req.body ?? {})) }
  catch (e) { res.status(e instanceof Fail ? e.status : 500).json({ error: e instanceof Fail ? e.code : 'server', wait: e.wait }) }
}
