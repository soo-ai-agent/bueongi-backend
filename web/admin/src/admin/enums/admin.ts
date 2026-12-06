export enum AdminErrorAction {
  SESSION_EXPIRED = 'SESSION_EXPIRED',
  SHOW_MESSAGE = 'SHOW_MESSAGE',
  IGNORE = 'IGNORE',
}

export enum AdminResultMessages {
  SLACK_SAVE_FAILED = 'Slack 설정을 저장하지 못했어요.',
  API_LOGS_LOAD_FAILED = '접속 내역을 불러오지 못했어요.',
  LOGIN_FAILED = '로그인에 실패했어요. 아이디와 비밀번호를 확인해 주세요.',
  SHARE_PREVIEW_LOAD_FAILED = '공유 세션 정보를 불러오지 못했어요.',
  SESSION_EXPIRED = '세션이 만료되어 로그아웃했어요. 다시 로그인해 주세요.',
  SHARE_STATUS_LOAD_FAILED = '위치공유 현황을 불러오지 못했습니다.',
  SHARE_SESSIONS_LOAD_FAILED = '위치공유 세션 목록을 불러오지 못했습니다.',
  SHARE_LOCATION_LOAD_FAILED = '공유 위치를 불러오지 못했습니다.',
  SHARE_ROUTE_LOAD_FAILED = '공유 경로를 불러오지 못했습니다.',
}
