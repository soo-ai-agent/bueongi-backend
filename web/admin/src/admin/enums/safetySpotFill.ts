export enum SafetySpotFillMessages {
  LIST_LOAD_FAILED = '외부 수집 현황을 불러오지 못했어요.',
  FILL_FAILED = '외부 API 에서 받지 못했어요. 잠시 뒤 다시 실행해 주세요.',
  INVALID_SCOPE = '자치단체 코드는 숫자 7자리예요. 비우면 전국을 받아요.',
  INVALID_MAX_CALLS = '한 번에 부를 횟수는 1 이상 100 이하여야 해요.',
  SOURCE_DISABLED = '서버에 이 종류의 외부 API 인증키가 없어 받을 수 없어요.',
  LOADING = '불러오는 중…',
}
