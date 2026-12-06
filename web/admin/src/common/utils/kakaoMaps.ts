function readViteEnv(name: keyof ImportMetaEnv): string {
  const fromImportMeta: unknown = import.meta.env[name];
  if (typeof fromImportMeta === 'string') {
    return fromImportMeta;
  }
  const fromProcess: string | undefined =
    typeof process !== 'undefined' ? process.env[name] : undefined;
  if (typeof fromProcess === 'string') {
    return fromProcess;
  }
  return '';
}

export function getKakaoJsKey(): string {
  return readViteEnv('VITE_KAKAO_JS_KEY');
}

export function isKakaoMapsReady(): boolean {
  return typeof window !== 'undefined' && !!window.kakao?.maps?.Map;
}

export function isKakaoServicesReady(): boolean {
  return typeof window !== 'undefined' && !!window.kakao?.maps?.services?.Geocoder;
}

export async function loadKakaoServices(): Promise<KakaoMapsServices | null> {
  if (!(await loadKakaoMaps())) {
    return null;
  }
  const services: KakaoMapsServices | undefined =
    typeof window !== 'undefined' ? window.kakao?.maps?.services : undefined;
  return services?.Geocoder ? services : null;
}

let mapsLoading: Promise<boolean> | null = null;

const SDK_LOAD_TIMEOUT_MS: number = 8000;

export function loadKakaoMaps(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  if (isKakaoMapsReady()) {
    return Promise.resolve(true);
  }
  if (mapsLoading) {
    return mapsLoading;
  }

  const jsKey: string = getKakaoJsKey();
  if (!jsKey) {
    return Promise.resolve(false);
  }

  mapsLoading = new Promise<boolean>((resolve) => {
    let settled: boolean = false;
    let timeoutId: number | null = null;

    const finish = (loaded: boolean): void => {
      if (settled) {
        return;
      }
      settled = true;
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      if (!loaded) {
        mapsLoading = null;
      }
      resolve(loaded);
    };

    const armTimeout = (): void => {
      timeoutId = window.setTimeout(() => {
        if (!isKakaoMapsReady()) {
          finish(false);
        }
      }, SDK_LOAD_TIMEOUT_MS);
    };

    const existing: HTMLScriptElement | null =
      document.querySelector<HTMLScriptElement>('script[data-kakao-maps]');
    if (existing) {
      armTimeout();
      if (window.kakao?.maps?.load) {
        window.kakao.maps.load(() => finish(true));
      } else {
        existing.addEventListener(
          'load',
          () => {
            if (window.kakao?.maps?.load) {
              window.kakao.maps.load(() => finish(true));
            } else {
              finish(false);
            }
          },
          { once: true },
        );
        existing.addEventListener('error', () => finish(false), { once: true });
      }
      return;
    }

    const script: HTMLScriptElement = document.createElement('script');
    script.dataset.kakaoMaps = '1';
    script.async = true;
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${jsKey}&autoload=false&libraries=services`;

    armTimeout();

    script.onload = () => {
      if (window.kakao?.maps?.load) {
        window.kakao.maps.load(() => finish(true));
      } else {
        finish(false);
      }
    };
    script.onerror = () => {
      finish(false);
    };
    document.head.appendChild(script);
  });

  return mapsLoading;
}

export function __resetKakaoMapsLoaderForTest(): void {
  mapsLoading = null;
}
