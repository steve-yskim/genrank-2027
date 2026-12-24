import { Fail, kakao, point, route } from './_lib.js'
export default route(async ({ points }) => {
  if (!Array.isArray(points) || points.length > 10) throw new Fail('bad_points', 400)
  return { names: await Promise.all(points.map(point).map(async p => {
    const d = (await kakao('https://dapi.kakao.com/v2/local/geo/coord2regioncode.json', p)).documents
    const r = d.find(x => x.region_type === 'H') ?? d[0]
    return r ? [r.region_2depth_name || r.region_1depth_name, r.region_3depth_name].filter(Boolean).join(' ') : ''
  })) }
})
