import { AlertCircle, CheckCircle2, Loader2, Upload } from 'lucide-react';
import { cn } from '../../common/components/ui/utils';
import { useSafetySpotUpload, type SafetySpotUpload, type UploadCsv } from '../hooks/useSafetySpotUpload';
import { FACILITY_TYPES, safetySpotLabel } from '../lib/safetySpotLabels';
import type { ReactElement } from 'react';
import { UploadStatus } from '../enums/safetySpot';

interface SafetySpotUploadPanelProps {
  onUploaded?: () => void; // 갱신 뒤 다시 부를 것이 없는 화면은 안 넘김
  upload?: UploadCsv; // 테스트만 주입 — 안 넘기면 실제 업로드
}

/**
 * 안심시설 공공데이터 표준 CSV 업로드 패널(관리자) — 종류 선택 + 파일 선택 + 업로드.
 * 백엔드가 종류별 헤더 매핑·좌표변환·디스크 영속·인메모리 교체를 수행한다(재업로드=해당 종류의 파일 데이터 교체, API 지역 데이터는 유지).
 */
export function SafetySpotUploadPanel({ onUploaded, upload }: SafetySpotUploadPanelProps): ReactElement {
  const {
    type,
    file,
    status,
    result,
    errorMessage,
    selectType,
    selectFile,
    startUpload,
  }: SafetySpotUpload = useSafetySpotUpload({ onUploaded, upload });

  return (
    <section
      data-testid="admin-safety-spot-upload"
      className="flex flex-col gap-4 rounded-2xl border border-slate-700 bg-slate-800/60 p-5"
    >
      <div className="flex items-center gap-2">
        <Upload className="h-5 w-5 text-emerald-300" />
        <h3 className="text-base font-bold text-slate-100">CSV 업로드로 시설 데이터 갱신</h3>
      </div>
      <p className="text-xs leading-relaxed text-slate-400">
        공공데이터 표준 CSV(위도/경도 또는 X/Y 좌표)를 올리면 해당 종류의 파일 데이터를 교체합니다. API 로 받은 지역 데이터는 그대로 둡니다.
        좌표계·인코딩은 자동 처리되며, 업로드분은 디스크에 저장돼 재기동 후에도 유지됩니다.
      </p>

      {/* 종류 선택 */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-slate-400">시설 종류</span>
        <div className="flex flex-wrap gap-2" role="group" aria-label="시설 종류 선택">
          {FACILITY_TYPES.map((safetySpotType) => (
            <button
              key={safetySpotType}
              type="button"
              data-testid={`safetySpot-upload-type-${safetySpotType}`}
              aria-pressed={type === safetySpotType}
              onClick={() => selectType(safetySpotType)}
              className={cn(
                'rounded-2xl border px-3 py-1.5 text-sm font-medium transition-colors',
                type === safetySpotType
                  ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                  : 'border-slate-600 bg-slate-900/40 text-slate-300 hover:bg-slate-700',
              )}
            >
              {safetySpotLabel(safetySpotType)}
            </button>
          ))}
        </div>
      </div>

      {/* 파일 선택 + 업로드 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="flex-1">
          <span className="sr-only">CSV 파일 선택</span>
          <input
            type="file"
            accept=".csv,.gz,text/csv,application/gzip"
            data-testid="safety-spot-upload-file"
            onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
            className="block w-full text-sm text-slate-300 file:mr-3 file:rounded-2xl file:border-0 file:bg-slate-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-slate-100 hover:file:bg-slate-500"
          />
        </label>
        <button
          type="button"
          data-testid="safety-spot-upload-submit"
          onClick={() => void startUpload()}
          disabled={!file || status === UploadStatus.UPLOADING}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-emerald-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-400"
        >
          {status === UploadStatus.UPLOADING ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          {status === UploadStatus.UPLOADING ? '업로드 중…' : '업로드'}
        </button>
      </div>

      {/* 결과 */}
      {status === UploadStatus.SUCCESS && result && (
        <div
          data-testid="safety-spot-upload-result"
          className="flex items-center gap-2 rounded-2xl border border-emerald-700/50 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            {safetySpotLabel(result.type)}{' '}
            <b className="tabular-nums">{result.saved.toLocaleString('ko-KR')}</b>건 저장 완료
            {result.skipped > 0 && (
              <span className="text-emerald-300/70">
                {' '}
                · 제외 {result.skipped.toLocaleString('ko-KR')}건(좌표 없음·불량)
              </span>
            )}
            {result.coordSystem && (
              <span className="text-emerald-300/70"> · 좌표계 {result.coordSystem}</span>
            )}
          </span>
        </div>
      )}
      {status === UploadStatus.ERROR && (
        <div
          data-testid="safety-spot-upload-error"
          className="flex items-center gap-2 rounded-2xl border border-red-700/50 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </section>
  );
}
