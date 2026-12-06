/** 지도가 보여 주는 단계 — 전국 시군구 → 시도 안 시군구 → 시군구 안 시설 점. */
export enum RegionMapLevel {
  SIDOS = 'sidos',
  DISTRICTS = 'districts',
  SPOTS = 'spots',
}

/** 지도 경계 자료 상태 — 못 받으면 표만 보여 준다. */
export enum RegionMapStatus {
  LOADING = 'loading',
  READY = 'ready',
  UNAVAILABLE = 'unavailable',
}

export enum RegionMapMessages {
  SIDO_HINT = '색칠된 시도에는 시설 데이터가 있고 회색은 없어요. 시도를 누르면 그 안의 시군구가 보여요.',
  DISTRICT_HINT = '시군구를 누르면 그 안의 시설 위치가 보여요.',
  SPOT_HINT = '점 하나가 시설 한 곳이에요. 위 경로를 눌러 시도·전국으로 돌아갈 수 있어요.',
  SHAPES_FAILED_TITLE = '지도 경계를 불러오지 못했어요',
  SHAPES_FAILED_DESC = '페이지를 새로고침해 보세요. 아래 표의 건수는 그대로 볼 수 있어요.',
  LOADING_TITLE = '지도를 불러오는 중…',
  LOADING_DESC = '시군구 경계를 준비하고 있어요.',
  SPOTS_LOADING_TITLE = '시설 위치를 불러오는 중…',
  SPOTS_LOADING_DESC = '고른 지역의 시설 지점을 받아오고 있어요.',
  SPOTS_EMPTY_TITLE = '이 지역에 적재된 시설이 없어요',
  SPOTS_EMPTY_DESC = '원천 데이터에 이 지역 좌표가 아직 없다는 뜻이에요.',
  SPOTS_FAILED = '지역 시설 위치를 불러오지 못했어요.',
  NOT_ON_MAP = '고른 지역은 지도 경계에 없어(지역 미상이거나 개편으로 둘로 나뉜 곳) 표에만 있어요.',
  OUT_OF_FILTER = '고른 지역이 지금 검색어에 걸려 아래 표에는 안 보여요.',
}
