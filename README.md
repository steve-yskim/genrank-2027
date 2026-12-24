# AI가 추천한 전기차, 나의 출근길에도 맞을까?

집과 직장을 넣으면 AI가 추천한 전기차 10대가 내 출퇴근길을 함께 달립니다. 겨울 인증 거리로 어디서 멈추는지, 한 달에 얼마가 드는지, 기차가 더 싼지 보여 줍니다.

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

## 쓴 GenRank.com API

- `GET /api/v2/categories/{key}/rankings`: 전기차, 승용차, SUV 순위
- `GET /api/v2/categories/{key}/questions`: 전기차 질문 목록
- `GET /api/v2/questions/results`: 질문 6개에 AI 6곳이 한 답

## 함께 쓴 자료

전기차 주행거리 인증정보, 한국에너지공단 표시연비, TAGO 열차정보(공공데이터포털), 오피넷 평균 기름값, 카카오 장소 검색·길찾기·대중교통. 카카오 결과는 저장하지 않습니다.

## 구조

- `app/frontend/src/logic.js` 멈추는 자리와 비용 계산, `app/frontend/test/`에서 검사
- `app/frontend/src/render.js` 첫 HTML에 넣는 글, `app/frontend/src/main.js` 화면 동작
- `app/frontend/pages.mjs` 차마다(`/car/…/`), 질문마다(`/q/…/`) 페이지와 `sitemap.xml`을 만듭니다. `npm run dev`와 `npm run build` 앞에 저절로 돕니다
- `app/frontend/api/` 키를 쓰는 서버 함수. 개발 서버가 같은 파일을 실행합니다
