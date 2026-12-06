/** 지도에 그리는 시군구 하나. 구가 있는 일반시(수원시 등)는 시 하나로 합쳐져 있다. */
export interface KoreaDistrict {
  /** 지도 기준 5자리 시군구 코드. */
  code: string;
  name: string;
  sido: string;
  /** [다각형][고리][좌표][경도, 위도]. 섬이 있는 시군구는 다각형이 여럿이다. */
  polygons: number[][][][];
}

/** scripts/build-korea-districts.py 가 만드는 lib/koreaDistricts.json 의 모양. */
export interface KoreaDistrictMap {
  districts: KoreaDistrict[];
  /** 서버 지역 코드 → 지도 시군구 코드. 지도 코드와 같은 서버 코드는 싣지 않는다. */
  aliases: Record<string, string>;
}
