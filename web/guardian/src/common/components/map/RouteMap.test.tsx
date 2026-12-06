import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { RouteMap } from './RouteMap';
import { poiMarkerHtml, livePositionMarkerHtml } from '../../lib/routeMapMarkers';
import { RouteMapRouteType, RouteMapPoiType } from '../../enums/route';

describe('RouteMap (폴백)', () => {
  it('SDK 미초기화 시 route-map 컨테이너와 MapMock 폴백을 함께 렌더한다', () => {
    const html: string = renderToString(
      <RouteMap
        origin={{ lat: 37.5, lng: 127.0 }}
        destination={{ lat: 37.51, lng: 127.03 }}
        showRoute
        routeType={RouteMapRouteType.SAFE}
        pois={[{ type: RouteMapPoiType.CCTV, x: 40, y: 60, lat: 37.505, lng: 127.01 }]}
      />,
    );

    expect(html).toContain('data-testid="route-map"');
    expect(html).toContain('data-testid="map-mock"');
  });

  it('좌표 없이도 크래시 없이 렌더된다', () => {
    const html: string = renderToString(<RouteMap pois={[{ type: RouteMapPoiType.END, x: 50, y: 50 }]} />);
    expect(html).toContain('data-testid="map-mock"');
  });
});

describe('poiMarkerHtml (실지도 마커 구분 아이콘)', () => {
  it('CCTV·비상벨·안심집·지구대 마커가 서로 다른 글리프로 그려진다', () => {
    const cctv: string = poiMarkerHtml(RouteMapPoiType.CCTV);
    const bell: string = poiMarkerHtml(RouteMapPoiType.BELL);
    const safehouse: string = poiMarkerHtml(RouteMapPoiType.SAFEHOUSE);
    const police: string = poiMarkerHtml(RouteMapPoiType.POLICE);

    for (const html of [cctv, bell, safehouse, police]) {
      expect(html).toContain('<svg');
    }
    expect(new Set([cctv, bell, safehouse, police]).size).toBe(4);

    expect(cctv).toContain('data-poi="cctv"');
    expect(bell).toContain('data-poi="bell"');
    expect(safehouse).toContain('data-poi="safehouse"');
    expect(police).toContain('data-poi="police"');
  });

  it('안심집(B-2) 마커는 영업시간이 아닌 지정 상태임을 라벨로 안내한다', () => {
    expect(poiMarkerHtml(RouteMapPoiType.SAFEHOUSE)).toContain('지정 상태');
  });

  it('출발/도착은 글리프 없는 점 마커로 둔다', () => {
    expect(poiMarkerHtml(RouteMapPoiType.START)).not.toContain('<svg');
    expect(poiMarkerHtml(RouteMapPoiType.END)).not.toContain('<svg');
  });
});

describe('livePositionMarkerHtml (실시간 위치 마커)', () => {
  it('모바일 앱과 같은 부엉이 애니메이션 이미지 + 부유·그림자로 표시한다', () => {
    const html: string = livePositionMarkerHtml();
    expect(html).toContain('data:image/webp;base64,');
    expect(html).toContain('owl-marker-body');
    expect(html).toContain('owl-marker-shadow');
    expect(html).toContain('var(--map-heading');
  });
});

describe('poiMarkerHtml (출발·도착 라벨 핀)', () => {
  it('출발·도착을 글자 배지 핀으로 그린다(앱과 같은 모양)', () => {
    expect(poiMarkerHtml(RouteMapPoiType.START)).toContain('출발');
    expect(poiMarkerHtml(RouteMapPoiType.END)).toContain('도착');
    expect(poiMarkerHtml(RouteMapPoiType.END)).toContain('calc(-100% + 6px)');
  });
});
