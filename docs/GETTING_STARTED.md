# 로컬 실행과 테스트

## 기술 스택

| 항목        | 버전                                                    |
|-------------|---------------------------------------------------------|
| Kotlin      | 1.9.25                                                  |
| Spring Boot | 3.4.0                                                   |
| Java        | 21                                                      |
| 빌드        | Gradle 8.11.1 (wrapper 포함)                            |
| 저장소      | PostgreSQL 16 + PostGIS 3.4(안심시설), Redis(위치 공유) |

## 로컬 실행

### 1. 준비

- JDK 21이 필요합니다.
- PostgreSQL + PostGIS와 Redis가 필요합니다.  
  저장소 루트의 `compose.yaml`이 둘을 함께 띄웁니다.

  ```bash
  docker compose up -d
  ```

  - PostGIS(`postgis/postgis:16-3.4`, 5432)는 안심시설 저장소입니다.  
    닿지 않으면 서버가 기동하지 않습니다.  
    기동할 때 Flyway가 테이블을 만듭니다.
  - Redis(6379)는 위치 공유 저장소입니다.  
    없어도 서버는 뜨지만 위치 공유 API가 503을 돌려줍니다.
  - DB 비밀번호는 `local` 프로파일이 개발용 기본값 `bueongi`를 넣어 줍니다. compose의 값과 같습니다.

- 저장소 루트에 `.env.local`(gitignore)을 만듭니다.  
  관리자 로그인 두 값이 없으면 기동하지 않습니다.  
  값을 만드는 법은 [관리자 로그인 준비](CONFIGURATION.md#관리자-로그인-준비)를 참고합니다.

  ```dotenv
  BUEONGI_ADMIN_LOGIN_ID=admin
  BUEONGI_ADMIN_PASSWORD_HASH='<bcrypt 해시>'
  ```

### 2. 실행

```bash
SPRING_PROFILES_ACTIVE=local ./gradlew bootRun --no-daemon
```

`local` 프로파일은 다음을 처리합니다.

- `.env.local`을 읽습니다.  
  셸에서 `source`할 필요가 없습니다.
- 포트를 8119로 둡니다.  
  프론트 dev 서버(3619)의 프록시가 이 포트를 봅니다.  
  `SERVER_PORT`를 주면 그 값이 우선합니다.
- `JWT_PUBLIC_KEY`, `JWT_PRIVATE_KEY`가 없으면 기동할 때 임시 RSA 키쌍을 만듭니다.  
  재시작하면 이전에 발급한 관리자 토큰은 무효가 됩니다.

### 3. 확인

```bash
curl http://localhost:8119/api/health
```

```json
{"status":"UP","service":"bueongi-backend","locationStore":"redis"}
```

`locationStore`는 위치 공유 저장소의 종류입니다.  
Redis 연결 상태를 뜻하지 않습니다.

### IntelliJ에서 실행

`core:core-app`의 `BueongiApplication`을 실행합니다.  
활성 프로파일을 `local`로, 작업 디렉터리를 저장소 루트로 지정합니다.  
포트(8119)와 `.env.local`은 `local` 프로파일이 알아서 잡습니다.

단, 따옴표를 벗긴 `.env.local.properties`(gitignore)가 있어야 합니다.  
`.env.local`의 따옴표 값(`'$2y$...'`)은 셸용이라 스프링이 그대로 읽으면 따옴표까지 해시로 받아 기동이 실패합니다.  
`.env.local`을 바꿨다면 아래 명령으로 다시 만듭니다.

```bash
python3 -c "
import pathlib
out=[]
for l in pathlib.Path('.env.local').read_text().splitlines():
    if '=' in l and not l.lstrip().startswith('#'):
        k,v=l.split('=',1); v=v.strip()
        if len(v)>=2 and v[0]==v[-1] and v[0] in ('\'','\"'): v=v[1:-1]
        out.append(f'{k}={v}')
    else: out.append(l)
pathlib.Path('.env.local.properties').write_text('\n'.join(out)+'\n')"
```

## 테스트와 빌드

```bash
./gradlew test --no-daemon
./gradlew build --no-daemon
java -jar core/core-app/build/libs/core-app-0.0.1-SNAPSHOT.jar
```

- `test`는 전체 테스트를 돌립니다.  
  Redis는 인메모리 대역을 쓰므로 없어도 됩니다.
- `context` 태그가 붙은 테스트(`@SpringBootTest`, PostGIS 저장소 테스트)는 실제 PostGIS에 붙습니다.  
  접속 정보는 `BUEONGI_DB_URL`, `BUEONGI_DB_USERNAME`, `BUEONGI_DB_PASSWORD`로 받고, 로컬은 `docker compose up -d`로 띄운 DB를 씁니다.  
  CI(`backend-ci.yml`)는 postgis 서비스 컨테이너를 띄웁니다.
- DB 없이 돌리려면 `./gradlew unitTest --no-daemon`을 씁니다.  
  `context` 태그를 뺀 테스트만 돕니다.
- `build`는 테스트 후 jar를 만듭니다.  
  실행 jar는 부팅 모듈 `core-app`의 산출물입니다.
- 테스트 메서드 이름이 한글이라 로케일이 UTF-8이어야 합니다.  
  CI는 `LANG=C.UTF-8`로 돕니다.
- 부팅 모듈이 `core-app` 하나라 루트에서 `bootRun`, `bootJar`, `test`가 그대로 동작합니다.
