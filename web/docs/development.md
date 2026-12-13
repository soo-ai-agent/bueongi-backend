# bueongi 웹 (관리자, 보호자)

부엉이의 웹 화면 두 개를 프로젝트 두 개로 나눠 둡니다.  
사용자 화면은 모바일 앱(bueongi-mobile 저장소)에 있고 여기에는 없습니다.

| 프로젝트    | 화면   | 주소             | dev 포트 | 이미지                 | 운영에서 여는 곳                 |
|-------------|--------|------------------|---------:|------------------------|----------------------------------|
| `guardian/` | 보호자 | `/share/{token}` |     3620 | `bueongi-web-guardian` | 공개 문. 앱이 부르는 API 도 넘김 |
| `admin/`    | 관리자 | `/admin/*`       |     3619 | `bueongi-web-admin`    | 별도 포트. 방화벽으로 제한       |

- 두 프로젝트는 `package.json`, 빌드, 이미지가 따로입니다.  
  한쪽이 깨져도 다른 쪽 빌드와 배포는 그대로입니다.
- 공개 문(보호자 웹의 nginx)은 관리자 API(`/api/admin/*`)와 관리자 로그인(`/api/v1/auth/*`)을 404로 닫습니다.
- Gradle 빌드와 무관합니다.  
  배포 방법은 [`docs/DEPLOYMENT.md`](../../docs/DEPLOYMENT.md)에 있습니다.

## 복사본 두 벌

관리자의 "공유 미리보기"는 보호자 화면과 똑같이 보여야 해서, 보호자 화면 코드(`src/share`)와 공용 코드(`src/common`) 일부를 두 프로젝트가 각자 갖고 있습니다.  
같은 경로의 파일은 내용이 같아야 합니다.  
`web/`에서 아래 검사를 돌립니다.

```bash
./check-shared-copies.sh
```

- 한쪽만 고치면 이 검사와 CI(`web-publish.yml`)가 실패합니다.  
  두 곳을 같이 고칩니다.
- 일부러 다르게 가려면 한쪽 파일의 경로나 이름을 바꿉니다.

## 실행

```bash
cd web/admin      # 또는 web/guardian
npm ci
npm run dev
```

- 개발 서버는 `https://localhost:3619`(관리자), `https://localhost:3620`(보호자)에서 뜹니다(자체 서명 인증서).
- `/api`와 위치 공유 API(`/share/create`, `/share/{token}/...`)는 `http://localhost:8119`의 백엔드로 넘깁니다.  
  백엔드를 먼저 띄워야 합니다.

## 환경변수

각 프로젝트의 `.env.example`을 `.env.local`로 복사해 채웁니다.  
비워도 화면은 뜹니다.

| 이름                      | 쓰는 프로젝트 | 쓰는 곳                      | 비우면                         |
|---------------------------|---------------|------------------------------|--------------------------------|
| `VITE_KAKAO_JS_KEY`       | 둘 다         | 지도                         | 자리 표시 지도(MapMock)로 대체 |
| `VITE_SHARE_API_BASE_URL` | 보호자        | 위치와 경로 조회의 서버 주소 | 조회가 정적 폴백으로 동작      |

`VITE_*` 값은 빌드할 때 번들에 그대로 들어가 브라우저에 공개됩니다.  
비밀값을 넣지 않습니다.

## 검사

프로젝트 폴더에서 돌립니다.

```bash
npm run typecheck
npx vitest run
npm run build
```

보호자 프로젝트의 E2E 는 `npm run test:e2e`로 돌립니다(Playwright).  
`.env.local`에 `VITE_SHARE_API_BASE_URL=https://localhost:3620`이 있어야 하고, 4건 중 1건은 백엔드가 떠 있어야 통과합니다.  
CI 는 typecheck 와 vitest 만 돌립니다.

## 코드 규칙

[`coding-style.md`](coding-style.md)를 따릅니다.
