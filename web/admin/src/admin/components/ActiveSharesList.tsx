import { Clock, Eye, MapPin, Navigation } from 'lucide-react';
import { Link, useInRouterContext } from 'react-router';
import { Tag } from '../../common/components/ui/Tag';
import { cn } from '../../common/components/ui/utils';
import { formatUpdatedAt, isLocationStale } from '../../share/lib/locationFreshness';
import { TTL_IMMINENT_SECONDS, formatLatLng, formatTtl } from '../lib/activeShareFormat';
import type { ActiveShareSession } from '../types/shareStatus';
import type { ReactElement } from 'react';
import { TagVariant } from '../../common/enums/tag';

interface ActiveSharesListProps {
  sessions: ActiveShareSession[];
  now?: number;
}

function ActiveSharesEmpty(): ReactElement {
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

function ActiveShareRow({ session, now }: { session: ActiveShareSession; now: number }): ReactElement {
  const iso: string | null =
    session.updatedAtMs === null ? null : new Date(session.updatedAtMs).toISOString();
  const staleWithTime: boolean = session.updatedAtMs !== null && isLocationStale(iso, now);
  const hasLocation: boolean = session.lat !== null && session.lng !== null;
  const imminent: boolean = session.ttlSeconds < TTL_IMMINENT_SECONDS;
  const tokenLabel: string = session.token.slice(0, 8);
  const inRouter: boolean = useInRouterContext();
  const canOpenPreview: boolean = hasLocation && inRouter;
  const locationLabel: JSX.Element = (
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
          <Tag variant={TagVariant.MINT} icon={<Eye />}>
            보호자 시청 중
          </Tag>
        ) : (
          <Tag variant={TagVariant.DEFAULT}>보호자 대기</Tag>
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

export function ActiveSharesList({ sessions, now = Date.now() }: ActiveSharesListProps): ReactElement {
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
