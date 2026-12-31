// 배포 주소. SITE_URL이 없으면 Vercel이 알려 주는 주소를, 그것도 없으면 이 앱의 주소를 쓴다(어디서 만들어도 저장소의 페이지가 같다)
export const SITE = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'https://genrank-2027.vercel.app')).replace(/\/$/, '')
