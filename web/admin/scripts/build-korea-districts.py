"""관리자 '시설 현황 — 지역별' 지도가 쓰는 시군구 경계와 코드 대응표를 만든다.

결과는 src/admin/lib/koreaDistricts.json 하나다.
  districts — 시군구 230곳의 경계(경도·위도). 구가 있는 일반시(수원시 등)는 시 하나로 합친다.
  aliases   — 서버 지역 코드 → 지도 시군구 코드. 지도 코드와 같은 코드는 싣지 않는다.

서버 지역 코드는 체계가 섞여 있다.
  7자리 개방자치단체코드(3000000 종로구) — 서버 이름표(region-names.json)의 이름으로 잇는다.
  5자리 시군구코드 — 개편 전 코드(강원 42, 전북 45, 광주 29, 전남 46)와 구 단위 코드(41111)는
  예전 경계 자료의 이름으로 지금 코드에 잇는다.

경계 원본: 통계청 SGIS 행정동 경계를 가공한 vuski/admdongkor (CC BY 4.0).

실행: python3 scripts/build-korea-districts.py [서버 지역 응답 JSON]
  응답 JSON 을 주면 각 지역의 중심 좌표가 대응된 시군구 경계 안에 드는지 검사한다.
  필요한 것: 인터넷, npx(mapshaper 를 받아 쓴다).
"""

import json
import re
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "src/admin/lib/koreaDistricts.json"
REGION_NAMES = ROOT.parent / "backend/core/core-admin-safety-spot/src/main/resources/region-names.json"

SOURCE = "https://raw.githubusercontent.com/vuski/admdongkor/master/ver{0}/HangJeongDong_ver{0}.geojson"
CURRENT_VERSION = "20260701"
# 강원·전북 특별자치도 출범, 군위군 편입, 광주·전남 통합 전의 코드를 지금 코드에 잇기 위해 함께 읽는다.
OLD_VERSION = "20230101"

METRO_SUFFIXES = ("특별시", "광역시", "특별자치시")
GWANGJU_DISTRICTS = {"동구", "서구", "남구", "북구", "광산구"}
SIDO_RENAMES = {"강원도": "강원특별자치도", "전라북도": "전북특별자치도"}

# 서버 이름표가 부서 이름을 이름 칸에 담은 곳. 코드 순서로 본 자치단체 이름이다.
NAME_FIXES = {
    "3210000": "서초구",
    "3440000": "남구",
    "3830000": "안양시",
    "4050000": "용인시",
    "4090000": "김포시",
    "4530000": "서산시",
    "5380000": "양산시",
    "5400000": "함안군",
    "5690000": "세종시",
    "5880000": "무안군",
    "5900000": "완도군",
    "5825000": "광산구",
}

# 이름으로 못 잇는 예전 코드 — 광주·전남 통합과 인천 개편 전 코드로 아직 데이터가 온다.
# 인천 중구(3490000)·서구(3560000)는 둘로 나뉘어 한 경계에 담을 수 없어 싣지 않는다.
OLD_CODES = {
    "3500000": ("인천광역시", "제물포구"),
    "3590000": ("광주광역시", "동구"),
    "3600000": ("광주광역시", "서구"),
    "3610000": ("광주광역시", "남구"),
    "3620000": ("광주광역시", "북구"),
    "3630000": ("광주광역시", "광산구"),
    "4800000": ("전라남도", "목포시"),
    "4810000": ("전라남도", "여수시"),
    "4820000": ("전라남도", "순천시"),
    "4830000": ("전라남도", "나주시"),
    "4840000": ("전라남도", "광양시"),
    "4850000": ("전라남도", "담양군"),
    "4860000": ("전라남도", "곡성군"),
    "4870000": ("전라남도", "구례군"),
    "4880000": ("전라남도", "고흥군"),
    "4890000": ("전라남도", "보성군"),
    "4900000": ("전라남도", "화순군"),
    "4910000": ("전라남도", "장흥군"),
    "4920000": ("전라남도", "강진군"),
    "4930000": ("전라남도", "해남군"),
    "4940000": ("전라남도", "영암군"),
    "4950000": ("전라남도", "무안군"),
    "4960000": ("전라남도", "함평군"),
    "4970000": ("전라남도", "영광군"),
    "4980000": ("전라남도", "장성군"),
    "4990000": ("전라남도", "완도군"),
    "5000000": ("전라남도", "진도군"),
    "5010000": ("전라남도", "신안군"),
    # 인천 동구(28140)는 통째로 제물포구가 됐다. 같은 해 나뉜 중구·서구와 달리 이름으로 못 찾아 따로 적는다.
    "28140": ("인천광역시", "제물포구"),
    # 인천 남구(28170)는 2018년 미추홀구가 됐고, 함께 읽는 예전 경계(2023년)보다도 오래된 코드다.
    "28170": ("인천광역시", "미추홀구"),
}


def current_sido(sido, name):
    if sido == "전남광주통합특별시":
        return "광주광역시" if name in GWANGJU_DISTRICTS else "전라남도"
    return SIDO_RENAMES.get(sido, sido)


def district_of(properties):
    """행정동 한 곳이 속한 지도 시군구 — 일반시의 구는 시로 올린다."""
    sido_name = properties["sidonm"]
    code = properties["sgg"]
    name = properties["sggnm"]
    city = re.match(r"^(.+?시)(.+구)$", name)
    if city and not sido_name.endswith(METRO_SUFFIXES):
        code = code[:4] + "0"
        name = city.group(1)
    return code, name, current_sido(sido_name, name)


def download(version):
    with urllib.request.urlopen(SOURCE.format(version)) as response:
        return json.load(response)


def dissolve(features, workdir):
    keyed = {"type": "FeatureCollection", "features": features}
    source = workdir / "dong.json"
    target = workdir / "districts.json"
    source.write_text(json.dumps(keyed, ensure_ascii=False))
    subprocess.run(
        ["npx", "-y", "mapshaper@0.6", str(source),
         "-dissolve", "code", "copy-fields=name,sido",
         "-simplify", "4%", "keep-shapes",
         "-filter-slivers", "min-area=1km2",
         "-o", "precision=0.001", "format=geojson", str(target)],
        check=True,
    )
    return json.loads(target.read_text())["features"]


def polygons_of(geometry):
    if geometry["type"] == "Polygon":
        return [geometry["coordinates"]]
    return geometry["coordinates"]


def build():
    current = download(CURRENT_VERSION)
    keyed_features = []
    aliases = {}
    district_by_name = {}
    for feature in current["features"]:
        code, name, sido = district_of(feature["properties"])
        keyed_features.append({
            "type": "Feature",
            "geometry": feature["geometry"],
            "properties": {"code": code, "name": name, "sido": sido},
        })
        district_by_name[(sido, name)] = code
        if feature["properties"]["sgg"] != code:
            aliases[feature["properties"]["sgg"]] = code

    codes_by_name = {}
    for (sido, name), code in district_by_name.items():
        codes_by_name.setdefault(name, []).append(code)

    skipped = set()
    for feature in download(OLD_VERSION)["features"]:
        old_code = feature["properties"]["sgg"]
        old_district_code, name, sido = district_of(feature["properties"])
        code = district_by_name.get((sido, name))
        # 시도를 옮긴 곳(군위군: 경상북도 → 대구광역시)은 이름이 전국에 하나뿐일 때만 이름으로 잇는다.
        if code is None and len(codes_by_name.get(name, [])) == 1:
            code = codes_by_name[name][0]
        # 둘 이상으로 나뉜 곳(인천 중구·서구 등)은 한 경계에 담을 수 없어 잇지 않는다 — 그 행은 표에만 남는다.
        if code is None:
            if old_code not in OLD_CODES:
                skipped.add(f"{old_code} {sido} {name}")
            continue
        if old_code != code:
            aliases[old_code] = code
        # 구가 있던 일반시는 시 단위 코드(45110 전주시)로도 온다.
        if old_district_code != code:
            aliases[old_district_code] = code
    for item in sorted(skipped):
        print("예전 코드를 잇지 않음(나뉜 지역):", item)

    for agency_code, region in json.loads(REGION_NAMES.read_text()).items():
        name = NAME_FIXES.get(agency_code, region["name"])
        sido = current_sido(region["sido"], name)
        code = district_by_name.get((sido, name))
        if code is None:
            raise SystemExit(f"서버 이름표의 지역을 지도에서 못 찾음: {agency_code} {sido} {name}")
        aliases[agency_code] = code

    for old_code, (sido, name) in OLD_CODES.items():
        aliases[old_code] = district_by_name[(sido, name)]

    with tempfile.TemporaryDirectory() as workdir:
        dissolved = dissolve(keyed_features, Path(workdir))
    districts = []
    for feature in dissolved:
        properties = feature["properties"]
        districts.append({
            "code": properties["code"],
            "name": properties["name"],
            "sido": properties["sido"],
            "polygons": polygons_of(feature["geometry"]),
        })
    districts.sort(key=lambda district: district["code"])
    return {"districts": districts, "aliases": dict(sorted(aliases.items()))}


def contains(polygons, lng, lat):
    inside = False
    for polygon in polygons:
        for ring in polygon:
            for index in range(len(ring) - 1):
                x1, y1 = ring[index]
                x2, y2 = ring[index + 1]
                if (y1 > lat) != (y2 > lat) and lng < (x2 - x1) * (lat - y1) / (y2 - y1) + x1:
                    inside = not inside
    return inside


def check(result, regions_path):
    """서버 지역의 중심 좌표가 대응된 시군구 안에 드는지 본다. 중심은 시설 좌표의 평균이라 해안·섬 지역은 바다에 떨어질 수 있다."""
    districts = {district["code"]: district for district in result["districts"]}
    rows = json.loads(Path(regions_path).read_text())
    unmapped = []
    outside = []
    for row in rows:
        code = result["aliases"].get(row["code"], row["code"])
        if code not in districts:
            unmapped.append(row)
            continue
        center = row["center"]
        if center is None:
            continue
        if contains(districts[code]["polygons"], center["lng"], center["lat"]):
            continue
        landed = [d["code"] + " " + d["name"] for d in districts.values()
                  if contains(d["polygons"], center["lng"], center["lat"])]
        outside.append((row["code"], row["sido"], row["name"], code, districts[code]["name"], landed))
    print(f"서버 지역 {len(rows)}행 · 지도에 못 잇는 행 {len(unmapped)}")
    for row in unmapped:
        print("  못 이음:", row["code"], row["sido"], row["name"], row["total"])
    print(f"중심 좌표가 대응 시군구 밖인 행 {len(outside)}")
    for item in outside:
        print("  밖:", *item)


def main():
    result = build()
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
    print(f"{OUTPUT.relative_to(ROOT)} — 시군구 {len(result['districts'])}곳, 대응 코드 {len(result['aliases'])}개,"
          f" {OUTPUT.stat().st_size // 1024}KB")
    if len(sys.argv) > 1:
        check(result, sys.argv[1])


if __name__ == "__main__":
    main()
