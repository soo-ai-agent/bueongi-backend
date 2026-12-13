# bueongi 배포 가이드

`deploy/` 디렉터리는 운영 스택(보호자 웹, 관리자 웹, 백엔드, PostgreSQL + PostGIS, Redis, 선택 Caddy)을 docker compose로 띄우는 파일을 담습니다.  
이 문서는 구조, GitHub Actions 이미지 발행, 서버 배포 절차와 배포 때 주의할 점을 다룹니다.

## 구조

```text
모바일 앱(Expo), 보호자 브라우저                         관리자 브라우저
        │ HTTPS                                              │ HTTPS(다른 포트)
        ▼                                                    ▼
[caddy: tls 프로필, 선택, 443]                        [caddy: 8443]
        ▼                                                    ▼
[guardian: nginx, 호스트 ${HTTP_PORT:-8080}]          [admin: nginx, 호스트 ${ADMIN_HTTP_PORT:-8081}]
  ├─ /share/{token}   guardian.html 보호자 뷰어         ├─ /admin/*   admin.html 관리자 SPA
  ├─ /api/admin/*, /api/v1/auth/*   404(닫힘)           └─ /api/*     ─▶ [backend] 관리자 API, 로그인
  ├─ /api/*           ─▶ [backend] 장소 검색, 경로, 헬스
  └─ /share/create, /share/{token}/(location|end|watching|route)
                      ─▶ [backend] 위치 공유 API

[backend] ──▶ [db]     안심시설(PostGIS, db-data 볼륨)
[backend] ──▶ facility-uploads 볼륨  업로드한 CSV 원본
[backend] ──▶ [redis]  위치 공유 세션(1~3시간 상한)
```

- 이미지는 세 개입니다.  
  보호자 웹은 `ghcr.io/soo-ai-agent/bueongi-web-guardian`, 관리자 웹은 `ghcr.io/soo-ai-agent/bueongi-web-admin`입니다.  
  백엔드는 `ghcr.io/soo-ai-agent/bueongi-backend`입니다.  
  셋 다 이 저장소에서 만듭니다.  
  웹 소스는 `web/guardian`, `web/admin`에 있습니다.
- 보호자 웹이 공개 문입니다.  
  관리자 API(`/api/admin/*`)와 관리자 로그인(`/api/v1/auth/*`)은 공개 문에서 404로 닫혀 있고 관리자 웹의 포트로만 닿습니다.  
  관리자 포트는 방화벽으로 접속처를 제한합니다.
- 사용자 화면은 모바일 앱(bueongi-mobile 저장소, Expo)이 담당합니다.  
  공개 문에서 위에 없는 경로는 404입니다.
- compose는 백엔드 포트를 호스트에 열지 않습니다.  
  바깥 요청은 모두 두 웹 컨테이너의 nginx를 거쳐 백엔드로 갑니다.
- compose와 `Dockerfile`은 백엔드 주소를 8119로 잡습니다.  
  해당 값은 `BACKEND_ORIGIN: http://backend:8119`, `EXPOSE 8119`, 헬스체크 `http://localhost:8119/api/health`입니다.
- nginx 프록시 규칙은 dev(vite) 프록시를 운영에 옮긴 것입니다.  
  단일 세그먼트 `/share/{token}`은 보호자 뷰어이고, `/share/create`와 `/share/{token}/...`는 백엔드 API입니다.
- 관리자 웹의 nginx만 큰 요청 본문(128MB, 안심시설 CSV 업로드)을 받습니다.  
  공개 문은 nginx 기본값(1MB)입니다.
- 백엔드 이미지에는 안심시설 데이터가 들어 있지 않습니다.  
  시설은 관리자 CSV 업로드와 외부 API로 DB에 들어갑니다.
- `db` 서비스는 `postgis/postgis:16-3.4`이고 데이터는 `db-data` 볼륨에 둡니다.  
  백엔드는 `db`의 헬스체크 (`pg_isready`)가 통과한 뒤에 뜹니다.  
  테이블은 백엔드가 기동할 때 Flyway로 만듭니다.

## CI/CD 파이프라인

GitHub Actions 워크플로는 다음과 같습니다.

| 워크플로                   | 트리거                                                  | 하는 일                                                              |
|----------------------------|---------------------------------------------------------|----------------------------------------------------------------------|
| `backend-ci.yml`           | `main`, `feat/**`, `claude/**` push, main PR            | `./gradlew test`(UTF-8 로케일)                                       |
| `backend-skill-review.yml` | `.kt`, `.kts` 변경 PR                                   | ktlint, 파일 규칙, 스킬 규칙 리뷰 코멘트                             |
| `docker-publish.yml`       | main push, `v*.*.*` 태그, 수동 실행                     | `./gradlew test` 후 백엔드 이미지 발행                               |
| `web-publish.yml`          | `web/` 이 바뀐 push와 main PR, `v*.*.*` 태그, 수동 실행 | 프로젝트마다 typecheck, vitest. main과 태그에서는 웹 이미지 2개 발행 |

- `backend-ci.yml`은 `docs/`, `deploy/`, `web/`와 `.md`만 바뀐 push와 PR에서는 돌지 않습니다.  
  `docker-publish.yml`은 `web/`만 바뀐 push에서는 돌지 않습니다.
- 백엔드 이미지 태그는 `latest`(main), `1.2.3`(`v1.2.3` 태그), `sha-<커밋>`(모든 발행, 롤백용 고정 태그)입니다.

### 저장소 설정

이 저장소의 Settings, Secrets and variables, Actions에 다음 값을 둡니다.  
웹 이미지 2개를 만들 때 씁니다.  
`VITE_*`는 번들에 인라인되는 클라이언트 공개 값입니다(카카오 JS 키는 도메인 제한으로 보호합니다).  
비워 두면 해당 기능은 설계된 폴백으로 동작합니다(지도는 MapMock).

| 종류     | 이름                      | 값                                                                    |
|----------|---------------------------|-----------------------------------------------------------------------|
| Secret   | `VITE_KAKAO_JS_KEY`       | Kakao JavaScript 키. 콘솔에 운영 도메인을 등록해야 합니다             |
| Variable | `VITE_SHARE_API_BASE_URL` | 운영 공개 origin(보호자 웹만 사용). 예: `https://bueongi.example.com` |

그 밖의 설정은 필요 없습니다.  
세 이미지 모두 `GITHUB_TOKEN`으로 GHCR에 발행합니다.  
GHCR 패키지가 private이면 배포 서버에서 `read:packages` 권한 PAT로 `docker login ghcr.io`를 해야 합니다.

## 서버 배포

1. `deploy/` 디렉터리를 서버에 복사하고 `.env`를 만듭니다.  
   `BUEONGI_DB_PASSWORD`, `PUBLIC_ORIGIN`, `ADMIN_ORIGIN`, 키와 `DOMAIN`을 채웁니다.  
   `BUEONGI_DB_PASSWORD`가 비어 있으면 compose가 기동을 거부합니다.

   ```bash
   cp .env.example .env
   ```

2. GHCR 패키지가 private이면 로그인합니다.

   ```bash
   echo $GHCR_PAT | docker login ghcr.io -u <github-user> --password-stdin
   ```

3. 이미지를 받고 프로필 조합을 골라 기동합니다.  
   앞단 TLS 프록시 뒤에 둘 때는 첫 번째, Caddy 자동 HTTPS를 쓸 때는 두 번째 명령을 씁니다(80/443 개방 필요, 관리자는 8443).

   ```bash
   docker compose pull
   docker compose up -d
   docker compose --profile tls up -d
   ```

4. 공개 문을 거쳐 백엔드 헬스를 확인하고, 관리자 문이 뜨는지 봅니다.

   ```bash
   curl -fs http://localhost:${HTTP_PORT:-8080}/api/health
   curl -fs -o /dev/null -w '%{http_code}\n' http://localhost:${ADMIN_HTTP_PORT:-8081}/admin
   ```

새 이미지가 발행되면 `docker compose pull && docker compose up -d`로 업데이트합니다.

정상이면 헬스 응답은 다음과 같습니다.

```json
{"status":"UP","service":"bueongi-backend","locationStore":"redis"}
```

### 환경변수

`.env.example`을 `.env`로 복사해 채웁니다.  
`.env`는 커밋하지 않습니다.

| 환경변수                 | 기본값                                                         | 설명                                                                                                    |
|--------------------------|----------------------------------------------------------------|---------------------------------------------------------------------------------------------------------|
| `PUBLIC_ORIGIN`          | `http://localhost:8080`                                        | 공개 origin. 백엔드 `BUEONGI_SHARE_BASE_URL`과 `BUEONGI_CORS_ORIGINS`에 들어갑니다                      |
| `HTTP_PORT`              | `8080`                                                         | 공개 문(보호자 웹)의 호스트 포트                                                                        |
| `ADMIN_ORIGIN`           | `http://localhost:8081`                                        | 관리자가 접속하는 origin. `BUEONGI_CORS_ORIGINS`에 들어갑니다. `tls` 프로필이면 `https://<DOMAIN>:8443` |
| `ADMIN_HTTP_PORT`        | `8081`                                                         | 관리자 웹의 호스트 포트. `127.0.0.1:8081`처럼 주소를 붙이면 서버 안에서만 열립니다                      |
| `TMAP_APP_KEY`           | (빈 값)                                                        | Tmap 경로와 장소 검색                                                                                   |
| `DATA_GO_KR_SERVICE_KEY` | (빈 값)                                                        | 공공데이터포털 보안등 받기                                                                              |
| `SAFEMAP_SERVICE_KEY`    | (빈 값)                                                        | 생활안전지도 치안시설 받기                                                                              |
| `SAFETYDATA_SERVICE_KEY` | (빈 값)                                                        | 재난안전데이터 가로등 받기                                                                              |
| `BUEONGI_DB_PASSWORD`    | (없음, 필수)                                                   | 안심시설 DB 비밀번호. `db` 컨테이너와 백엔드에 같은 값이 들어갑니다                                     |
| `BUEONGI_DB_USERNAME`    | `bueongi`                                                      | 안심시설 DB 사용자                                                                                      |
| `BUEONGI_DB_URL`         | `jdbc:postgresql://db:5432/bueongi?reWriteBatchedInserts=true` | 안심시설 DB. 외부 DB를 쓸 때만 덮어씁니다                                                               |
| `BUEONGI_REDIS_URL`      | `redis://redis:6379`                                           | 위치 공유 Redis. 외부 Redis를 쓸 때만 덮어씁니다                                                        |
| `BUEONGI_KOREA_ONLY`     | `true`                                                         | 한국 밖 IP 의 요청을 403 으로 막습니다. `false`면 막지 않습니다                                         |
| `DOMAIN`                 | (빈 값)                                                        | `tls` 프로필의 인증서 도메인. 이 프로필을 쓰면 필수입니다                                               |
| `BACKEND_TAG`            | `latest`                                                       | 백엔드 이미지 태그 고정                                                                                 |
| `FRONTEND_TAG`           | `latest`                                                       | 웹 이미지 2개의 태그 고정                                                                               |

- `.env.example`의 `KAKAO_REST_API_KEY`는 compose가 어느 서비스에도 넘기지 않습니다.
- compose는 `SAFE182_ESNTL_ID`, `SAFE182_AUTH_KEY`를 넘기지 않으므로 아동안전지킴이집 받기는 꺼진 상태입니다.
- 각 변수의 백엔드 쪽 의미는 [`docs/CONFIGURATION.md`](CONFIGURATION.md)를 참고합니다.

### 반드시 알아야 할 것

1. **HTTPS 필수**: 위치(geolocation)와 클립보드는 브라우저 보안 컨텍스트(https)에서만 동작합니다.  
   공개 배포를 http로 열면 현재 위치와 위치 공유가 모두 막힙니다.  
   `tls` 프로필(Caddy 자동 인증서)이나 앞단 TLS 프록시를 씁니다.
2. **도메인 결합**: 아래 세 값이 같은 공개 origin이어야 합니다.  
   보호자 웹 이미지의 `VITE_SHARE_API_BASE_URL`(빌드 때 인라인), 백엔드의 `PUBLIC_ORIGIN`(런타임 환경변수), Kakao 콘솔 등록 도메인입니다.  
   도메인이 바뀌면 Variable을 고친 뒤 `web-publish`를 다시 돌려 이미지를 재빌드합니다.
3. **키가 없어도 서버는 뜹니다**: 외부 키는 모두 선택입니다.  
   다만 `TMAP_APP_KEY`가 없으면 경로 비교는 503 `ROUTE_SEARCH_UNAVAILABLE`, 장소 검색은 503 `PLACE_SEARCH_UNAVAILABLE`을 돌려줍니다.  
   지어낸 경로나 검색 결과는 내보내지 않습니다.  
   공공데이터 키가 없으면 해당 시설은 관리자 업로드분만 씁니다.
4. **DB 필수**: 안심시설 저장소(PostgreSQL + PostGIS)이며 compose가 함께 띄웁니다.  
   닿지 않으면 백엔드가 뜨지 않습니다.
5. **Redis 필수**: 위치 공유 세션 저장소이며 compose가 함께 띄웁니다.  
   연결이 끊기면 위치 공유 API만 오류를 냅니다.
6. **데이터 영속**: 관리자 CSV 업로드분과 외부 API로 받은 지역 데이터는 DB(`db-data` 볼륨)에 있습니다.  
   관리자 CSV 보기 화면의 원본 파일(`/app/data/facility-uploads/originals`)은 `facility-uploads` 볼륨에 있습니다.  
   둘 다 컨테이너를 다시 만들어도 남습니다.  
   `docker compose down -v`는 볼륨까지 지우므로 쓰지 않습니다.
7. **해외 접속 차단**: 백엔드가 접속 IP 가 한국 대역이 아니면 403 `FOREIGN_ACCESS_BLOCKED`로 막습니다.  
   앱이 접속 국가를 읽는 `/api/app-info`만 예외입니다.  
   접속 IP 는 프록시가 넘긴 `X-Forwarded-For`의 맨 오른쪽 공인 IP 로 봅니다.  
   앞단에 다른 TLS 프록시를 둘 때는 그 프록시가 이 헤더에 실제 접속 IP 를 덧붙여야 합니다.  
   사설 대역과 루프백에서 온 요청(컨테이너 헬스체크)은 통과합니다.  
   대역 자료는 백엔드 이미지 안의 `korean-ip-ranges.txt`이고, 한국 사용자가 막히면 `BUEONGI_KOREA_ONLY=false`로 끄고 그 파일을 갱신합니다.
8. **API 요청 제한**: nginx가 `/api/*`와 위치 공유 API에 IP당 10r/s(burst 20)를 걸고 초과분은 429로 끊습니다(외부 API 쿼터 소진 공격 방어).  
   규칙은 각 웹 프로젝트의 `deploy/nginx.default.conf.template`에 있습니다.
9. **관리자 포트**: 관리자 웹은 공개 문과 다른 포트(`ADMIN_HTTP_PORT`, `tls` 프로필은 8443)로 열립니다. compose는 이 포트를 모든 인터페이스에 엽니다.  
   방화벽이나 보안 그룹으로 접속할 수 있는 IP 를 제한합니다.  
   `ADMIN_ORIGIN`이 실제 접속 주소와 다르면 관리자 로그인이 CORS 에 막힙니다.

## 로컬에서 이미지 빌드

레지스트리 없이 이미지를 만들어 띄울 수 있습니다.

1. 백엔드 이미지를 만듭니다.  
   빌드 컨텍스트는 저장소 루트입니다.

   ```bash
   cd bueongi-backend && docker build -t ghcr.io/soo-ai-agent/bueongi-backend:latest .
   ```

2. 웹 이미지 2개를 만듭니다.  
   빌드 컨텍스트는 각 프로젝트 폴더입니다.

   ```bash
   cd bueongi-backend
   docker build -t ghcr.io/soo-ai-agent/bueongi-web-guardian:latest \
     --build-arg VITE_SHARE_API_BASE_URL=http://localhost:8080 web/guardian
   docker build -t ghcr.io/soo-ai-agent/bueongi-web-admin:latest web/admin
   ```

3. 로컬 이미지로 기동합니다.  
   태그가 `latest`라 pull 없이 로컬 이미지를 씁니다.

   ```bash
   cd bueongi-backend/deploy && docker compose up -d
   ```

`deploy/`에서 `docker compose build backend`를 실행해도 같은 백엔드 이미지를 만듭니다. compose의 `build.context`가 저장소 루트(`..`)를 가리킵니다.
