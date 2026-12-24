// 배포 주소. SITE_URL이 없으면 Vercel이 알려 주는 주소를 쓴다
export const SITE = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'http://localhost:5173')).replace(/\/$/, '')
