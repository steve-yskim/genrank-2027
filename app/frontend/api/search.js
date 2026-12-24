import { Fail, kakao, route } from './_lib.js'
const L = 'https://dapi.kakao.com/v2/local/search/'
export default route(async ({ q }) => {
  q = String(q ?? '').trim().slice(0, 60)
  if (q.length < 2) throw new Fail('short', 400)
  const [a, k] = await Promise.all([kakao(L + 'address.json', { query: q, size: 3 }), kakao(L + 'keyword.json', { query: q, size: 6 })])
  const region = s => s.split(' ').slice(1, 3).join(' ')
  // 주소로 찾은 곳은 공유 문구에 상세 주소가 나가지 않도록 short에 시군구·동만 남긴다
  const addr = a.documents.map(d => ({ name: d.address_name, sub: '주소', short: region(d.address?.address_name ?? d.address_name), x: +d.x, y: +d.y }))
  const place = k.documents.map(d => ({ name: d.place_name, sub: d.address_name, short: /아파트|빌라|오피스텔|주택/.test(d.category_name) ? region(d.address_name) : d.place_name, x: +d.x, y: +d.y }))
  return { items: [...addr, ...place].slice(0, 6) }
})
