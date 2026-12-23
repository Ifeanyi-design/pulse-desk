export interface DeviceProfile {
  isMobile: boolean;
  isLowMemory: boolean;
  deviceMemoryGb: number | null;
  recommendedModel: 'tiny' | 'base';
  forceLowRamMode: boolean;
}

/**
 * Detects mobile and low-RAM browsers so Whisper AI automatically runs in
 * lightweight quantized (q8) mode and protects Android/iOS tabs from OOM ("Aw, Snap!") crashes.
 */
export function detectDeviceProfile(): DeviceProfile {
  if (typeof navigator === 'undefined') {
    return {
      isMobile: false,
      isLowMemory: false,
      deviceMemoryGb: null,
      recommendedModel: 'tiny',
      forceLowRamMode: false,
    };
  }

  const ua = navigator.userAgent || '';
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(ua);
  const isNarrowTouch =
    typeof window !== 'undefined' &&
    window.innerWidth < 768 &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  const isMobile = isMobileUa || isNarrowTouch;
  const memRaw = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const deviceMemoryGb =
    typeof memRaw === 'number' && Number.isFinite(memRaw) ? memRaw : null;

  // Android Chrome tabs often hit per-tab OOM around ~300-450MB on <= 6GB RAM phones
  const isLowMemory =
    isMobile || (deviceMemoryGb !== null && deviceMemoryGb <= 4);

  return {
    isMobile,
    isLowMemory,
    deviceMemoryGb,
    recommendedModel: 'tiny',
    forceLowRamMode: isLowMemory,
  };
}
