export interface KoreaDistrict {
  code: string;
  name: string;
  sido: string;
  polygons: number[][][][];
}

export interface KoreaDistrictMap {
  districts: KoreaDistrict[];
  aliases: Record<string, string>;
}
