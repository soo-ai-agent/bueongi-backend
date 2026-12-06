import { useCallback, useState } from 'react';
import { ApiError } from '../../common/utils/apiError';
import { uploadSafetySpotCsv } from '../services/safetySpotUpload';
import type { SafetySpotUploadResult } from '../types/safetySpotUpload';
import { SafetySpotType, UploadStatus } from '../enums/safetySpot';

export type UploadCsv = (type: SafetySpotType, file: File) => Promise<SafetySpotUploadResult>;

export interface SafetySpotUploadParams {
  onUploaded?: () => void; // 갱신 뒤 다시 부를 것이 없는 화면은 안 넘김
  upload?: UploadCsv; // 안 넘기면 실제 uploadSafetySpotCsv
}

export interface SafetySpotUploadState {
  type: SafetySpotType;
  file: File | null;
  status: UploadStatus;
  result: SafetySpotUploadResult | null;
  errorMessage?: string; // 업로드가 실패했을 때만 채워짐
  selectType: (type: SafetySpotType) => void;
  selectFile: (file: File | null) => void;
  startUpload: () => void;
}

const UPLOAD_FAILED_MESSAGE: string = 'CSV 업로드에 실패했어요. 파일 형식을 확인해 주세요.';

export function useSafetySpotUpload({
  onUploaded,
  upload = uploadSafetySpotCsv,
}: SafetySpotUploadParams): SafetySpotUploadState {
  const [type, setType] = useState<SafetySpotType>(SafetySpotType.CCTV);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<UploadStatus>(UploadStatus.IDLE);
  const [result, setResult] = useState<SafetySpotUploadResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);

  const selectFile: (next: File | null) => void = useCallback(function chooseFile(next: File | null): void {
    setFile(next);
    setStatus(UploadStatus.IDLE);
  }, []);

  const startUpload: () => Promise<void> = useCallback(
    async function runUpload(): Promise<void> {
      if (!file || status === UploadStatus.UPLOADING) {
        return;
      }
      setStatus(UploadStatus.UPLOADING);
      setErrorMessage(undefined);
      setResult(null);
      try {
        const uploaded: SafetySpotUploadResult = await upload(type, file);
        setResult(uploaded);
        setStatus(UploadStatus.SUCCESS);
        onUploaded?.();
      } catch (error) {
        setErrorMessage(error instanceof ApiError ? error.userMessage : UPLOAD_FAILED_MESSAGE);
        setStatus(UploadStatus.ERROR);
      }
    },
    [file, status, type, upload, onUploaded],
  );

  return { type, file, status, result, errorMessage, selectType: setType, selectFile, startUpload };
}
