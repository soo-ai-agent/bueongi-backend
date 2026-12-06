# bueongi 웹 (관리자, 보호자)

부엉이의 웹 화면 두 개를 담은 React + Vite 프로젝트입니다. 사용자 화면은 모바일 앱(bueongi-mobile 저장소)에 있고 여기에는 없습니다.

| 화면   | 주소             | 진입 파일                                |
|--------|------------------|------------------------------------------|
| 관리자 | `/admin/*`       | `admin.html`, `src/main-admin.tsx`       |
| 보호자 | `/share/{token}` | `guardian.html`, `src/main-guardian.tsx` |

이 폴더는 Gradle 빌드와 무관합니다. 백엔드와 따로 빌드해 nginx 이미지(`ghcr.io/soo-ai-agent/bueongi-web`)로 배포합니다. 배포 방법은
[`../deploy/README.md`](../deploy/README.md)에 있습니다.

## 실행

```bash
cd web
npm ci
npm run dev
```

- 개발 서버는 `https://localhost:3619`에서 뜹니다(자체 서명 인증서).
- `/api`와 위치 공유 API(`/share/create`, `/share/{token}/...`)는 `http://localhost:8119`의 백엔드로 넘깁니다. 백엔드를 먼저 띄워야
  합니다.

## 환경변수

`.env.example`을 `.env.local`로 복사해 채웁니다. 둘 다 비워도 화면은 뜹니다.

| 이름                      | 쓰는 곳                            | 비우면                         |
|---------------------------|------------------------------------|--------------------------------|
| `VITE_KAKAO_JS_KEY`       | 관리자 지역 현황 지도, 보호자 지도 | 자리 표시 지도(MapMock)로 대체 |
| `VITE_SHARE_API_BASE_URL` | 보호자 화면, 관리자 공유 미리보기  | 조회가 정적 폴백으로 동작      |

`VITE_*` 값은 빌드할 때 번들에 그대로 들어가 브라우저에 공개됩니다. 비밀값을 넣지 않습니다.

## 검사

```bash
npm run typecheck
npx vitest run
npm run build
```

E2E 는 `npm run test:e2e`로 돌립니다(Playwright). CI(`web-publish.yml`)는 typecheck 와 vitest 만 돌립니다.

## 코드 규칙

[`docs/coding-style.md`](docs/coding-style.md)를 따릅니다.
