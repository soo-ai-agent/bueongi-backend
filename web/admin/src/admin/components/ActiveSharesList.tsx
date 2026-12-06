import { Clock, Eye, MapPin, Navigation } from 'lucide-react';
import { Link, useInRouterContext } from 'react-router';
import { Tag } from '../../common/components/ui/Tag';
import { cn } from '../../common/components/ui/utils';
import { formatUpdatedAt, isLocationStale } from '../../share/lib/locationFreshness';
import type { ActiveShareSession } from '../types/shareStatus';

/**
 * 현재 이동 중(활성)인 위치공유 세션 목록(관리자). 프레젠테이션 전용 — 데이터는 부모가 소유하고 props로 내린다.
 * 세션별로 마지막 위치·상대 갱신시간·남은 TTL·보호자 시청 여부를 그린다.
 * 상대시간/신선도 표기는 보호자 화면과 동일 규칙(share/lib/locationFreshness)을 재사용한다.
 *
 * 보호자 URL(`/share/{token}`)로 나가는 링크는 두지 않는다 — 그 조회는 시청자로 집계돼
 * 사용자 앱에 "부엉이 동행 중"이 뜬다. 상세는 비집계 관리자 경로(`/admin/share/sessions/{token}`)뿐이다.
 * `now`는 상대시간·TTL 임박 판정 기준시각으로, 기본은 렌더 시점(Date.now()). 테스트는 고정값을 주입한다.
 */

/** 남은 TTL이 이 값 미만이면 곧 만료로 강조한다(분 단위 표기와 별개의 색 강조 기준). */
export const TTL_IMMINENT_SECONDS: number = 5 * 60;

/** 남은 초를 사람이 읽는 문구로. 60초 미만은 초로, 그 이상은 분으로 내림 표기한다. */
export function formatTtl(ttlSeconds: number): string {
  const safe: number = Math.max(0, Math.trunc(ttlSeconds));
  if (safe < 60) {
    return `${safe}초 남음`;
  }
  return `${Math.floor(safe / 60)}분 남음`;
}

/** 좌표를 소수 5자리로 표기하되, 아직 위치를 못 받았으면(둘 중 하나라도 null) 안내 문구로. */
export function formatLatLng(lat: number | null, lng: number | null): string {
  if (lat === null || lng === null) {
    return '위치 수신 전';
  }
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

interface ActiveSharesListProps {
  sessions: ActiveShareSession[];
  // 안 넘기면 Date.now()
  now?: number;
}

/** 이동 중인 세션이 하나도 없을 때의 안내(에러가 아니라 정상 신호). */
function ActiveSharesEmpty() {
  return (
    <div
      data-testid="admin-active-shares-empty"
      className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/60 py-8 text-center text-slate-400"
    >
      <Navigation className="h-6 w-6" />
      <p className="text-sm">지금 공유 중(이동 중)인 사용자가 없습니다.</p>
      <p className="text-xs text-slate-500">
        사용자가 위치공유를 시작하면 여기에 실시간으로 나타나요.
      </p>
    </div>
  );
}

function ActiveShareRow({ session, now }: { session: ActiveShareSession; now: number }) {
  const iso: string | null =
    session.updatedAtMs === null ? null : new Date(session.updatedAtMs).toISOString();
  const staleWithTime = session.updatedAtMs !== null && isLocationStale(iso, now);
  const hasLocation = session.lat !== null && session.lng !== null;
  const imminent = session.ttlSeconds < TTL_IMMINENT_SECONDS;
  const tokenLabel: string = session.token.slice(0, 8);
  // 위치를 받은 세션은 좌표를 눌러 앱 내 상세(GuardianShare 재사용)로 이동한다.
  // Router 밖(격리 렌더/스토리)에서도 안전하도록 컨텍스트가 있을 때만 Link로 감싼다(없으면 표시만).
  const inRouter = useInRouterContext();
  const canOpenPreview = hasLocation && inRouter;
  const locationLabel = (
    <>
      <MapPin className="h-3.5 w-3.5" />
      {formatLatLng(session.lat, session.lng)}
    </>
  );

  return (
    <li className="flex flex-col gap-2 rounded-2xl border border-slate-700 bg-slate-800/60 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-slate-400">{`#${tokenLabel}`}</span>
        {session.viewerActive ? (
          <Tag variant="mint" icon={<Eye />}>
            보호자 시청 중
          </Tag>
        ) : (
          <Tag variant="default">보호자 대기</Tag>
        )}
        <span
          className={cn(
            'ml-auto text-xs font-semibold tabular-nums',
            imminent ? 'text-amber-300' : 'text-slate-400',
          )}
        >
          {formatTtl(session.ttlSeconds)}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        {canOpenPreview ? (
          <Link
            to={`/admin/share/sessions/${session.token}`}
            data-testid="admin-active-share-location-link"
            className="inline-flex items-center gap-1 rounded text-slate-200 underline-offset-2 hover:text-emerald-300 hover:underline"
          >
            {locationLabel}
          </Link>
        ) : (
          <span
            className={cn(
              'inline-flex items-center gap-1',
              hasLocation ? 'text-slate-200' : 'text-slate-500',
            )}
          >
            {locationLabel}
          </span>
        )}
        <span
          className={cn(
            'inline-flex items-center gap-1',
            staleWithTime ? 'text-amber-300' : 'text-slate-400',
          )}
        >
          <Clock className="h-3.5 w-3.5" />
          {formatUpdatedAt(iso, now)}
          {staleWithTime && <span className="text-slate-500">(갱신 지연)</span>}
        </span>
      </div>

    </li>
  );
}

export function ActiveSharesList({ sessions, now = Date.now() }: ActiveSharesListProps) {
  return (
    <section data-testid="admin-active-shares" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold text-slate-400">이동 중인 공유 세션</h3>
        <span className="text-xs tabular-nums text-slate-400">{`총 ${sessions.length.toLocaleString('ko-KR')}건`}</span>
      </div>
      {sessions.length === 0 ? (
        <ActiveSharesEmpty />
      ) : (
        <ol data-testid="admin-active-shares-list" className="flex flex-col gap-2">
          {sessions.map((session) => (
            <ActiveShareRow key={session.token} session={session} now={now} />
          ))}
        </ol>
      )}
    </section>
  );
}
