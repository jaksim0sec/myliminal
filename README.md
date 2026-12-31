# 내 공간

각자 자기 3D 공간을 꾸미고 링크로 나누는 웹앱. 가입 없이 주소(`/name`)로 쓰고, 만든 기기는 쿠키로 로그인돼 있다. 다른 기기에서는 열쇠로 들어온다.
화면은 WebGL2로 그린다. 현재 공개판은 Vercel과 Supabase를 사용한다. 아래 Cloudflare 설정은 원본 호환과 로컬 테스트용이다.

## 운영판

- https://myliminal.vercel.app/ · 사용법과 공개 범위는 /help
- Vercel myliminal → api/index.js → lightProjects의 myliminal Edge Function → myliminal 스키마. 표준 JWT 대신 서버 간 비밀키를 검증한다. 브라우저에는 DB 연결 문자열과 서비스 키를 제공하지 않는다.
- supabase/setup.sql은 새 DB에서만 트랜잭션 안에 한 번 적용한다. 현재 프로젝트는 이미 적용됐다. 기존 운영 테이블을 초기화하지 않는다.
- Vercel Production에 EDGE_SECRET, CRON_SECRET, VAPID_PUBLIC, VAPID_PRIVATE가 설정돼 있다. supabase/edge.sha256은 검증용 해시다. 서버 간 키를 교체할 때만 새 키의 SHA-256 소문자 16진수 값을 파일에 반영한다.
- 카카오 개발자 앱에 https://myliminal.vercel.app 을 JavaScript SDK 도메인 및 웹 사이트 도메인으로 등록하고 Vercel Production에 KAKAO_JS_KEY를 설정한 뒤 재배포하면 카카오 전용 공유가 켜진다. 일반 공유창에서 앱을 직접 선택하는 경로도 있다. 인스타그램 스토리 편집기를 강제 실행하지 않는다.
- 신고 검토는 Supabase의 myliminal.reports 또는 별도로 ADMIN_KEY를 설정한 관리 API에서 한다. 자동 편지 필터는 운영판에서 비활성화돼 있다.
- 공개 여부는 검색 노출만 제어한다. 주소로 방문하는 사람은 공간을 볼 수 있다.
- 개인정보 처리방침은 /privacy (`worker/help.js`). Vercel Production에 `OPERATOR`(보호책임자 이름), `CONTACT`(이메일), `DB_REGION`(Supabase 지역, 예: 서울)을 넣으면 그대로 표시된다. `CONTACT`가 없으면 "준비 중"으로 나오므로 배포 전에 넣는다. 저장하는 것을 바꾸면 이 글도 같이 고친다. 법률 검토를 받은 글은 아니다.
- 로그인 쿠키는 `EDGE_SECRET`으로 서명한다. 이 값을 바꾸면 모든 사람이 로그아웃되고, 열쇠를 저장해 두지 않은 사람은 자기 공간에 다시 들어올 수 없다. 꼭 바꿔야 할 때는 먼저 알리고 열쇠를 저장하게 한다.
- Google Search Console, 네이버 서치어드바이저 소유권 확인 후 /sitemap.xml을 제출할 수 있다. 노출은 검색엔진이 결정한다.

## 운영판 재배포

Node 24에서 npm ci 후 npm run release:build를 실행한다. dist/release/vercel이 정적 파일과 서버 함수 배포 루트다. 기존 Vercel 프로젝트 myliminal을 연결하고 이 디렉터리에서 vercel --prod를 실행한다. 직전 버전의 지문 파일을 잠시 함께 두면 교체 중 열린 페이지도 계속 동작한다. dist/release에서 supabase functions deploy myliminal --project-ref xpqjjfcyiirospxzykqd 를 실행한다. 코드가 바뀐 경우 두 배포를 함께 갱신한다. npm run deploy는 원본 Cloudflare용이다.

운영 확인은 node test/live.mjs로 실행한다. 실기기에서 카카오톡 수신, 인스타 스토리 게시, 백그라운드 알림을 검증하려면 해당 앱과 알림 권한이 필요하다. 자동 테스트는 앱으로 전송하지 않고 인수만 검사한다.

## 내 컴퓨터에서 켜기

```sh
npm install
cp .dev.vars.example .dev.vars
npm run dev          # http://localhost:8787
```

Node 20 이상. 소스를 고치면 저절로 다시 빌드됨.

## Cloudflare 별도 배포

```sh
npx wrangler login
npx wrangler d1 create myliminal     # 나온 database_id 를 wrangler.toml 에 넣기
npm run deploy
npx wrangler secret put SALT         # 아무 긴 글자. 꼭 넣기
```

없어도 돌아가는 것. 넣으면 그때부터 켜짐.

| 기능 | 넣을 것 | 안 넣으면 |
|---|---|---|
| 창을 닫아도 오는 새 편지 알림 | `npm run push-keys` 로 나온 `VAPID_PUBLIC`(wrangler.toml), `VAPID_PRIVATE`(secret) | 창을 열어 둔 동안만 알림 |
| 거친 편지 가려 두기 | `GEMINI_API_KEY`(secret) | 가리지 않고 그대로 도착 |
| 카카오톡 공유 창 | `KAKAO_JS_KEY`(wrangler.toml), 카카오 개발자 사이트에 도메인 등록 | 링크 복사로 대신 |
| 신고 목록 보기·공간 지우기 | `ADMIN_KEY`(secret, 16자 이상) | 신고는 쌓이지만 볼 수 없음 |

`GEMINI_API_KEY` 를 넣으면 편지 글이 구글로 전송되고, 편지 쓰는 창에 그 사실을 알리는 한 줄이 저절로 나옴.
개인정보 처리방침은 아직 없음. 공개하기 전에 직접 써서 붙여야 함.

신고 보기와 공간 지우기:

```sh
curl -H "Authorization: Bearer $ADMIN_KEY" https://주소/api/admin/reports
curl -X DELETE -H "Authorization: Bearer $ADMIN_KEY" https://주소/api/w/이름
```

## 시험

```sh
npm test             # 서버 주소 전부 (빈 DB를 따로 띄움)
npm run test:ui      # 주인·손님 기기 두 대를 띄워 눌러 봄. 처음 한 번 npx playwright install chromium
npm run single       # 서버 없이 열리는 한 파일 dist/single.html
```

애플·유튜브·Gemini는 흉내 서버가 대답함. 진짜 연결은 올린 뒤에 직접 확인해야 함.

## 어디에 뭐가 있나

```
src/
  index.html        화면 뼈대. {{icon 이름}} 자리에 src/icons 의 svg가 들어감
  modules.json      js를 이어 붙이는 순서
  core  render      WebGL, 셰이더, 화면 그리기, 유리 효과
  world space structures   들판·하늘 / 공간 규칙 / 걸어 다니는 구조물
  props             소품, 이젤, 문·텔레비전 잇기
  hero              내 정령, 옷, 얼굴 그리기, 앉아 있는 주인
  letter            편지 모양·쓰기·보내는 연출·편지함
  photo ui          필터 / 시트, 공유, 카메라, 서랍
  props/craft.js    소품 마감: 부품마다 결·모서리 깎기·틈 그늘·멀리서 볼 줄인 모양, 조형 도구(sweep·slab·blade·cushion·lathe2)
  net app           서버 연결, 열쇠, 알림 / 켜기, 저장, 매 프레임
  brand             공식 로고 넣는 곳
assets/             모델, 옷, 글꼴, 스티커
worker/             서버 (주소 목록은 api.js 맨 위)
migrations/         D1 표
```

**js 파일은 import 없이 한 덩어리로 이어짐.** 모든 파일이 같은 이름 공간을 쓰므로 새 파일은 `modules.json` 에
넣고, 먼저 필요한 것보다 뒤에 둠.

## 알아 둘 것

- 열쇠는 서버에 해시로만 남음. 잃어버리면 되찾을 방법이 없음.
- 편지는 주인만 읽음. 한 사람이 한 공간에 하루 세 통까지.
- 문은 `http(s)` 주소로만 이어지고, 바깥 주소는 새 창으로 열림.
- 라디오에서 한국 인기 차트와 곡 검색을 지원한다. 한국 검색이 비면 미국, 일본 순으로 조회한다. 곡은 Apple Music에서 연다.
- 돌탑은 한국 자정 기준 브라우저마다 공간당 하루 하나. 서버는 누적 수와 만료되는 중복 방지 해시를 저장한다. 접속 중에는 약 40초마다 동기화한다. 초대 링크에 #mail 또는 #stone을 붙이면 손님에게 해당 동작을 바로 제안한다.
- 내 공간과 남의 공간은 화면이 따로임. 손님 화면은 `src/ui/visit.js`, 나뉘는 기준은 `body.guest`.
- 손님은 꾸미기를 묻지 않고 무작위 정령으로 바로 들어옴. 자기 공간을 만들 때 그 정령부터 꾸밈.
- 튜토리얼은 처음 한 번만 나옴. 설정의 '사용법 다시 보기'로 다시 볼 수 있음 (`src/ui/coach.js`).
- 모자 파일(`assets/hats/*.bin`)의 형식은 `src/hero/costume.js` 의 `hatFetch` 위에 적혀 있음.

가져다 쓴 글꼴과 아이콘은 [THIRD_PARTY.md](THIRD_PARTY.md).

### 2027 새해의 언덕
- 기존 운영 DB에는 `supabase/migrations/20261231_worlds_wishes.sql`만 적용한다. 초기화하지 않는다.
- 공식 월드는 `/world/main`이다. 18개 × 96자리 난간에 실제 저장된 자물쇠만 렌더링한다. 개인 공간 난간은 위치/크기와 독립적인 fixture ID로 소원을 보존한다.
- 공개 탐색은 명시적인 opt-in(`discover`)만 노출한다. 링크 접근 및 검색엔진 허용 설정과 구별한다.
- `npm run test:wishes`(Node 22.16+)는 실제 Worker 라우팅과 SQL 제약을 테스트하고, `npm run test:worlds-ui`는 Playwright에서 가입·테마·난간을 확인한다.
- 새 로딩은 `performance.getEntriesByName('myliminal:first-scene')`으로 첫 실제 프레임 시간을 측정할 수 있다.
- 운영 순서: 추가 마이그레이션 → 기존 Vercel 프로젝트에서 새 빌드 준비 → Supabase Edge Function 교체와 프론트 배포를 연이어 수행 → 루트/개인 공간/공식 월드/소원 API 확인.
