# 환경변수

모든 설정은 환경변수로 넣습니다.  
관리자 인증 값과 DB 비밀번호 외에는 비워 두면 기본값이나 폴백으로 동작합니다.  
시크릿은 코드, 로그와 커밋에 넣지 않습니다.

## 필수

| 환경변수                      | 설명                                                                                         |
|-------------------------------|----------------------------------------------------------------------------------------------|
| `BUEONGI_ADMIN_LOGIN_ID`      | 관리자 로그인 아이디                                                                         |
| `BUEONGI_ADMIN_PASSWORD_HASH` | 관리자 비밀번호의 bcrypt 해시. 원문은 저장하지 않습니다                                      |
| `JWT_PUBLIC_KEY`              | 관리자 JWT 검증용 RSA 공개키(PEM 또는 base64-DER). `local` 프로파일에서는 생략할 수 있습니다 |
| `JWT_PRIVATE_KEY`             | 관리자 JWT 발급용 PKCS#8 RSA 개인키. `local` 프로파일에서는 생략할 수 있습니다               |
| `BUEONGI_DB_PASSWORD`         | 안심시설 DB 비밀번호. 기본값이 없고, `local` 프로파일만 개발용 값 `bueongi`를 씁니다         |

## 선택

| 환경변수                              | 기본값                                                                | 설명                                                                             |
|---------------------------------------|-----------------------------------------------------------------------|----------------------------------------------------------------------------------|
| `BUEONGI_DB_URL`                      | `jdbc:postgresql://localhost:5432/bueongi?reWriteBatchedInserts=true` | 안심시설 DB(PostgreSQL + PostGIS)                                                |
| `BUEONGI_DB_USERNAME`                 | `bueongi`                                                             | 안심시설 DB 사용자                                                               |
| `BUEONGI_REDIS_URL`                   | `redis://localhost:6379`                                              | 위치 공유 Redis. 비밀번호가 있으면 `redis://:비밀번호@호스트:6379`               |
| `BUEONGI_SHARE_BASE_URL`              | `https://localhost:3620`                                              | 공유 링크(`share_url`)의 앞부분. 보호자 웹(`web/guardian`)의 주소                |
| `BUEONGI_CORS_ORIGINS`                | `https://localhost:3619,http://localhost:3619`                        | `/api/**`, `/share/**`에 허용할 origin(쉼표 구분)                                |
| `BUEONGI_KOREA_ONLY`                  | `true`                                                                | 한국 밖 IP 의 요청을 403 으로 막는다. `false`면 막지 않는다                      |
| `BUEONGI_APP_MIN_VERSION`             | (빈 값)                                                               | 이 버전 미만의 앱은 강제 업데이트. 빈 값이면 판정 없음                           |
| `BUEONGI_APP_LATEST_VERSION`          | (빈 값)                                                               | 이 버전 미만의 앱에 업데이트 권장. 빈 값이면 판정 없음                           |
| `TMAP_APP_KEY`                        | (빈 값)                                                               | Tmap 경로와 장소 검색                                                            |
| `DATA_GO_KR_SERVICE_KEY`              | (빈 값)                                                               | 공공데이터포털(보안등 받기)                                                      |
| `SAFEMAP_SERVICE_KEY`                 | (빈 값)                                                               | 생활안전지도(치안시설 받기)                                                      |
| `SAFETYDATA_SERVICE_KEY`              | (빈 값)                                                               | 재난안전데이터(가로등 받기)                                                      |
| `SAFE182_ESNTL_ID`                    | (빈 값)                                                               | 안전Dream(아동안전지킴이집 받기) 발급 ID. 인증키와 둘 다 있어야 함               |
| `SAFE182_AUTH_KEY`                    | (빈 값)                                                               | 안전Dream(아동안전지킴이집 받기) 인증키                                          |
| `BUEONGI_FACILITY_SOURCE_DIR`         | `data/source`                                                         | 관리자 CSV 화면에 보여 줄 공공데이터 원본 폴더. 종류마다 하위 폴더, `.gz`도 읽음 |
| `BUEONGI_FACILITY_UPLOAD_DIR`         | `./data/facility-uploads`                                             | 관리자가 올린 CSV 원본 보관 디렉터리(미리보기용)                                 |
| `BUEONGI_FACILITY_UPLOAD_MAX_SIZE`    | `128MB`                                                               | 관리자 CSV 업로드 한 번의 크기 한도                                              |
| `JWT_ISSUER`                          | `bueongi`                                                             | 관리자 JWT 의 발급자(`iss`)                                                      |
| `BUEONGI_ADMIN_ACCESS_TOKEN_SECONDS`  | `900`                                                                 | 관리자 access token 수명(초)                                                     |
| `BUEONGI_ADMIN_REFRESH_TOKEN_SECONDS` | `604800`                                                              | 관리자 refresh token 수명(초)                                                    |
| `BUEONGI_HTTP_CONNECT_TIMEOUT`        | `3s`                                                                  | 외부 API 연결 타임아웃                                                           |
| `BUEONGI_HTTP_READ_TIMEOUT`           | `10s`                                                                 | 외부 API 응답 타임아웃                                                           |

- 공공데이터 키 네 종류는 관리자가 외부 API 받기를 실행할 때만 쓰입니다.  
  비어 있으면 그 종류의 받기가 503 `FILL_SOURCE_DISABLED`를 돌려줍니다.
- 운영 알림은 앱이 보내지 않습니다.  
  서버의 로그 감시가 ERROR 로그와 5xx 요청 로그를 보고 알립니다.
- CCTV 원천 CSV는 [`data/source/README.md`](../data/source/README.md)를 참고합니다.

## 관리자 로그인 준비

저장소 밖의 안전한 곳에서 키쌍과 비밀번호 해시를 만듭니다.  
개인키는 백엔드에만 넣습니다.

```bash
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out jwt-private.pem
openssl pkey -in jwt-private.pem -pubout -out jwt-public.pem

export JWT_PRIVATE_KEY="$(openssl pkcs8 -topk8 -nocrypt -in jwt-private.pem -outform DER | base64 | tr -d '\n')"
export JWT_PUBLIC_KEY="$(openssl pkey -pubin -in jwt-public.pem -outform DER | base64 | tr -d '\n')"
export BUEONGI_ADMIN_LOGIN_ID=admin
export BUEONGI_ADMIN_PASSWORD_HASH="$(htpasswd -bnBC 12 admin '원하는 비밀번호' | cut -d: -f2 | tr -d '\n')"
```

- 개인키는 PKCS#8 이어야 합니다.  
  OpenSSL 3 의 `openssl pkey -outform DER` 는 PKCS#1 을 내보내 기동이 실패합니다.
- `jwt-private.pem`, `.env.local`과 위 출력값은 커밋하지 않습니다.
- 키를 바꿀 때는 공개키와 개인키를 같은 쌍으로 함께 바꿉니다.  
  이전에 발급한 토큰은 바로 무효가 됩니다.
- 두 키가 같은 쌍이 아니거나 하나만 넣으면 서버가 뜨지 않습니다.

로그인을 확인하려면 `POST /api/v1/auth/admin/login`으로 토큰을 받은 뒤 access token으로 `/api/admin/me`가 200을 돌려주는지 봅니다.  
리프레시 토큰으로는 관리자 API를 부를 수 없습니다.

```bash
curl -i -H "Authorization: Bearer ${ADMIN_ACCESS_TOKEN}" http://localhost:8119/api/admin/me
```
