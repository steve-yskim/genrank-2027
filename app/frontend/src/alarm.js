// 매주 월요일 07:30(한국) 캘린더 알림. 새 순위는 월요일 새벽에 올라온다. 집과 직장은 넣지 않는다
const DAY = 864e5, TITLE = '전기차 출근길: 바뀐 순위와 기온 보기', TEXT = '이번 주 바뀐 AI 추천 순위와 다음 출근날 기온으로 내 길을 다시 달려 봅니다.'
// built(YYYY-MM-DD) 다음에 오는 월요일 07:30 한국 시각
export function monday(built) {
  const t = Date.parse(built + 'T07:30:00+09:00'), d = new Date(t + 9 * 36e5).getUTCDay()
  return new Date(t + ((8 - d) % 7 || 7) * DAY)
}
const stamp = d => d.toISOString().replace(/[-:]|\.\d+/g, '')
// 한 줄은 75바이트까지다. 한글은 3바이트라 24자마다 접는다
const fold = l => new TextEncoder().encode(l).length > 75 ? l.match(/.{1,24}/gu).join('\r\n ') : l
export function calendar(site, built) {
  const a = monday(built), b = new Date(+a + 6e5), url = site + '/'
  return {
    ics: ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//genrank-2027//KO', 'BEGIN:VEVENT', 'UID:weekly-commute@genrank-2027', `DTSTAMP:${stamp(a)}`, `DTSTART:${stamp(a)}`, `DTEND:${stamp(b)}`, 'RRULE:FREQ=WEEKLY', `SUMMARY:${TITLE}`, `DESCRIPTION:${TEXT}\\n${url}`, `URL:${url}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${TITLE}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n',
    google: 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: TITLE, details: `${TEXT}\n${url}`, dates: `${stamp(a)}/${stamp(b)}`, recur: 'RRULE:FREQ=WEEKLY', ctz: 'Asia/Seoul' }),
  }
}
