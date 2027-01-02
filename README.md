<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg"><img src="app/frontend/public/logo-name.svg" width="180" alt="차바꾸까 로고"></picture></p>

<h1 align="center">차바꾸까: 출퇴근용 신차 구매 길라잡이</h1>

<p align="center"><b>GenRank.com AI 추천 1위 그 차, 내 출근길에서도 1위일까?</b></p>

<p align="center">써 보기: <a href="https://genrank-2027.vercel.app">https://genrank-2027.vercel.app</a><br>(설치와 로그인 없음, 휴대폰에서도 됩니다)</p>

갑작스러운 발령으로 직장이 멀어지거나 결혼으로 이사를 가면, 출퇴근길이 바뀌고 차를 새로 사야 할 때가 있습니다. GenRank.com에는 AI 6곳이 추천한 차의 순위가 매주 올라옵니다. 순위는 모두에게 같지만 집과 직장은 저마다 다릅니다. 차바꾸까는 [GenRank.com](https://www.genrank.com/ko-kr) AI 추천에 공공·교통 데이터를 더하여, 바뀐 출퇴근길에 맞는 **판단의 기준**을 제시합니다.

집과 직장을 넣으면 추천받은 전기차가 겨울에도 충전 없이 왕복하는지, 한 달 유지비와 총 예상비용은 얼마인지 견주어 신차, 타던 차, 대중교통, 이사 가운데 나은 쪽을 알려 줍니다.

| 차례 | 담은 것<img width="616" height="1"> |
|:--|:--|
| [한눈에 보기](#한눈에-보기) | 실행, GenRank.com API와 링크, 차·분류·질문마다 있는 페이지, 휴대폰 화면, 오류 안내 |
| [1. 왜 만들었나](#1-왜-만들었나) | 순위와 내 출근길의 차이, 찾은 사실 다섯 가지, 유사 서비스와의 차별점 |
| [2. 앱 사용법](#2-앱-사용법) | 집과 직장만 넣기, 기타 정보, 저장 |
| [3. 어떻게 판단하나](#3-어떻게-판단하나) | 집·직장 입력부터 결론까지, 갖고 싶은 차의 기회비용, 결과를 보고 이어서 할 일 |
| [4. 데이터와 화면](#4-데이터와-화면) | API 연결 그림, GenRank.com API, 자동 갱신, 화면 구성, 검색용 주소, 오류 안내 |
| [5. 앱 실행 방법](#5-앱-실행-방법) | 실행 방법, 구조, 자료 새로 받기와 배포, 기능별 코드 위치 |

<br>

## 한눈에 보기

### 실행

<ul>

키 없이도 이번 주 순위와 차·분류·질문 페이지가 열립니다. Node 22 이상이 필요합니다.

```bash
git clone https://github.com/steve-yskim/genrank-2027.git
cd genrank-2027/app/frontend
npm install
npm run dev      # http://localhost:5173
npm test         # 계산과 오류 안내 검사
```

내 길을 계산하는 데 필요한 키와 자료를 새로 받는 명령(`python scripts/build_data.py`)은 [5.1 실행 방법](#51-실행-방법)에 있습니다.

</ul>

### GenRank.com API와 링크

<ul>

순위, 질문, AI 답은 모두 GenRank.com API v2의 응답으로 만듭니다. [scripts/build_data.py](scripts/build_data.py)가 매주 월요일에 받아 `cars.json`에 저장하고, 화면은 이 파일을 읽습니다.

| 부르는 경로 | 화면에서 쓰는 곳 |
|:--|:--|
| `GET /api/v2/categories/{key}/rankings` | 달리는 전기차, 비용을 견줄 승용차·SUV, 지난주 순위, 측정 주 |
| `GET /api/v2/categories/{key}/questions` | "어떤 AI 추천 순위로 볼까요"의 질문 6개 |
| `GET /api/v2/questions/results` | 질문마다 어느 AI가 어떤 차를 추천했나 |
| `GET /api/v2/questions/{slug}/results` | 질문별 순위, "겨울 거리를 알려 준 AI 답 0건" |

화면의 순위와 차 이름을 누르면 GenRank.com의 그 페이지로 갑니다. 순위 옆에는 측정 주를 적었습니다.

- 첫 화면의 "AI 1위" → <https://www.genrank.com/ko-kr/e/현대-캐스퍼-일렉트릭>
- 결론 표의 "전기차" 순위 → <https://www.genrank.com/ko-kr/c/products-vehicles-ev>
- 질문 "장거리 주행에 좋은 전기차는?" → <https://www.genrank.com/ko-kr/q/electric-cars-long-distance-driving-ko>

공개 화면의 첫 HTML에는 이렇게 들어 있습니다(주소의 한글을 풀고 title은 제외).

```html
<a href="https://www.genrank.com/ko-kr/e/현대-캐스퍼-일렉트릭">AI 1위</a>
<a href="https://www.genrank.com/ko-kr/c/products-vehicles-ev">전기차</a>, 측정 주 2026-12-27
```

</ul>

### 차, 분류, 질문마다 있는 페이지

<ul>

차 24대, 분류 3개, 질문 6개에 저마다 페이지가 있습니다. 첫 화면까지 모두 34개이고, 제목, 설명, 공유 그림이 서로 다릅니다([제목 예시](#45-주소마다-다른-제목과-공유-그림)).

- 차: <https://genrank-2027.vercel.app/car/casper-electric/>
- 분류: <https://genrank-2027.vercel.app/c/ev/>
- 질문: <https://genrank-2027.vercel.app/q/electric-cars-long-distance-driving-ko/>
- 전체 목록: <https://genrank-2027.vercel.app/sitemap.xml>

만들어진 페이지는 저장소의 [car](app/frontend/car), [c](app/frontend/c), [q](app/frontend/q) 폴더에도 있고, 만드는 코드는 [pages.mjs](app/frontend/pages.mjs)입니다.

</ul>

### 휴대폰 화면

<ul>

<img src="docs/phone-screens.png" width="720" alt="휴대폰 화면 여섯 장(390×844). 1 첫 화면: 집과 직장 칸, 출퇴근 집과 직장 위치만 넣어보세요라는 안내, 초록 결과 보기 단추. 2 왕복가능 전기차: 차마다 어디서 멈추는지. 3 한 달 유지비. 4 결론: 캐스퍼 일렉트릭으로 바꾸는 것을 고려해 보세요, 총 예상비용 순위표. 5 찾는 곳이 없을 때와 6 연결이 끊겼을 때의 빨간 안내 글">

**집과 직장, 두 칸이면 됩니다.** 예시 길이 채워져 있어 처음 열어도 "결과 보기" 한 번이면 답이 나오고, "기타 정보"는 넣지 않아도 계산합니다. 집을 보러 간 자리에서 한 손으로 쓰도록 맞췄습니다. 색은 고속도로 표지판에서 가져와 초록은 돌아오는 차와 권하는 답, 빨강은 멈춘 차와 오류에 씁니다. 그림의 5번과 6번은 없는 장소를 넣고 연결을 끊어 찍은 화면입니다.

| 잰 것(크롬, 390×844) | 값 |
|:--|:--|
| 집·직장 칸 | 위에서 200~246px, 높이 46px, 글자 16px |
| "결과 보기" | 위에서 254~302px, 높이 48px, 흰 글자에 초록 `#16803f`. 내리지 않고 바로 누름 |
| 결과의 아래 단추 셋 | 792~836px, 높이 44px. 내려도 엄지 자리에 붙어 있음 |
| 가장 작은 글자, 글자 대비 | 12px, 4.6:1 이상 |
| 색 | 흰 바탕에 먹색 글자 `#1a1f1c`. 초록 `#16803f`는 돌아오는 차와 권하는 답, 빨강 `#c0261c`는 멈춘 차와 오류 |
| 글꼴 | Pretendard. 제목 25px(굵기 800), 집·직장 칸 16px, "결과 보기" 17px |
| 여백과 배치 | 좌우 여백 16px, 칸과 단추 사이 8px, 모서리 둥글기 10px. 집·직장 칸은 한 줄에 나란히, 그 아래 "결과 보기"는 폭을 다 채움 |
| 옆으로 넘침 | 폭 320, 342, 360, 375, 390, 412, 430px에서 모두 0px |

규칙은 [phone.css](app/frontend/src/phone.css), 크기마다 잰 값은 [docs/phone.md](docs/phone.md), 중간 크기와 웹 화면은 [4.4](#44-화면-구성)에 있습니다.

</ul>

### 비었거나 느리거나 실패할 때

<ul>

| 상황 | 화면에 나오는 글 | 띄우는 코드 |
|:--|:--|:--|
| 빈 결과 | "찾는 곳이 없습니다. 동네나 역 이름으로 넣어 보세요." | `needPlace()` → `showError()` |
| 4초 넘게 걸림 | "4초가 넘었습니다. 연결이 느린 것 같아요." | `showFinding()` → `tellSlow()` |
| 연결이 끊김 | "인터넷 연결을 확인하고 결과 보기를 다시 눌러 주세요." | `call()` → `showError()` |
| API 오류 | "길을 읽지 못했습니다. 결과 보기를 다시 눌러 주세요." | `call()` → `showError()` |

함수는 모두 [messages.js](app/frontend/src/messages.js)에 있고, 결과 제목 자리에 글을 띄웁니다. 일부러 일으켜 보는 검사는 [messages.test.js](app/frontend/test/messages.test.js), 나머지 상황은 [4.6](#46-결과가-비거나-늦거나-실패할-때)에 있습니다.

</ul>

<br>

## 1. 왜 만들었나

AI 추천 순위는 모두에게 같습니다. 내 출퇴근길을 넣으면 답이 달라집니다.

| AI 추천 순위만 보면 | 내 출퇴근길을 넣으면 |
|:--|:--|
| 전기차 **1위**는 캐스퍼 일렉트릭 | 왕복 350km를 충전 없이 달리면 1위는 돌아오는 길에 멈추고, **12위** 아이오닉 6은 돌아옵니다 |
| 1위 차를 추천한 4주치 AI 답 65건 가운데 겨울에 몇 km 가는지 알려 준 답은 **0건** | 이 차가 한 번 충전으로 가는 인증 거리는 상온 320km에서 **겨울 255km**로 줄어듭니다. 그 거리로 왕복되는지 봅니다 |
| **어떤 차를** 살까 | **사는 것이 나은지**부터. 전국 출퇴근길 300여 건 테스트 결과, 지금 차를 유지하는 것이 좋은 경우도 **절반 이상**(177건)이었습니다 |

### 1.1 찾은 사실

<ul>

첫 화면에서 제목을 누르면 하나씩 펼쳐집니다(측정 주 2026-12-27).

<table>
<tr><td width="900">
<b>1. AI 추천 1위도 내 출근길에는 안 맞을 수 있습니다</b><br>
하루 왕복 350km면 AI 1위 캐스퍼 일렉트릭은 충전 없이 왕복이 어렵지만, 12위 아이오닉 6은 가능합니다<br>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/fact1-dark.png"><img src="docs/fact1.png" width="787" alt="왕복 350km를 충전 없이 달리면 AI 1위 캐스퍼 일렉트릭은 돌아오는 길 143km에서 멈추고, 12위 아이오닉 6은 51km를 남기고 돌아옴"></picture>
</td></tr>
<tr><td width="900">
<b>2. 유지비가 저렴하다고 항상 유리한 것은 아닙니다</b><br>
하루 왕복 10km면 월 유지비는 캐스퍼 일렉트릭이 더 저렴하지만, 구매비용 포함 총 예상비용을 고려하면 내 차가 유리합니다(15년 기준 캐스퍼 일렉트릭 3,067만 원, 내 차 844만 원)<br>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/fact2-dark.png"><img src="docs/fact2.png" width="787" alt="15년 총 예상비용. 캐스퍼 일렉트릭 3,067만 원(유지비 월 2.1만 원, 신차비용·취득세 2,688만 원), 내 차 844만 원(유지비 월 4.7만 원)"></picture>
</td></tr>
<tr><td width="900">
<b>3. 전기차 차종이 동일하더라도 겨울에는 주행거리가 짧아집니다</b><br>
AI 추천 상위 5대는 겨울철 주행거리가 15~21% 줄어듭니다. 1위 차를 추천한 AI 답 65건 중 겨울 거리를 km로 알려 준 답은 0건입니다<br>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/fact3-dark.png"><img src="docs/fact3.png" width="787" alt="한 번 충전으로 가는 거리, 겨울과 여름. 캐스퍼 일렉트릭 255km와 320km, EV3 400km와 510km, 레이 EV 175km와 210km, 모델 Y 480km와 560km, 돌핀 280km와 355km"></picture>
</td></tr>
<tr><td width="900">
<b>4. 차 바꾸는 것이 좋을지, 안 바꾸는 것이 좋을지 꼼꼼히 따져보고 결정하세요</b><br>
출퇴근길 300여 건을 테스트해본 결과 중 절반 이상(177건)은 지금 차를 유지하는 것이 유리했습니다<br>
비교한 차(GenRank.com AI 추천):<br>전기차 <a href="https://www.genrank.com/ko-kr/c/products-vehicles-ev">https://www.genrank.com/ko-kr/c/products-vehicles-ev</a><br>
승용차 <a href="https://www.genrank.com/ko-kr/c/products-vehicles-cars">https://www.genrank.com/ko-kr/c/products-vehicles-cars</a><br>
SUV <a href="https://www.genrank.com/ko-kr/c/products-vehicles-suvs">https://www.genrank.com/ko-kr/c/products-vehicles-suvs</a><br>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/fact4-dark.png"><img src="docs/fact4.png" width="787" alt="전국 출퇴근길 300여 건 테스트 결과. 바꾸는게 유리(전기차) 91건, 애매 38건, 내 차 유지(대중교통 포함) 177건"></picture>
</td></tr>
<tr><td width="900">
<b>5. 저렴하다고 무조건 나에게 좋은 차는 아닐 수도 있습니다</b><br>
서울-강원 왕복 시 캐스퍼 일렉트릭이 가성비일 수도 있습니다만, 하루 23,900원을 더 내고 고급형 모델 Y를 구매하는 가심비 선택도 가능합니다(중간 트림 기준, 주행거리도 겨울에 198km 유리합니다)<br>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/fact5-dark.png"><img src="docs/fact5.png" width="787" alt="천호동과 홍천군청 왕복 177km에서 캐스퍼 일렉트릭보다 더 내는 돈과 겨울 거리. 모델 Y 하루 23,900원, 7.4년 4,045만 원, 443km. EV3 10,000원, 1,693만 원, 382km. 돌핀 2,000원, 338만 원, 282km. 캐스퍼 일렉트릭은 245km"></picture>
</td></tr>
</table>

<details>
<summary>어떻게 셌나</summary>

- **3번:** GenRank.com 전기차 질문 6개에 AI가 한 답 144건(측정 주 2026-12-06부터 12-27까지)에서 셌고, [scripts/told.py](scripts/told.py)가 매주 다시 셉니다. 1위 캐스퍼 일렉트릭을 추천한 답은 65건이고, 겨울을 한 번이라도 말한 답은 19건입니다. 이 차는 겨울 거리로는 10대 중 9등입니다("참고 순위 보기").

- **4번:** 2026-12-28에 센 값이라 매주 바뀌지 않습니다.

- **나머지:** 순위와 신차비용이 바뀌면 숫자도 저절로 다시 계산합니다(`app/frontend/src/render.js`의 `fact`, `daily`, `coldRows`).

</details>

</ul>

### 1.2 출근길이 다르면 판단의 기준도 다릅니다

<ul>

전국의 출퇴근길 306곳(집은 동네, 직장은 시청·대학교 등)을 골라 넣어 보니 대중교통이나 기차가 나은 길 118곳, 전기차로 바꾸는 편이 나은 길 91곳, 타던 차를 그대로 타는 편이 나은 길 59곳, 어느 쪽이든 비슷한 길 38곳이었습니다(2026-12-27~28 계산, 내 차는 휘발유차 10km/L). 비교한 차는 GenRank.com AI 추천 순위의 차입니다.

- 전기차: <https://www.genrank.com/ko-kr/c/products-vehicles-ev>
- 승용차: <https://www.genrank.com/ko-kr/c/products-vehicles-cars>
- SUV: <https://www.genrank.com/ko-kr/c/products-vehicles-suvs>

첫 화면에서 "이렇게 써보세요"를 펴고 예시 아홉 개를 누르면 바로 볼 수 있습니다(2026-12-29 계산).

<table>
<tr><th align="left" width="105">묶음</th><th align="left" width="260">길</th><th align="left" width="285">결론</th><th align="left" width="180">내 차와<br>총 예상비용 차이</th></tr>
<tr><td rowspan="3"><b>전기차가<br>유리</b></td><td>서울 강동구 천호동 → 홍천군청</td><td>캐스퍼 일렉트릭으로 바꾸는 것을<br>고려해 보세요</td><td>1,189만 원 절약</td></tr>
<tr><td>태백 철암동 → 강릉시청</td><td>캐스퍼 일렉트릭으로 바꾸는 것을<br>고려해 보세요</td><td>1,165만 원 절약</td></tr>
<tr><td>서산 동문동 → 대전시청</td><td>돌핀으로 바꾸는 것, 혹은 이사를<br>고려해 보세요</td><td>845만 원 절약</td></tr>
<tr><td rowspan="3"><b>대중교통이<br>유리</b></td><td>수원 영통동 → 서울시청</td><td>대중교통으로 다니는 편이 낫습니다</td><td>5,528만 원 절약</td></tr>
<tr><td>청주 오송읍 → 서울 중구청</td><td>기차로 다니는 편이 낫습니다</td><td>2,397만 원 절약</td></tr>
<tr><td>부산 초량동 → 대구 동구청</td><td>기차로 다니는 편이 낫습니다</td><td>2,269만 원 절약</td></tr>
<tr><td rowspan="3"><b>내 차가<br>유리</b></td><td>서울 아현동 → 국회의사당</td><td>내 차를 계속 타는 편이 낫습니다</td><td>바꾸면 1,270만 원 추가</td></tr>
<tr><td>대구 범어동 → 경북대학교병원</td><td>내 차를 계속 타는 편이 낫습니다</td><td>바꾸면 1,356만 원 추가</td></tr>
<tr><td>대전 둔산동 → 카이스트 본원</td><td>내 차를 계속 타는 편이 낫습니다</td><td>바꾸면 1,275만 원 추가</td></tr>
</table>

</ul>

### 1.3 유사 서비스와의 차별점

<ul>

길찾기 서비스도 있고, 조건에 맞는 차량을 추천하는 서비스도 있습니다.

<h3 align="center">좋은 차를 넘어, 내 삶에 맞는 선택까지 안내하는 솔루션은 차바꾸까뿐입니다.</h3>

| ① 추천 적합성 검증 | ② 비용 비교 | ③ 최종 선택 |
|:--|:--|:--|
| GenRank.com AI 추천 차량을 내 출퇴근길에 대입해 왕복 가능성 확인 | 월 유지비부터 차량 가격과 이용 기간을 고려한 총 예상비용까지 비교 | 신차 구매, 기존 차량 유지, 대중교통, 거주지 변경 중 더 나은 대안 탐색 |

#### 유사 서비스 비교

| 서비스 | 주요 기능<img width="70" height="1"> | AI 추천<br>활용 | 집·직장<br>경로<br>적용 | 겨울철<br>무충전<br>왕복 검증 | 대중<br>교통과<br>비교 | 차량 가격<br>포함<br>총 예상비용 | 내 차 포함<br>종합 비교<br>(비용 순위) |
|:--|:--|:-:|:-:|:-:|:-:|:-:|:-:|
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg"><img src="app/frontend/public/logo-name.svg" width="84" alt="차바꾸까"></picture> | 출퇴근 환경에 따른<br>차량 교체 판단 | <img src="docs/o.svg" width="18" alt="O"><br><picture><source media="(prefers-color-scheme: dark)" srcset="docs/genrank-dark.svg"><img src="docs/genrank.svg" width="72" alt="GenRank.com"></picture> | <img src="docs/o.svg" width="18" alt="O"> | <img src="docs/o.svg" width="18" alt="O"> | <img src="docs/o.svg" width="18" alt="O"> | <img src="docs/o.svg" width="18" alt="O"> | <img src="docs/o.svg" width="18" alt="O"> |
| [카카오맵](https://apps.apple.com/kr/app/id304608425) | 자동차·대중교통<br>길찾기 | X | <img src="docs/o.svg" width="13" alt="O"> | X | △¹ | X | X |
| [ABRP](https://abetterrouteplanner.com/home) | 전기차 충전<br>경로 계획 | X | <img src="docs/o.svg" width="13" alt="O"> | △² | X | X | X |
| [카길벗](https://cargilbeot.com/) | 전기차 겨울철<br>주행거리 및<br>월 납입금 계산 | X | X | △³ | X | △⁴ | X |
| [전기차 유지비<br>이득일까](https://evcost.kr/) | 전기차 전환<br>비용 계산 | X | △⁵ | X | X | <img src="docs/o.svg" width="13" alt="O"> | △⁷ |
| [차봇 AI<br>카파인더](https://www.khan.co.kr/article/202612150934001) | 예산과 용도에 맞는<br>신차 추천 | <img src="docs/o.svg" width="13" alt="O">⁶ | X | X | X | △⁴ | X |
| [다나와자동차](https://auto.danawa.com/news/5828631) | 신차 견적 및 일시불·<br>할부·렌트·리스 비교 | X | X | X | X | <img src="docs/o.svg" width="13" alt="O"> | X |

**내 차 포함 종합 비교**는 AI 추천 차량, 내 차, 대중교통을 한 표에 놓고 총 예상비용 순서로 순위를 매기는 기능입니다. 신차끼리만 견주면 "지금 차를 그대로 타는 편이 나은지"는 알 수 없습니다.

※ <img src="docs/o.svg" width="11" alt="O">: 해당 기능 확인, △: 일부 기능 제공, X: 조사한 공개 자료에서 해당 기능을 확인하지 못함. X는 해당 서비스에 기능이 전혀 없다는 의미는 아닙니다. 2026년 12월 29일 기준 각 서비스의 공개 페이지와 소개 자료를 바탕으로 비교했습니다.

<ul>
<blockquote>
<sub><b>비고</b></sub><br>
<sub>1. 자동차와 대중교통의 경로 및 예상 소요 시간을 각각 제공합니다. 차량 구매비용과의 비교는 제공하지 않습니다.</sub><br>
<sub>2. 선택한 전기차 한 대의 충전 경로를 계획하며, 기온을 반영합니다.</sub><br>
<sub>3. 차종별 저온 주행거리를 보여 주고 겨울철 충전 횟수를 계산합니다. 다만, 내 집과 직장 사이의 왕복 가능 여부를 직접 판정하지는 않습니다.</sub><br>
<sub>4. 월 납입금이나 예상 총액을 제공합니다. 여러 해 보유할 때의 유지비까지 합산한 총 예상비용은 확인하지 못했습니다.</sub><br>
<sub>5. 집·직장 경로 대신 사용자가 주행거리를 직접 입력합니다.</sub><br>
<sub>6. 자체 데이터와 AI를 활용해 차량을 추천하지만, GenRank.com에 공개된 AI 추천 순위를 활용하는 방식은 아닙니다.</sub><br>
<sub>7. 내 차와 전기차의 비용을 비교합니다. AI 추천 차량과 대중교통까지 함께 놓고 순위를 매기는 기능은 확인하지 못했습니다.</sub>
</blockquote>
</ul>

차바꾸까에도 다루지 않는 영역은 있습니다. 보험료와 정비·수리비는 총 예상비용 계산에서 제외했습니다. 주행 중 충전 경로 계획과 실제 구매 견적은 각각 전문 경로 서비스와 자동차 견적 서비스가 더 상세하게 제공합니다.

</ul>

<br>

## 2. 앱 사용법

> [!TIP]
> **집과 직장, 두 칸만 넣고 "결과 보기"를 누르면 됩니다.** 나머지는 기본값으로 계산하고, 필요한 사람만 고칩니다.

![사용 순서: 1 집과 직장을 넣고 결과 보기, 2 기타 정보, 3 결과 저장과 내 길 저장·알림, 4 지난 결과](docs/howto.png)

### 2.1 집과 직장 넣기

<ul>

동네, 역, 건물 이름이면 됩니다. "서울 강동구 천호동", "홍천군청"처럼 넣습니다. 넣을 길이 아직 없으면 "이렇게 써보세요"의 예시 아홉 길을 눌러 봅니다.

</ul>

### 2.2 기타 정보 고치기(선택)

<ul>

넣지 않으면 기본값으로 계산합니다. 내 상황과 다른 것만 고치면 됩니다.

| 묶음 | 넣는 것(기본값) | "더 자세히"를 누르면 |
|:--|:--|:--|
| 현재 차량 | 소유 여부(있음), 연비(10km/L), 중고 시세(0원) | 배기량(1,600cc), 주행거리(10만km), 대중교통으로 다니면 차를 유지할지 처분할지(유지) |
| 출퇴근 | 직장에서도 충전(꺼짐), 한 달 출근일(19일), 주차비 같은 월 부대비용(0원) | |
| 신차 | 트림(중간 트림) 또는 옵션값 직접 입력 | 내연기관차 처분(켜짐), 지방 보조금(0원), 전기차 충전 요금(완속) |

**먼저 고치면 좋은 것:** 지금 차의 연비와 중고 시세, 한 달 출근일입니다. 직장에 충전기가 있으면 "직장에서도 충전"을 켭니다. 차가 없으면 소유 여부를 "없음"으로 바꿉니다.

</ul>

### 2.3 저장하기

<ul>

| 단추 | 남는 것 | 이럴 때 |
|:--|:--|:--|
| **결과 저장** | 넣은 값과 결론, 최근 10개까지 | 이사 갈 집이 여러 곳일 때. "지난 결과"에서 나란히 보고, 누르면 지금 순위와 신차비용으로 다시 계산합니다 |
| **내 길 저장·알림** | 집과 직장 한 곳 | 아직 정하지 못했을 때. 다시 열면 길이 채워져 있고 바뀐 순위를 알려 줍니다. 월요일 아침 알림도 캘린더에 넣습니다 |

저장한 것은 이 브라우저에만 남고, 로그인은 없습니다.

</ul>

<br>

## 3. 어떻게 판단하나

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/flow-dark.png"><img src="docs/flow.png" width="848" alt="사용자가 집과 직장을 입력하면, 차바꾸까가 1. 왕복가능 전기차(겨울에도 돌아오나), 2. 한 달 유지비(다달이 얼마가 드나), 3. 결론(신차비용과 수명까지)을 차례로 보여 주고, 신차·타던 차·대중교통·이사 가운데 사용자가 결정함"></picture>

| 궁금한 것 | 차바꾸까에서 |
|:--|:--|
| 어떤 차부터 봐야 하나 | 집과 직장만 넣고 "결과 보기". 첫 화면의 "이렇게 써보세요"를 펴면 예시 아홉 길을 눌러 먼저 볼 수도 있습니다 |
| 추천 1위 차로 겨울에도 다닐 수 있나 | **왕복가능 전기차:** 충전 없이 돌아오는지, 못 오면 어디서 멈추는지, 가까운 충전소는 어디인지 |
| 다달이 얼마가 드나 | **한 달 유지비:** 전기차, 하이브리드, 휘발유차, 대중교통, 내 차를 나란히 |
| 그래서 사는 게 맞나 | **결론:** 신차비용, 보조금, 세금, 수명까지 더한 총 예상비용과 편도 시간. 누르면 세부 비용과 구간별 시간 |
| 갖고 싶은 차는 따로 있는데 | 그 차를 고르면 더 내는 돈(기회비용)을 같은 표에서 |

### 3.1 세 가지 결과

<ul>

<ol type="1">
<li>

**왕복가능 전기차:** 추천받은 전기차들(많아야 10대)이 지도와 막대 위를 함께 달립니다. 충전 없이 돌아오는 차 가운데 순위가 가장 높은 차를 권하고, 멈춘 차는 자리와 가까운 충전소를 보여 줍니다.

</li>
<li>

**한 달 유지비:** 전기차, 하이브리드, 휘발유차, 대중교통, 내 차의 한 달 비용을 비교합니다. 대중교통은 지하철·버스(카카오)이고, 카카오에 요금이 없거나 기차가 30분 넘게 빠른 길은 기차(TAGO)입니다.

</li>
<li>

**결론:** 보조금을 빼고 취득세를 더한 신차비용까지 더해, 한 대를 30만km 또는 15년(먼저 닿는 쪽)까지 탈 때의 총 예상비용으로 줄 세웁니다. 배터리가 해마다 2.3% 줄어(Geotab 조사 평균) 나중에 왕복하지 못하는 전기차는 권하지 않습니다. 하루 왕복이 3시간을 넘으면 이사도 고려하라고 알려 줍니다.

</li>
</ol>

**자동으로 넘기기:** 출발하면 세 화면이 차례로 저절로 넘어갑니다. "멈춤" 옆의 글과 탭에서 차오르는 밑줄이 몇 초 뒤 무엇이 나오는지 알려 주고, "멈춤"과 "건너뛰기"로 직접 조절합니다. 화면을 만지거나 내리면 읽는 중으로 보고 멈추며, 기기에서 움직임 줄이기를 켠 사람에게는 저절로 넘기지 않습니다(`main.js`의 `autoTick`).

**신차비용:** 109대의 가장 싼 트림, 중간 트림, 가장 비싼 트림을 [data/prices.json](data/prices.json)에 출처와 함께 적어 둔 값이고, 기타 정보에서 고릅니다(기본은 중간 트림, 옵션값을 직접 넣을 수도 있습니다). 이 가운데 36대는 예비로 적어 둔 차이고, GenRank 순위가 10위 안에 들면 자동으로 비교에 나옵니다. 취득세와 자동차세를 더하고, 전기차가 돌아오는지는 고른 트림의 겨울 거리로 다시 봅니다. 옵션, 탁송료, 공채, 보험, 정비·수리비는 제외했습니다.

</ul>

### 3.2 가성비에서 가심비까지

<ul>

차를 가성비로만 고르지는 않습니다. 총 예상비용이 가장 적은 차를 알려 주는 것보다, **갖고 싶은 차를 고르면 얼마를 더 내는지(기회비용)를 금액으로 견주는 것**에 더 큰 의미를 두었습니다.

예를 들어 서울 강동구 천호동 → 홍천군청을 월 19일 다니면(2026-12-27 계산, 7.4년):

| 차<img width="227" height="1"> | 총 예상비용<img width="191" height="1"> | 캐스퍼 일렉트릭보다<img width="117" height="1"> |
|:--|:--|:--|
| 캐스퍼 일렉트릭 | 6,208만 원 | 기준 |
| EV3 | 7,901만 원 | +1,693만 원, 한 달 약 19만 원 |
| 모델 Y | 1억 253만 원 | +4,045만 원, 한 달 약 45만 원 |

모델 Y를 타고 싶다면, 한 달 약 45만 원을 더 낼 만한지 스스로 판단하면 됩니다. 차바꾸까는 **신차 후보끼리 총 예상비용을 비교해 사용자의 합리적인 판단을 돕습니다.** 결론 표에서 총 예상비용을 누르면 구매비용과 유지비용으로 풀어 보여 줍니다. 결론 표에는 차와 대중교통의 예상 편도 시간도 나란히 있고, 시간을 누르면 요일별 예상 시간과 버스·기차의 타는 구간, 한 달에 길에서 쓰는 시간까지 풀어 보여 줍니다.

</ul>

### 3.3 결과를 본 다음

<ul>

차는 하루에 정하지 않습니다. 이사 갈 집을 보러 다니고, 가족과 의논하고, 그 사이 순위도 매주 바뀝니다. 그래서 결론 다음에 할 일을 같은 화면에서 이어서 합니다.

<img src="docs/next.png" width="720" alt="결과에서 이어서 하는 일, 휴대폰 화면 세 장(390×844). 1 전기차가 멈추면: 레이 EV가 멈춘 곳에서 가까운 충전소 세 곳과 거리. 2 대중교통이 빠르면: 신림역에서 강남역까지 요일별 차 시간과 지하철 2호선 18분. 3 이사할 집이 여럿이면: 지난 결과에 저장한 두 집의 결론">

| 이럴 때 | 화면에서 이어서 하는 일 | 코드 |
|:--|:--|:--|
| 마음에 둔 전기차가 멈춤 | "충전소"로 멈춘 곳에서 가까운 충전소를 찾고, 기타 정보의 "직장에서도 충전"을 켜 다시 계산 | `main.js`의 `#dlg` |
| 대중교통이나 기차가 나음 | 시간을 눌러 요일별 예상 시간과 타는 구간을 봄 | `main.js`의 `#calc` |
| 이사 갈 집이 여러 곳 | "결과 저장"으로 집마다 남기고 "지난 결과"에서 견줌 | `main.js`의 `#keep` |
| 가족과 의논 | "그림 복사", "표 복사"로 결론을 메신저나 표 계산 프로그램에 붙여 넣음 | `src/copy.js` |
| 아직 정하지 못함 | 첫 화면의 "월요일 아침 알림 받기"나 결과의 "내 길 저장·알림"으로 월요일 캘린더 알림을 넣음 | `src/alarm.js`, `main.js`의 `bell`, `#save` |
| 며칠 뒤 다시 열었을 때 | 첫 화면의 "지난번 내 답"이 저장한 뒤 바뀐 추천 순위와 기름값을 보여 줌. 처음 온 사람은 지난주 순위로 계산한 예시 두 개를 봄 | `src/last.js` |

**사용자가 다시 앱을 확인하는 시점:** 순위가 새로 나오는 매주 월요일입니다. 첫 화면에 이번 주에 바뀐 순위가 나옵니다. "내 길 저장·알림"을 누르면 다음에 열 때 바뀐 순위를 알려 주고, 월요일 아침 알림을 캘린더에 넣을 수 있습니다. "결과 저장"을 누른 결과는 최근 10개까지 그 브라우저에만 남습니다.

</ul>

<br>

## 4. 데이터와 화면

GenRank.com의 추천 순위에서 시작해, 공공데이터와 교통 API로 내 출퇴근길에 맞춰 봅니다. API는 두 갈래로 들어옵니다. **순위처럼 매주 바뀌는 값**은 월요일에 받아 저장하고, **길처럼 사람마다 다른 값**은 집과 직장을 넣을 때마다 부릅니다.

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/api-dark.png"><img src="docs/api.png" width="848" alt="API 연결 그림. 매주 월요일에 GenRank.com API(AI 추천 순위, 질문 6개, AI 답), 공공데이터포털(전기차 인증 거리, 표시연비), 오피넷(전국 평균 기름값)을 build_data.py가 받아 cars.json으로 만들고 검사 뒤 자동 배포함. 집과 직장을 넣을 때마다 앱 서버가 카카오(장소, 길·통행료, 시간, 대중교통, 충전소), 공공데이터포털 TAGO 열차, Open-Meteo(출근날 최저 기온)를 부름. 두 갈래가 합쳐져 1. 왕복가능 전기차, 2. 한 달 유지비, 3. 결론이 되고, 신차·타던 차·대중교통·이사 가운데 사용자가 결정함"></picture>

### 4.1 GenRank.com 연결

<ul>

```
GenRank.com API v2 → scripts/build_data.py → cars.json → 화면의 순위·질문·AI 답
→ 누르면 GenRank.com의 그 차·분류·질문 페이지
```

순위, 질문, AI 답은 코드에 적어 두지 않고 모두 API 응답에서 만듭니다. [scripts/build_data.py](scripts/build_data.py)가 [fetch_genrank.py](scripts/fetch_genrank.py)의 `get()`으로 받아 `app/frontend/src/data/cars.json`을 만들고, 첫 HTML(`src/render.js`의 `shell`)과 화면(`src/main.js`의 `import data`)이 이 파일을 읽습니다.

<table>
<tr><th align="left" width="275">부르는 경로</th><th align="left" width="190">화면에서 쓰는 곳<br>(<code>cars.json</code>의 값)</th><th align="left" width="75">누르면 가는<br>페이지</th><th align="left" width="315">링크 예시</th></tr>
<tr><td><code>GET /api/v2/categories/{key}/rankings</code></td><td>집에서 직장까지 왕복시켜 어디서 멈추는지 볼 전기차(<code>cars</code>), 유지비와 결론에서 견줄 승용차·SUV(<code>fuel</code>), 지난주 순위, 측정 주(<code>week</code>)</td><td>차 <code>/e/</code><br>분류 <code>/c/</code></td><td>현대 캐스퍼 일렉트릭<br><a href="https://www.genrank.com/ko-kr/e/현대-캐스퍼-일렉트릭">https://www.genrank.com/ko-kr/e/<wbr>현대-<wbr>캐스퍼-<wbr>일렉트릭</a><br>기아 EV3<br><a href="https://www.genrank.com/ko-kr/e/기아-ev3">https://www.genrank.com/ko-kr/e/<wbr>기아-ev3</a><br>전기차 순위<br><a href="https://www.genrank.com/ko-kr/c/products-vehicles-ev">https://www.genrank.com/ko-kr/c/<wbr>products-<wbr>vehicles-ev</a><br>승용차 순위<br><a href="https://www.genrank.com/ko-kr/c/products-vehicles-cars">https://www.genrank.com/ko-kr/c/<wbr>products-<wbr>vehicles-<wbr>cars</a><br>SUV 순위<br><a href="https://www.genrank.com/ko-kr/c/products-vehicles-suvs">https://www.genrank.com/ko-kr/c/<wbr>products-<wbr>vehicles-<wbr>suvs</a></td></tr>
<tr><td><code>GET /api/v2/categories/{key}/questions</code></td><td>"어떤 AI 추천 순위로 볼까요"의 질문 6개(<code>questions</code>)</td><td>질문 <code>/q/</code></td><td>"장거리 주행에 좋은 전기차는?"<br><a href="https://www.genrank.com/ko-kr/q/electric-cars-long-distance-driving-ko">https://www.genrank.com/ko-kr/q/<wbr>electric-<wbr>cars-<wbr>long-<wbr>distance-<wbr>driving-ko</a><br>"가성비 좋은 전기차는?"<br><a href="https://www.genrank.com/ko-kr/q/electric-cars-offer-value-money-ko">https://www.genrank.com/ko-kr/q/<wbr>electric-<wbr>cars-<wbr>offer-<wbr>value-<wbr>money-ko</a></td></tr>
<tr><td><code>GET /api/v2/questions/results</code></td><td>질문마다 어느 AI가 어떤 차를 추천했나(<code>questions</code>)</td><td>질문 <code>/q/</code></td><td>"요즘 살 만한 전기차 추천해 줘"<br><a href="https://www.genrank.com/ko-kr/q/vehicles-ev-best-general">https://www.genrank.com/ko-kr/q/<wbr>vehicles-<wbr>ev-<wbr>best-<wbr>general</a></td></tr>
<tr><td><code>GET /api/v2/questions/{slug}/results</code></td><td>최근 5주의 답으로 만든 이번 주와 지난주의 질문별 순위(<code>lists</code>), "겨울 거리를 알려 준 AI 답 0건"(<code>told</code>)</td><td>질문 <code>/q/</code></td><td>"도심용 소형 전기차 추천해 줘"<br><a href="https://www.genrank.com/ko-kr/q/vehicles-ev-best-general-4">https://www.genrank.com/ko-kr/q/<wbr>vehicles-<wbr>ev-<wbr>best-<wbr>general-4</a></td></tr>
</table>

<details>
<summary>API를 부르는 코드</summary>

부르는 코드는 이렇습니다(`get()`에서 줄임). 키(`genrank_key`)는 내 컴퓨터에서는 `.env`, 매주 자동 갱신에서는 GitHub Secrets에 두고 브라우저로 보내지 않습니다.

```python
url = "https://www.genrank.com/api/v2/" + "categories/products-vehicles-ev/rankings" + "?language=ko&limit=100"
req = urllib.request.Request(url, headers={"Authorization": "Bearer " + env("genrank_key")})
```

</details>

키 받는 곳과 실행 명령은 [실행 방법](#51-실행-방법)에 있습니다.

</ul>

### 4.2 함께 쓴 자료

<ul>

GenRank.com 순위만으로는 내 길에서 어떤지 알 수 없어, 아래 API를 함께 부릅니다. 카카오 결과는 저장하지 않습니다.

| API | 부르는 경로와 코드 | 받는 값 | 차바꾸까에서 쓰는 곳 |
|:--|:--|:--|:--|
| 카카오 장소 검색 | `/v2/local/search/`<br>`api/search.js`, `api/chargers.js` | 집과 직장의 위치, 가까운 충전소 | 집·직장 칸, "충전소" |
| 카카오 길찾기 | `/v1/directions`<br>`api/commute.js` | 가는 길과 오는 길, 거리, 통행료 | 왕복 여부, 지도, 유지비 |
| 카카오 미래 길찾기 | `/v1/future/directions`<br>`api/rush.js` | 다가오는 월~금 8시·18시 출발 예상 시간 | 결론의 출퇴근 시간(평균) |
| 카카오 대중교통 | `/v2/routing/publictraffic`<br>`api/train.js` | 지하철·버스 요금, 시간, 타는 구간 | 대중교통과 비교 |
| TAGO 열차정보<br>(공공데이터포털) | `/1613000/TrainInfo/`<br>`api/train.js` | 열차 시간과 요금 | 기차와 비교 |
| Open-Meteo(CC BY 4.0) | `/v1/forecast`<br>`api/weather.js` | 출근날 최저 기온 | "출근날 기온"으로 본 왕복 여부 |
| 전기차 주행거리 인증정보<br>(공공데이터포털) | `/1480523/KencisEV/`<br>`fetch_public.py` | 상온·저온 인증 거리 | 겨울 왕복 여부 |
| 한국에너지공단 표시연비<br>(공공데이터포털) | `/B553530/CAREFF/`<br>`fetch_public.py` | 차마다 표시연비 | 한 달 유지비 |
| 오피넷 | `/api/avgAllPrice.do`<br>`build_data.py` | 전국 평균 기름값 | 한 달 유지비, 총 예상비용 |

</ul>

### 4.3 자동 갱신과 갱신 이력

<ul>

차바꾸까의 숫자는 한 번 넣고 끝나는 값이 아닙니다. 순위도, 기름값도, 길도 저절로 새로 받아 옵니다.

| 언제 | 새로 받는 것 | 어디서 | 바뀌는 화면 |
|:--|:--|:--|:--|
| **매주 월요일** | 추천 순위, 질문 6개, AI 답 | GenRank.com | 달리는 차, 이번 주 순위, 질문별 순위, "겨울 거리를 알려 준 답" 수 |
| | 휘발유 평균 가격 | 오피넷 | 한 달 유지비, 총 예상비용 |
| | 전기차 인증 거리, 표시연비 | 공공데이터포털 | 왕복 여부, 유지비 |
| **길을 계산할 때마다** | 길과 통행료, 출퇴근 시간, 대중교통, 충전소 | 카카오 | 지도, 편도 시간, 대중교통 비용 |
| | 열차 시간과 요금 | TAGO | 기차로 다닐 때의 비용과 시간 |
| | 출근날 최저 기온 | Open-Meteo | "출근날 기온"으로 본 왕복 여부 |

월요일에 받은 값은 다음 순서로 화면까지 갑니다. 검사나 빌드가 하나라도 실패하면 올리지 않으므로, 잘못된 값 대신 지난주 화면이 남습니다.

```
새로 받기 → cars.json과 공유 그림 다시 만들기 → 계산·오류 안내 검사 → 차·분류·질문 페이지 만들기와 빌드 → 바뀐 값만 커밋 → 자동 배포
```

순위가 바뀌면 추천 차, 찾은 사실의 숫자, 차·분류·질문 페이지의 제목까지 함께 바뀝니다. 신차비용과 300여 건 테스트는 직접 조사하고 센 값이라 저절로 바뀌지 않습니다.

**갱신 이력** (한국 시각, 2026-12-29까지)

| 날짜 | 갱신 항목<img width="130" height="1"> | 갱신 내용<img width="336" height="1"> | 커밋 |
|:--|:--|:--|:--|
| 12월 28일 08:48 | GenRank.com 추천 순위 | **측정 주 12-20 → 12-27**<br>(모델 Y 5→4위, 돌핀 4→5위) | [c99cd81](https://github.com/steve-yskim/genrank-2027/commit/c99cd81) |
| [12월 28일 15:40](https://github.com/steve-yskim/genrank-2027/actions/runs/52240710487) | 휘발유 평균 가격(오피넷) | 1,805.73원 → **1,805.46원** | [c7d93f1](https://github.com/steve-yskim/genrank-2027/commit/c7d93f1) |
| [12월 28일 22:17](https://github.com/steve-yskim/genrank-2027/actions/runs/52302289238) | 휘발유 평균 가격(오피넷) | 1,805.46원 → **1,805.22원** | [af7d6cd](https://github.com/steve-yskim/genrank-2027/commit/af7d6cd) |

08:48은 같은 스크립트를 직접 돌렸고, 뒤의 두 번은 깃허브에서 저절로 돌아 `github-actions[bot]`이 커밋했습니다. 예약이 정한 시각보다 늦게 돌 때가 있어 월요일에 세 번 예약하고, 아예 돌지 않을 때를 위한 타이머도 따로 두었습니다([설정](#53-자료-새로-받기와-배포)). 지금까지의 실행은 [깃허브 실행 기록](https://github.com/steve-yskim/genrank-2027/actions/workflows/weekly.yml)에서 볼 수 있습니다.

</ul>

### 4.4 화면 구성

<ul>

화면은 **넣는 곳**과 **답을 보는 곳** 둘입니다. 첫 화면에서 집과 직장을 넣으면 결과 화면으로 넘어가고, 자세한 숫자는 누를 때만 팝업으로 엽니다.

| 화면 | 위에서부터 놓인 것 |
|:--|:--|
| 첫 화면 | 집과 직장 칸, "결과 보기" → 지난번 내 답과 월요일 알림 → 이렇게 써보세요(예시 9곳) → 찾은 사실 다섯 가지. "기타 정보"는 집 칸 왼쪽, "지난 결과"는 오른쪽 위 단추(1201px부터는 양옆 책갈피)이고 누르면 서랍처럼 나옴 |
| 결과 1. 왕복가능 전기차 | 한 줄 답 → 지도 위를 달리는 차 → 차마다 어디까지 가는지 보여 주는 막대 |
| 결과 2. 한 달 유지비 | 한 줄 답 → 차, 내 차, 대중교통의 한 달 비용 |
| 결과 3. 결론 | 한 줄 답 → 출퇴근 시간과 추천 까닭 → 차 종류 고르기 → 총 예상비용 순위표 |
| 팝업 | 이번 주 AI 추천 순위, 겨울 거리, 충전소, 비용과 시간의 세부 계산, 계산 방법 |

**답이 먼저입니다.** 결과 세 화면은 모두 맨 위에 한 줄 답을 두고, 근거는 그 아래에 둡니다. 차가 왕복하는지는 표보다 먼저, 차가 길을 달리다 멈추는 그림으로 답합니다.

**색에는 뜻이 하나씩 있습니다.** 출퇴근길을 다루는 앱이라 고속도로 표지판에서 색을 가져왔습니다. 초록은 돌아오는 차와 권하는 답, 빨강은 멈춘 차에 써서 글을 읽기 전에도 구분됩니다. 내 차보다 더 드는 돈은 그보다 차분한 벽돌색으로 적습니다. 글꼴은 Pretendard입니다.

아래 그림은 서울 강동구 천호동 → 홍천군청을 넣은 결론 화면입니다.

<img src="docs/screens.png" width="816" alt="같은 결론 화면을 세 크기로 본 그림. a 휴대폰(폭 700px 이하), b 중간(701~1279px), c 웹(1280px 이상)">

| 크기 | 첫 화면 | 결과 화면 |
|:--|:--|:--|
| **a. 휴대폰**<br>700px 이하 | "기타 정보", 집, 직장이 한 줄, "결과 보기"는 그 아래 전체 너비 | 맨 위 한 줄에 집, 직장, "결과 보기". 나머지 조건은 왼쪽 "조건" 책갈피를 누르면 서랍으로 나옴. 답은 핵심 숫자 하나를 가장 크게, 덧붙인 말은 작고 흐리게. 내려도 탭이 따라오고, 자주 쓰는 단추 셋은 엄지가 닿는 맨 아래에 붙음. 순위표는 차마다 한 묶음 |
| **b. 중간**<br>701~1279px | "기타 정보", 집, 직장, "결과 보기"가 한 줄. 찾은 사실은 제목 옆에 핵심 숫자가 함께 보임 | 휴대폰과 같은 틀에서 칸과 글씨가 커짐. 순위, 편도 시간, 총 예상비용, 내 차와의 차이를 차마다 한 줄에서 견줌 |
| **c. 웹**<br>1280px 이상 | 순서는 중간과 같고 글자와 칸이 커짐 | 왼쪽에 넣는 칸, 오른쪽에 결과. 집이나 계절을 바꿔 바로 다시 견주고, 총 예상비용 순위 10줄이 한 화면에 들어옴 |

휴대폰은 집을 보러 간 자리나 발령 소식을 들은 회사에서도 바로 열어 보도록 맞췄습니다. 입력 글자는 16px, 첫 화면의 칸 높이는 46px입니다.

<details>
<summary>휴대폰과 중간 크기의 CSS 규칙</summary>

[phone.css](app/frontend/src/phone.css)에서 옮긴 규칙입니다(선언 일부, 색은 `style.css`).

```css
:root { --home: #16803f; --err: #c0261c; }  /* 돌아오는 차, 멈춘 차 */
@media (max-width:1200px) {
  #intro #n-f .place { min-height: 46px; }  /* 첫 화면의 집과 직장 */
}
@media (max-width:1279px) {
  .screen .sign.fold { grid-template-columns: minmax(0,1fr) minmax(0,1fr) 52px; }  /* 결과 화면 맨 위 한 줄 */
  .screen .sign:not(.fold) { position: fixed; inset: 0 auto 0 0; }  /* 왼쪽에서 나오는 조건 서랍 */
  .head .num b { font-size: 32px; }  /* 답에서 가장 큰 숫자 */
}
@media (max-width:700px) {
  #n-f .place textarea { font-size: 16px; }  /* 아이폰에서 확대되지 않는 크기 */
  .tabs { position: sticky; top: 0; }  /* 내려도 탭이 따라옴 */
  #after { position: fixed; inset: auto 0 0; }  /* 엄지가 닿는 아래 단추 줄 */
  .tabs #next { position: fixed; left: 16px; min-height: 44px; }
}
```

</details>

<details>
<summary>첫 화면의 자리와 글자 크기(390×844)</summary>

390×844의 첫 화면에서 위에서 아래로 이 순서입니다. 집을 보러 간 자리에서 한 손으로 넣도록, 답을 얻는 데 필요한 것부터 놓았습니다.

| 위에서 | 보이는 것 | 글자와 색 |
|:--|:--|:--|
| 66~124px | 제목 "GenRank.com AI 추천 1위 그 차, 내 출근길에서도 1위일까?" | 25px, 굵기 800, 먹색 `#1a1f1c` |
| 172~192px | "출퇴근 집과 직장 위치만 넣어보세요" | 14px, 굵기 700, 먹색 |
| 200~246px | "기타 정보 (선택)" 단추, 집 칸, 직장 칸, 나란히 | 칸의 글자 16px, 굵기 600, 옅은 회색 테두리 |
| 254~302px | "결과 보기" | 17px, 굵기 700, 흰 글자에 초록 `#16803f`. 색을 채운 단추는 이것 하나 |
| 326~563px | "지난번 내 답", "이번 주 값으로 다시 계산", "월요일 아침 알림 받기" | 결론 19px, 나머지 12~14px |
| 574~622px | "이렇게 써보세요", 출근길 예시 9곳 | 16px, 접어 둠 |
| 622px부터 | 찾은 사실 다섯 가지(누르면 펼침) | 16px, 어두운 바탕 `#1f2623`에 흰 글자 |

320×568부터 430×932까지 일곱 크기에서 옆으로 넘침은 0px이고, 어느 크기에서나 "결과 보기"까지 내리지 않고 보입니다. 맨 아래 단추 셋은 390×844에서 792~836px에 있습니다. 크롬에서 크기를 맞춰 잰 값이며, 기록은 [docs/phone.md](docs/phone.md)에 있습니다.

</details>

</ul>

### 4.5 주소마다 다른 제목과 공유 그림

<ul>

첫 화면, 차 24대, 분류 3개, 질문 6개로 모두 34개이고, 값은 `cars.json`에서 만들어 순위나 인증 거리가 바뀌면 함께 바뀝니다. 배포된 HTML에서 옮겼습니다(2026-12-29).

| 주소 | `<title>` | `og:image` |
|:--|:--|:--|
| [https://genrank-2027.vercel.app/car/ev4/](https://genrank-2027.vercel.app/car/ev4/) | EV4 겨울 주행거리 291~440km, 출퇴근 왕복 되나 | [https://genrank-2027.vercel.app/og/<wbr>ev4.png](https://genrank-2027.vercel.app/og/ev4.png) |
| [https://genrank-2027.vercel.app/c/ev/](https://genrank-2027.vercel.app/c/ev/) | AI 추천 전기차, 출퇴근 거리별 총 예상비용 | [https://genrank-2027.vercel.app/og/<wbr>c-<wbr>ev.png](https://genrank-2027.vercel.app/og/c-ev.png) |
| [https://genrank-2027.vercel.app/q/<wbr>electric-<wbr>cars-<wbr>long-<wbr>distance-<wbr>driving-ko/](https://genrank-2027.vercel.app/q/electric-cars-long-distance-driving-ko/) | “장거리 주행에 좋은 전기차는?” AI 추천 차의 겨울 거리 | [https://genrank-2027.vercel.app/og/<wbr>electric-<wbr>cars-<wbr>long-<wbr>distance-<wbr>driving-<wbr>ko.png](https://genrank-2027.vercel.app/og/electric-cars-long-distance-driving-ko.png) |

</ul>

### 4.6 결과가 비거나 늦거나 실패할 때

<ul>

길 찾기가 늦거나 끊겨도 빈 화면으로 두지 않고, 까닭과 다음에 할 일을 알려 줍니다. 자주 만나는 네 가지는 "계산 방법"의 "안 될 때 등" 탭에서 미리 볼 수 있고, 첫 HTML에도 들어 있습니다(`render.js`의 `fails`). 글과 띄우는 함수는 [messages.js](app/frontend/src/messages.js)에 모았습니다.

`showEmpty()`가 빈 칸을, `showFinding()`과 `tellSlow()`가 4초 넘는 지연을, `showError()`가 끊김과 API 오류를, `rest()`가 한도를 화면에 알립니다. 따옴표 안은 화면에 뜨는 글 그대로입니다. 빈 칸, 없는 장소, 끊김, 시간 초과, 한도, 느린 응답, 충전소 실패는 [messages.test.js](app/frontend/test/messages.test.js)가 일부러 일으켜 안내가 뜨는지 검사하고, 매주 자동 갱신 때도 돌립니다.

![빈 칸, 없는 장소, 느린 응답, 끊긴 연결, API 한도일 때의 화면](docs/states.png)

| 상황 | 화면에 뜨는 글 | 띄우는 코드 |
|:--|:--|:--|
| 집이나 직장이 비어 있음 | "집과 직장이 비어 있어 계산할 수 없습니다" 그리고 빈 칸으로 옮겨 감 | `showEmpty()` |
| 장소를 찾지 못함 | "찾는 곳이 없습니다. 동네나 역 이름으로 넣어 보세요." | `needPlace()` → `showError()` |
| 충전 없이 돌아오는 차가 없음 | "10대 모두 충전 없이는 못 돌아옵니다" 그리고 결론에서 기타 정보의 "직장에서도 충전"을 켜 보라고 권함 | `MSG.noCar` |
| 4초가 넘게 걸림 | "4초가 넘었습니다. 연결이 느린 것 같아요." | `showFinding()` → `tellSlow()` |
| 연결이 끊김 | "인터넷 연결을 확인하고 출발을 다시 눌러 주세요."(폭 1279px 이하에서는 단추 이름을 따라 "결과 보기를 다시 눌러 주세요") | `call()` → `showError()` |
| 길찾기 API가 9초 안에 답하지 않음 | "길찾기가 9초 안에 답하지 않았습니다. 출발을 다시 눌러 주세요." | `call()` → `showError()` |
| 길찾기 API가 그 밖의 오류를 돌려줌 | "길을 읽지 못했습니다. 출발을 다시 눌러 주세요." | `call()` → `showError()` |
| API 한도에 닿음 | "API 한도에 도달했습니다"와 남은 시간. 다 지나면 "다시 시도" 단추가 켜짐 | `rest()` |
| 대중교통 요금만 읽지 못함 | "대중교통 요금을 읽지 못해 제외했습니다." 나머지 결과는 그대로 둠 | `transitNote()`, `endNote()` |
| 요금을 알 수 있는 기차나 버스가 없음 | 결론 표 아래에 "이 길에서 요금을 알 수 있는 기차나 버스를 찾지 못해 대중교통은 제외했습니다. 시외버스는 따로 확인해 주세요."(차로 25km 이하인 길에서는 앞 문장만) | `transitNote()`, `endNote()` |
| 대중교통이 차보다 두 배 넘게 걸림 | 결론 표 아래에 "대중교통은 편도 130분으로 차의 두 배가 넘어 제외했습니다."(분은 길마다 다름) | `endNote()` |
| 충전소를 읽지 못함 | "충전소를 읽지 못했습니다. 닫고 다시 눌러 주세요." | `showChargers()` |
| GenRank.com 새 측정을 9일 넘게 받지 못함 | "새 측정을 아직 받지 못해 2026-12-27 순위를 보여 줍니다." | `oldWeek()` |

</ul>

<br>

## 5. 앱 실행 방법

### 5.1 실행 방법

<ul>

필요한 것은 Node 22 이상입니다. 자료를 새로 받을 때만 Python 3.10 이상이, 공유 그림을 다시 만들 때만 Pillow가 더 필요합니다.

**1. 키 없이 화면 띄우기.** 이번 주 순위와 계산에 쓰는 값은 저장소의 `cars.json`에 들어 있어, 받자마자 실행됩니다.

```bash
git clone https://github.com/steve-yskim/genrank-2027.git
cd genrank-2027/app/frontend
npm install
npm run dev                     # http://localhost:5173
npm test                        # 계산과 오류 안내 검사
npm run build                   # dist/에 배포할 화면을 만든다
```

첫 화면, 이번 주 순위, 차·분류·질문 페이지가 그대로 열립니다. 내 출퇴근길을 계산하려면 아래 키가 필요합니다.

**2. 키 넣고 내 길 계산하기.** 저장소 맨 위에서 `cp .env.example .env`를 하고 채웁니다. `.env`는 커밋되지 않고, 키는 서버 함수와 스크립트에서만 읽습니다.

| `.env`에 적는 이름 | 쓰는 곳 | 받는 곳 |
|:--|:--|:--|
| `KAKAO_REST_KEY` | 장소 검색, 길찾기, 대중교통 | [Kakao Developers](https://developers.kakao.com)에서 앱을 만들고 REST API 키 |
| `DATA_GO_KR_KEY` | 열차 시간, 전기차 인증 거리, 표시연비 | [공공데이터포털](https://www.data.go.kr)에서 TAGO 열차정보, 전기차 주행거리 인증정보, 한국에너지공단 표시연비 활용 신청 |
| `genrank_key` | 추천 순위, 질문, AI 답(자료를 새로 받을 때만) | [GenRank.com](https://www.genrank.com/ko-kr/) API 키 |
| `OPINET_KEY` | 전국 평균 기름값(자료를 새로 받을 때만) | [오피넷](https://www.opinet.co.kr) 유가정보 API |

앞의 두 개만 있으면 길 계산까지 됩니다. 키를 넣은 뒤에는 `npm run dev`를 다시 켭니다.

**3. 이번 주 자료 새로 받기.** 키 네 개가 모두 필요합니다. 저장소 맨 위에서 실행합니다.

```bash
FRESH=1 python scripts/build_data.py     # 새로 받아 cars.json을 다시 만든다
pip install pillow && python scripts/build_og.py   # 공유 그림
```

</ul>

### 5.2 구조

<ul>

화면이 부르는 앱 서버의 경로는 일곱 개이고 모두 `POST`입니다([app/frontend/api/](app/frontend/api/)): `/api/search` 장소, `/api/commute` 길, `/api/rush` 출퇴근 시간대, `/api/train` 열차, `/api/chargers` 충전소, `/api/regions` 지나는 지역, `/api/weather` 최저 기온. `GET /api/refresh`는 Vercel 타이머만 부르며, 월요일 아침 순위 갱신을 켭니다.

- `app/frontend/src/logic.js` 멈추는 자리와 비용 계산. `app/frontend/test/`에서 계산과 오류 안내를 검사

- `app/frontend/public/fonts` GenRank.com 이름에 쓰는 글꼴 Newsreader(SIL OFL 1.1, 열 글자만 담음)와 라이선스

- `app/frontend/src/messages.js` 비거나, 늦거나, 실패했을 때의 글과 그 글을 띄우는 함수

- `app/frontend/src/phone.css` 휴대폰과 중간 크기 규칙, `app/frontend/src/style.css` 나머지 화면

- `app/frontend/src/render.js` 첫 HTML에 넣는 글(`index.html`의 이름 붙은 자리에 빌드할 때 들어감), `app/frontend/src/main.js` 화면 동작

- `app/frontend/pages.mjs` 차마다(`/car/…/`), 분류마다(`/c/…/`), 질문마다(`/q/…/`) 페이지와 `sitemap.xml`을 만듭니다. `npm run dev`와 `npm run build` 앞에 저절로 돕니다

- `app/frontend/api/` 키를 쓰는 서버 함수. 개발 서버가 같은 파일을 실행합니다

</ul>

### 5.3 자료 새로 받기와 배포

<ul>

`build_data.py`는 `data/raw/`에 받아 둔 응답을 다시 씁니다. 새로 받으려면 `FRESH=1`을 붙입니다. 공유 그림은 `python scripts/build_og.py`로 만들며 Pillow가 필요합니다.

`.github/workflows/weekly.yml`이 월요일 06:17(한국 시각)에 순위와 공공데이터를 새로 받아 커밋합니다. 깃허브 예약이 늦거나 빠질 때를 대비해 09:17과 13:17에 한 번씩 더 받고, 바뀐 값이 없으면 커밋하지 않습니다. 깃허브 예약이 아예 돌지 않을 때를 위해 Vercel 타이머([vercel.json](app/frontend/vercel.json)의 `crons`)도 월요일 6시대에 [api/refresh.js](app/frontend/api/refresh.js)를 불러 같은 작업을 켭니다. Vercel 환경 변수 `CRON_SECRET`과 `GITHUB_REFRESH_TOKEN`(이 저장소의 Actions 쓰기만)을 넣어야 돕니다. 저장소 비밀 값 `GENRANK_KEY`, `DATA_GO_KR_KEY`, `OPINET_KEY`가 필요합니다. 검사나 빌드가 실패하면 올리지 않아 지난주 화면이 남고, 9일이 넘은 순위에는 화면에 날짜를 알립니다.

Vercel에서 루트를 `app/frontend`로 두고 환경 변수 `KAKAO_REST_KEY`, `DATA_GO_KR_KEY`를 넣습니다. 주소를 따로 쓰면 `SITE_URL`에 적습니다. 검색용 주소와 공유 그림 주소에 쓰입니다.

질문별 순위는 질문의 AI 답에 GenRank 방법론의 점수 식을 적용한 값입니다. 질문 6개를 더하면 종합 순위 앞 30개의 점수와 같은지 만들 때마다 확인합니다.

</ul>

### 5.4 기능별 코드 위치 참고

<ul>

| 무엇 | 화면과 코드 |
|:--|:--|
| 데이터 옆의 GenRank.com 링크 | 첫 화면의 "AI 1위"와 왕복 목록은 차마다, 유지비와 결론 표는 순위마다, 질문은 질문마다 링크가 있습니다. [render.js](app/frontend/src/render.js)의 `ranked`, `link`, `lane`, `source`, [main.js](app/frontend/src/main.js)의 `rankUrl` |
| 측정 주와 매주 자동 갱신 | 순위 옆에 "측정 주". [weekly.yml](.github/workflows/weekly.yml)이 월요일 06:17에 새 응답을 받아 검사하고 올립니다. 받은 응답은 `data/raw/`에 두고 다시 씁니다. [갱신 이력](#43-자동-갱신과-갱신-이력) |
| 차, 분류, 질문마다 따로 열리는 주소 | 분류 3개 [https://genrank-2027.vercel.app/c/ev/](https://genrank-2027.vercel.app/c/ev/), [https://genrank-2027.vercel.app/c/<wbr>cars/](https://genrank-2027.vercel.app/c/cars/), [https://genrank-2027.vercel.app/c/<wbr>suvs/](https://genrank-2027.vercel.app/c/suvs/)(순위 옆에 왕복 거리별 총 예상비용), 차 24대 [https://genrank-2027.vercel.app/car/<wbr>casper-<wbr>electric/](https://genrank-2027.vercel.app/car/casper-electric/), 질문 6개 [https://genrank-2027.vercel.app/q/<wbr>electric-<wbr>cars-<wbr>long-<wbr>distance-<wbr>driving-ko/](https://genrank-2027.vercel.app/q/electric-cars-long-distance-driving-ko/). 제목, 설명, 공유 그림이 저마다 다릅니다([예](#45-주소마다-다른-제목과-공유-그림)). [pages.mjs](app/frontend/pages.mjs)의 `page()`, <https://genrank-2027.vercel.app/sitemap.xml> |
| 빈 결과, 느림, 오류를 화면에서 알림 | **빈 결과:** "찾는 곳이 없습니다. 동네나 역 이름으로 넣어 보세요.", "10대 모두 충전 없이는 못 돌아옵니다"(대수는 길마다 다름). **느림:** "4초가 넘었습니다. 연결이 느린 것 같아요." **오류:** "길을 읽지 못했습니다. 출발을 다시 눌러 주세요." 글은 [messages.js](app/frontend/src/messages.js)의 `MSG`에 있고, 느림과 오류는 `tellSlow()`와 `call()`이 알립니다. [상황 열세 가지와 화면 그림](#46-결과가-비거나-늦거나-실패할-때) |
| 결과를 본 다음 할 일 | [결과를 본 다음](#33-결과를-본-다음)의 표 |
| 함께 엮은 데이터 | 전기차 인증 주행거리, 표시연비, 열차 시간, 기름값, 길찾기, 대중교통, 최저 기온 |

</ul>
