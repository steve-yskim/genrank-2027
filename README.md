# AI가 추천한 전기차, 나의 출근길에도 맞을까?

집과 직장을 넣으면 AI가 추천한 전기차들이(많아야 10대) 내 출퇴근길을 함께 달립니다. 겨울 인증 거리로 어디서 멈추는지, 한 달에 얼마가 드는지, 기차가 더 싼지 보여 줍니다.

- **찾은 사실:** AI 종합 추천 1위 캐스퍼 일렉트릭은 겨울 인증 거리로는 종합 추천 10대 가운데 9등입니다(2026-12-20 측정). 추천 순위와 겨울 거리 순서를 첫 화면에서 선으로 이어 보여 주며, 매주 새 순위로 다시 계산합니다.
- **결론과 다음 할 일:** 도착하면 "이 길에는 EV3"처럼 한 대를 권하고(왕복하고 30km 넘게 남는 차만), 종합 1위 차가 같은 길에서 어떻게 되는지도 알려 줍니다. 이어서 한 달 비용이나 멈춘 곳의 충전소로 이어집니다.
- **다시 열 때:** "내 길 저장·알림"을 누르면 다음에 열 때 바뀐 순위를 알려 주고, 다음 평일 최저 기온으로 달립니다. 매주 월요일 아침 알림을 구글 캘린더나 아이폰 캘린더에 넣을 수 있습니다. 저장한 길은 그 브라우저에만 있습니다.

| 휴대폰 첫 화면 | 휴대폰 도착 화면 |
|---|---|
| ![출발 전: 추천 순위와 겨울 거리 순서를 이은 그림](docs/mobile-1.png) | ![도착: 권하는 차, 지도, 차마다 멈춘 곳](docs/mobile-2.png) |

![컴퓨터 화면](docs/desktop.png)

## 화면을 이렇게 만들었다

- **모양:** 고속도로 표지판의 초록과 흰 글씨를 씁니다. 돌아온 차는 초록 막대, 멈춘 자리는 검은 표시입니다. 카드와 아이콘 없이 길 하나와 막대로 보여 줍니다.
- **휴대폰(폭 700px 이하):** 집과 직장이 맨 위에 있고, 출발하면 결과로 바로 내려갑니다. 권하는 차, 지도, 차 목록 순서로 나오며 자주 쓰는 버튼 두 개는 화면 아래에 붙습니다.
- **확인한 것:** 폭 360px과 390px에서 가로로 넘치지 않고, 차가 도착할 때 화면이 밀리지 않습니다. 1366×650 노트북에서는 스크롤 없이 한 화면에 들어옵니다.
- **스타일:** `app/frontend/src/style.css` 한 파일입니다. 색은 맨 위에, 휴대폰 배치는 맨 아래에 있습니다.

## 실행

저장소 맨 위 `.env.example`을 `.env`로 복사해 키 4개를 채웁니다. 키는 서버 쪽에서만 읽습니다.

```
python scripts/build_data.py    # 저장소 맨 위에서. 순위·인증 거리·연비·기름값을 cars.json으로 만든다
cd app/frontend
npm install
npm run dev                     # http://localhost:5173
npm test
```

`build_data.py`는 `data/raw/`에 받아 둔 응답을 다시 씁니다. 새로 받으려면 `FRESH=1`을 붙입니다. 공유 그림은 `python scripts/build_og.py`로 만들며 Pillow가 필요합니다.

## 매주 자동 갱신

`.github/workflows/weekly.yml`이 월요일 06:00(한국 시각)에 순위와 공공데이터를 새로 받아 커밋합니다. 저장소 비밀 값 `GENRANK_KEY`, `DATA_GO_KR_KEY`, `OPINET_KEY`가 필요합니다. 검사나 빌드가 실패하면 올리지 않아 지난주 화면이 남고, 9일이 넘은 순위에는 화면에 날짜를 알립니다.

## 배포

Vercel에서 루트를 `app/frontend`로 두고 환경 변수 `KAKAO_REST_KEY`, `DATA_GO_KR_KEY`를 넣습니다. 주소를 따로 쓰면 `SITE_URL`에 적습니다. 검색용 주소와 공유 그림 주소에 쓰입니다.

## GenRank.com 데이터가 화면에 나오기까지

순위, 질문, AI 답은 코드에 적어 두지 않고 모두 API 응답에서 만듭니다.

1. `scripts/build_data.py`가 `scripts/fetch_genrank.py`의 `get()`으로 아래 API를 부르고 응답을 `data/raw/`에 저장합니다.
2. 순위의 차 이름에 인증 거리와 연비를 붙여 `app/frontend/src/data/cars.json`을 만듭니다. 측정 주도 응답의 `week_start` 값입니다.
3. 첫 HTML과 화면은 이 파일만 읽습니다. 차 옆 순위와 첫 화면 비교 그림의 차 이름을 누르면 GenRank.com의 그 차 페이지가, 질문 이름을 누르면 그 질문 페이지가 열립니다.

질문별 순위는 질문의 AI 답에 GenRank 방법론의 점수 식을 적용한 값입니다. 질문 6개를 더하면 종합 순위 앞 30개의 점수와 같은지 만들 때마다 확인합니다.

## 쓴 GenRank.com API

- `GET /api/v2/categories/{key}/rankings`: 전기차, 승용차, SUV 순위와 지난주 순위(`previous_rank`)
- `GET /api/v2/categories/{key}/questions`: 전기차 질문 목록
- `GET /api/v2/questions/results`: 질문 6개에 AI 6곳이 한 답
- `GET /api/v2/questions/{slug}/results`: 질문마다 최근 5주의 답. 이번 주와 지난주의 질문별 순위

## 함께 쓴 자료

전기차 주행거리 인증정보, 한국에너지공단 표시연비, TAGO 열차정보(공공데이터포털), 오피넷 평균 기름값, 카카오 장소 검색·길찾기·대중교통, Open-Meteo 최저 기온(CC BY 4.0). 카카오 결과는 저장하지 않습니다.

## 구조

- `app/frontend/src/logic.js` 멈추는 자리와 비용 계산, `app/frontend/test/`에서 검사
- `app/frontend/src/render.js` 첫 HTML에 넣는 글, `app/frontend/src/main.js` 화면 동작
- `app/frontend/pages.mjs` 차마다(`/car/…/`), 질문마다(`/q/…/`) 페이지와 `sitemap.xml`을 만듭니다. `npm run dev`와 `npm run build` 앞에 저절로 돕니다
- `app/frontend/api/` 키를 쓰는 서버 함수. 개발 서버가 같은 파일을 실행합니다
