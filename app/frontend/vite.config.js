import { globSync, readFileSync } from 'node:fs'
import { defineConfig, loadEnv } from 'vite'
import { SITE } from './site.mjs'
import { brand } from './src/brand.js'
import { calendar } from './src/alarm.js'
import { lastHtml, SAMPLES } from './src/last.js'
import { esc, shell } from './src/render.js'

// 개발할 때 api/ 함수를 그대로 실행한다. 배포한 곳에서는 같은 파일이 서버 함수로 돈다.
const api = () => ({
  name: 'local-api',
  configureServer(server) {
    server.middlewares.use('/api', async (req, res) => {
      const name = req.url.split('?')[0].slice(1)
      res.status = c => (res.statusCode = c, res)
      res.json = o => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)) }
      if (!/^[a-z]+$/.test(name)) return res.status(404).json({ error: 'not_found' })
      let raw = ''
      for await (const c of req) if ((raw += c).length > 5000) return res.status(413).json({ error: 'too_big' })
      try { req.body = raw ? JSON.parse(raw) : {} } catch { return res.status(400).json({ error: 'bad_json' }) }
      let m
      try { m = await server.ssrLoadModule(`/api/${name}.js`) } catch { return res.status(404).json({ error: 'not_found' }) }
      await m.default(req, res)
    })
  },
})
// 첫 HTML에 추천 차와 겨울 거리를 글자로 넣는다 (검색 노출)
// index.html의 <!--이름--> 자리를 render.js의 shell()이 만든 글로 바꾼다. “이름: 설명”의 설명은 읽는 사람을 위한 것이고 배포본에는 남지 않는다
const first = () => ({
  name: 'first-html',
  transformIndexHtml: html => {
    const data = JSON.parse(readFileSync(new URL('./src/data/cars.json', import.meta.url), 'utf8')), parts = { ...shell(data), last: lastHtml(SAMPLES[0], data), google: esc(calendar(SITE, data.built).google), note: '' }
    return brand(html.replace(/<!--(\w+)(?::[^>]*)?-->/g, (m, k) => ({ ...parts, site: SITE })[k] ?? m))
  },
})
export default defineConfig(({ mode }) => {
  // 키는 저장소 맨 위 .env에서 읽어 서버 쪽에만 둔다 (VITE_ 접두사가 없어 화면 코드에 들어가지 않는다)
  const e = loadEnv(mode, '../..', '')
  for (const k of ['KAKAO_REST_KEY', 'DATA_GO_KR_KEY']) if (e[k]) process.env[k] = e[k]
  return { build: { rollupOptions: { input: ['index.html', ...globSync('{car,q,c}/*/index.html')] } }, plugins: [api(), first()], server: { port: 5173, strictPort: true, fs: { deny: ['.env', '.env.*'] } } }
})
