// 결과가 비거나, 늦거나, 실패했을 때 화면에 뜨는 글과 그 글을 띄우는 함수를 한곳에 모았다.
// 빈 결과: showEmpty(빈 칸), needPlace·noPlaceRow(없는 장소), showChargers(충전소 0개), transitNote·endNote(대중교통 0개), MSG.noCar(왕복하는 차 0대)
// 느린 응답: showFinding(찾는 중) → 4초 뒤 tellSlow
// API 오류: call(오류를 글로 바꿈) → showError(화면에 띄움), rest(한도와 남은 시간), showChargers·transitNote·endNote·weatherText(한 가지만 실패)
// main.js는 이 함수들을 부르고, 결과 문장 안에 들어가는 글(MSG.noCar, MSG.rush, MSG.noSave)만 직접 넣는다. 글은 화면에 나오는 그대로이고, 언제 뜨는지는 줄 끝에 적었다.
const $ = s => document.querySelector(s)
// 사람이 친 글과 API가 준 글은 이것을 거쳐 화면에 넣는다
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

// 서버 함수(app/frontend/api)가 돌려주는 error 값마다 다른 글을 띄운다
export const WHY = {
  too_many: 'API 한도에 도달했습니다', // 429. rest()가 남은 시간을 센다
  quota: '오늘 쓸 수 있는 길찾기 횟수를 다 썼습니다. 내일 다시 열어 주세요.',
  same: '집과 직장이 같은 곳입니다. 한쪽을 다른 곳으로 바꿔 주세요.',
  no_road: '집이나 직장 바로 앞에서 찻길을 찾지 못했습니다. 가까운 역이나 주차장 이름으로 넣어 보세요.',
  no_route: '두 곳을 잇는 찻길이 없습니다. 배를 타야 하는 길은 계산하지 않습니다.',
  upstream_timeout: '길찾기가 9초 안에 답하지 않았습니다. 출발을 다시 눌러 주세요.',
  no_key: '길찾기 키가 서버에 없습니다.',
}
export const MSG = {
  // 느린 응답
  finding: '길을 찾고 있습니다<small>찾는 대로 보여 드립니다.</small>', // 출발을 누른 직후
  slow: '길을 찾고 있습니다<small>4초가 넘었습니다. 연결이 느린 것 같아요.</small>', // 4초가 지나도 답이 없음
  reading: '대중교통 요금을 읽는 중입니다. ', // 길은 나왔고 대중교통은 아직
  // 실패
  offline: '인터넷 연결을 확인하고 출발을 다시 눌러 주세요.', // 연결이 끊김
  failed: '길을 읽지 못했습니다. 출발을 다시 눌러 주세요.', // WHY에 없는 API 오류
  transit: '대중교통 요금을 읽지 못했습니다. ', // 대중교통만 실패. 나머지 결과는 그대로 둔다
  fare: name => `${name} 요금을 읽지 못했습니다. `, // 시간은 읽었고 요금만 실패
  skip: '대중교통 요금을 읽지 못해 제외했습니다.', // 위와 같은 때 결론 표 아래
  skipFare: name => `${name} 요금은 읽지 못해 제외했습니다.`,
  tooSlow: (name, min) => `${name} 편도 ${min}분으로 차의 두 배가 넘어 제외했습니다.`, // 차보다 두 배 넘게, 30분 넘게 더 걸림. 결론 표 아래
  rush: '출퇴근 시간 예상을 읽지 못해 지금 교통 기준입니다.', // 8시·18시 예상만 실패
  charger: '충전소를 읽지 못했습니다. 닫고 다시 눌러 주세요.', // 충전소 창에서 실패
  weather: '기온 못 읽음', // 예보만 실패. 겨울과 상온으로는 볼 수 있다
  // 빈 결과
  empty: names => `${names}이 비어 있어 계산할 수 없습니다<small>칸을 채우고 출발을 누르면 계산합니다. 나머지 값은 그대로 넣어 두었습니다.</small>`, // 집이나 직장을 비움
  short: name => `${name}을 두 글자 이상 넣어 주세요. 동네나 역 이름이면 됩니다.`, // 한 글자만 넣음
  noPlace: '찾는 곳이 없습니다. 동네나 역 이름으로 넣어 보세요.', // 장소 검색 결과가 0개
  noCharger: '가까운 곳에서 누구나 쓸 만한 충전소를 찾지 못했습니다.', // 충전소가 0개
  noTransit: '이 길에서 요금을 알 수 있는 대중교통을 찾지 못했습니다. ', // 대중교통이 0개
  noCar: n => `${n}대 모두 충전 없이는 못 돌아옵니다`, // 왕복하는 차가 0대
  noRide: '이 길에서 요금을 알 수 있는 기차나 버스를 찾지 못해 대중교통은 제외했습니다.', // 위와 같은 때 결론 표 아래
  coach: ' 시외버스는 따로 확인해 주세요.', // 차로 25km가 넘는 길이면 위의 글에 붙인다. 시외버스 요금은 받지 않는다
  // 지난 자료
  old: week => ` 새 측정을 아직 받지 못해 ${week} 순위를 보여 줍니다.`, // GenRank.com 새 측정을 9일 넘게 받지 못함
  // 저장이 막힌 브라우저
  noSave: ['저장하지 못했습니다', '이 브라우저가 저장을 막아 두었습니다.'],
}

// 결과 제목 자리에 글을 띄운다. err이면 빨간 글씨
// 좁은 화면에서는 단추 이름이 “결과 보기”다
export function status(html, err) { $('#status').innerHTML = globalThis.matchMedia?.('(max-width: 1279px)').matches ? html.replace('출발을', '결과 보기를') : html; $('#status').className = err ? 'head err' : 'head' }

// 서버 함수를 부른다. 끊기거나 API가 오류를 돌려주면 화면에 띄울 글을 담아 던진다
export async function call(name, body) {
  let r, j
  try { r = await fetch('/api/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); j = await r.json() }
  catch { throw new Error(MSG.offline) }
  if (!r.ok) throw Object.assign(new Error(WHY[j.error] ?? MSG.failed), { wait: j.error === 'too_many' ? j.wait ?? 60 : 0 })
  return j
}

// 4초가 지나도 답이 없으면 느리다고 알린다. 답이 오면 돌려준 값으로 clearTimeout을 부른다
export const tellSlow = still => setTimeout(() => still() && status(MSG.slow), 4000)

// API 한도에 닿으면 풀릴 때까지 남은 시간을 보인다. 세 탭에 똑같이 나온다
let clock = 0
export function rest(sec) {
  clearInterval(clock); $('#wait').hidden = !sec; if (!sec) return
  const end = Date.now() + sec * 1000, all = Math.max(sec, 60), say = t => { for (const i of ['status', 'cost-h', 'end-h']) $('#' + i).innerHTML = `${WHY.too_many}<small>${t}</small>` }
  const tick = () => {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000))
    $('#w-sec').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; $('#w-arc').style.strokeDashoffset = 100 - left / all * 100
    $('#w-go').disabled = left > 0; if (!left) { clearInterval(clock); say('이제 다시 시도할 수 있습니다.') }
  }
  say('1분 뒤에 다시 시도해주세요.'); $('#status').className = 'head'; clock = setInterval(tick, 250); tick()
}

// 출발을 누르면 세 탭에 찾는 중이라고 알리고, 4초가 지나면 느리다고 바꾼다. 답이 오면 돌려준 값으로 clearTimeout을 부른다
export function showFinding(still) {
  $('#cost-h').innerHTML = $('#end-h').innerHTML = MSG.finding; status(MSG.finding)
  return tellSlow(still)
}
// 길을 찾지 못했다. API 한도면 남은 시간과 “다시 시도” 단추를, 아니면 까닭을 빨간 글씨로 띄운다
export const showError = x => x.wait ? rest(x.wait) : status(esc(x.message), true)
// 집이나 직장 칸이 비어 있다
export const showEmpty = names => status(MSG.empty(names.join('과 ')), true)
// 장소 이름이 너무 짧거나, 찾은 곳이 0개다. showError가 화면에 띄운다
export function needName(q, name) { if (q.length < 2) throw new Error(MSG.short(name)) }
export function needPlace(items, q) { if (!items.length) throw new Error(`“${q}” ${MSG.noPlace}`) }
// 칸에 쓰는 동안 뜨는 장소 목록이 0개일 때 목록 자리에 넣는다
export const noPlaceRow = `<li><button type="button">${MSG.noPlace}</button></li>`
// 멈춘 곳에서 가까운 충전소 창: 찾는 중, 목록, 0개, 실패를 모두 이 창에 띄운다
export async function showChargers(car, x, y) {
  $('#dlg-h').textContent = `${car}, 멈춘 곳에서 가까운 충전소`; $('#dlg-b').textContent = '찾고 있습니다.'; $('#dlg').showModal()
  try {
    const { items } = await call('chargers', { x, y })
    $('#dlg-b').innerHTML = items.length ? `<ul>${items.map(c => `<li><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a> ${(c.m / 1000).toFixed(1)}km</li>`).join('')}</ul>` : MSG.noCharger
  } catch { $('#dlg-b').textContent = MSG.charger }
}
// 대중교통이 결과에 없는 까닭: 읽는 중, 실패, 요금만 실패, 0개
export const transitNote = train => train === undefined ? MSG.reading : train === 'error' ? MSG.transit : train.lost ? MSG.fare(train.lost) : MSG.noTransit
// 같은 까닭을 결론 표 아래에 적는다. 대중교통이 표에 있으면 빈 글이다
export const endNote = (train, km, slow) => {
  const say = train === undefined ? '대중교통 요금을 읽는 중입니다. 읽으면 순위가 바뀔 수 있습니다.' : train === 'error' ? MSG.skip : slow ? MSG.tooSlow(...slow) : train.lost ? MSG.skipFare(train.lost) : train.transit || train.train ? '' : MSG.noRide + (km > 25 ? MSG.coach : '')
  return say && `<p class="src">${say}</p>`
}
// 예보를 못 읽어도 나머지 계산은 그대로 한다
export const weatherText = t => t ? `${t.day} 예보 ${t.temp}도` : MSG.weather
// GenRank.com 새 측정이 9일 넘게 오지 않으면 어느 주의 순위인지 알린다
export const oldWeek = week => (Date.now() - Date.parse(week)) / 864e5 > 9 ? MSG.old(week) : ''
