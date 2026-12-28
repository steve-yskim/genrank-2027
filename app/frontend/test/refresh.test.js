// 주간 갱신을 켜는 서버 함수: 비밀값이 맞을 때만 깃허브를 부르고, 토큰을 답에 싣지 않는다
import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import refresh from '../api/refresh.js'

const real = globalThis.fetch
afterEach(() => { globalThis.fetch = real; delete process.env.CRON_SECRET; delete process.env.GITHUB_REFRESH_TOKEN })
async function run({ auth, method = 'GET', secret = 's3cret', token = 'tok', reply = { ok: true, status: 204 } } = {}) {
  if (secret) process.env.CRON_SECRET = secret
  if (token) process.env.GITHUB_REFRESH_TOKEN = token
  const calls = [], out = {}
  globalThis.fetch = async (url, init) => { calls.push({ url, init }); if (reply instanceof Error) throw reply; return reply }
  const res = { setHeader() {}, status(c) { out.code = c; return this }, json(b) { out.body = b; return this } }
  await refresh({ method, headers: auth ? { authorization: auth } : {} }, res)
  return { ...out, calls }
}

test('비밀값이 맞으면 깃허브 갱신 작업을 켠다', async () => {
  const r = await run({ auth: 'Bearer s3cret' })
  assert.equal(r.code, 200); assert.equal(r.calls.length, 1)
  assert.match(r.calls[0].url, /weekly\.yml\/dispatches$/); assert.equal(r.calls[0].init.body, '{"ref":"main"}')
})
test('비밀값이 없거나 틀리면 깃허브를 부르지 않는다', async () => {
  for (const o of [{}, { auth: 'Bearer wrong!' }, { auth: 'Bearer s3cre' }, { auth: 'Bearer undefined', secret: '' }, { auth: 'Bearer ', secret: '' }]) {
    const r = await run(o); assert.equal(r.code, 401); assert.equal(r.calls.length, 0); delete process.env.CRON_SECRET
  }
  assert.equal((await run({ auth: 'Bearer s3cret', method: 'POST' })).code, 405)
})
test('토큰이 없거나 깃허브가 거절하면 까닭을 답하고, 토큰은 싣지 않는다', async () => {
  const none = await run({ auth: 'Bearer s3cret', token: '' }); assert.deepEqual([none.code, none.calls.length], [500, 0])
  const no = await run({ auth: 'Bearer s3cret', reply: { ok: false, status: 403 } }); assert.deepEqual(no.body, { error: 'github_403' })
  const slow = await run({ auth: 'Bearer s3cret', reply: new Error('tok') }); assert.equal(slow.code, 504); assert.doesNotMatch(JSON.stringify(slow.body), /tok"/)
})
