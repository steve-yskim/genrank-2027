// 주간 순위 갱신 켜기. Vercel 타이머(vercel.json의 crons)가 월요일 아침에 부르면, 깃허브의 갱신 작업(.github/workflows/weekly.yml)을 켠다
// 비밀값 CRON_SECRET이 맞을 때만 돈다. 비밀값이나 토큰이 없으면 아무 일도 하지 않는다
import { timingSafeEqual } from 'node:crypto'
const JOB = 'https://api.github.com/repos/steve-yskim/genrank-2027/actions/workflows/weekly.yml/dispatches'
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }
export default async function refresh(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const { CRON_SECRET: secret, GITHUB_REFRESH_TOKEN: token } = process.env
  if (req.method !== 'GET') return res.status(405).json({ error: 'method' })
  if (!secret || !same(String(req.headers?.authorization ?? ''), 'Bearer ' + secret)) return res.status(401).json({ error: 'secret' })
  if (!token) return res.status(500).json({ error: 'no_token' })
  try {
    const r = await fetch(JOB, { method: 'POST', body: '{"ref":"main"}', signal: AbortSignal.timeout(9000), headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'weekly-refresh' } })
    return r.ok ? res.status(200).json({ started: true }) : res.status(502).json({ error: 'github_' + r.status })
  } catch { return res.status(504).json({ error: 'github_timeout' }) }
}
