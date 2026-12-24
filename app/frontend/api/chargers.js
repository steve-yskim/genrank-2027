import { kakao, point, route } from './_lib.js'
export default route(async b => {
  const p = point(b), found = []
  // 입주민만 쓰는 곳이 많은 공동주택 충전소는 뺀다. 도심은 가까운 15곳이 모두 아파트일 수 있어 3쪽까지 본다
  for (let page = 1; page <= 3 && found.length < 3; page++) {
    const j = await kakao('https://dapi.kakao.com/v2/local/search/keyword.json', { query: '전기차충전소', ...p, radius: 10000, sort: 'distance', size: 15, page })
    found.push(...j.documents.filter(d => !/아파트|단지|빌라|오피스텔|주공|맨션|LH |관리단/.test(d.place_name + d.address_name)))
    if (j.meta.is_end) break
  }
  return { items: found.slice(0, 3).map(d => ({ name: d.place_name, m: +d.distance, url: d.place_url.replace(/^http:/, 'https:') })) }
})
