# syntax=docker/dockerfile:1
# bueongi 보호자 웹 컨테이너 이미지 - 공개 문이다. 보호자 뷰어를 nginx 로 서빙하고,
# 앱이 부르는 /api 와 위치 공유 API 를 백엔드로 넘긴다. 관리자 API 는 넘기지 않는다.
#
# 빌드 컨텍스트는 이 폴더(web/guardian)다. 저장소 루트에서:
#   docker build -t bueongi-web-guardian \
#     --build-arg VITE_KAKAO_JS_KEY=... \
#     --build-arg VITE_SHARE_API_BASE_URL=https://앱공개주소 web/guardian
#
# VITE_* 는 빌드 시점에 번들로 인라인된다(클라이언트 공개 키 - 도메인 제한으로 보호).
# 비워 두면 해당 기능은 설계된 폴백으로 동작한다(지도는 MapMock).

# ---- 빌드 단계 ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

ARG VITE_KAKAO_JS_KEY=""
# 위치 공유 서버 base. 운영 공개 origin(예: https://bueongi.example.com)을 넣으면
# nginx /share/* 프록시로 same-origin 호출된다.
ARG VITE_SHARE_API_BASE_URL=""

ENV VITE_KAKAO_JS_KEY=$VITE_KAKAO_JS_KEY \
    VITE_SHARE_API_BASE_URL=$VITE_SHARE_API_BASE_URL
RUN npm run build

# ---- 서빙 단계 ----
FROM nginx:1.27-alpine
# nginx 공식 이미지는 /etc/nginx/templates/*.template 을 envsubst 처리한다(BACKEND_ORIGIN 치환).
COPY deploy/nginx.default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
# 컴포즈 네트워크의 백엔드 서비스 주소(트레일링 슬래시 없이).
ENV BACKEND_ORIGIN=http://backend:8119
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO /dev/null http://localhost/guardian.html || exit 1
