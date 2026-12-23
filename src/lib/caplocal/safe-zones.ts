import type { SafeZonePlatform } from '@/types/captions';

export interface SafeZoneSpec {
  id: Exclude<SafeZonePlatform, 'none'>;
  label: string;
  shortLabel: string;
  /** Top blocked bar (% of frame height). */
  topPct: number;
  /** Bottom blocked region for username/caption/audio (% of frame height). */
  bottomPct: number;
  /** Right blocked column width for Like/Comment/Share icons (% of frame width). */
  rightPct: number;
  /** Start Y of right icon stack (% of frame height). */
  rightStartYPct: number;
  /** End Y of right icon stack (% of frame height). */
  rightEndYPct: number;
  recommendedYMinPct: number;
  recommendedYMaxPct: number;
}

export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
}

export interface ComputedSafeZones {
  blockedRects: PixelRect[];
  recommendedBand: PixelRect;
}

export const SAFE_ZONE_SPECS: Record<Exclude<SafeZonePlatform, 'none'>, SafeZoneSpec> = {
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    shortLabel: 'TikTok',
    topPct: 12,
    bottomPct: 22,
    rightPct: 15,
    rightStartYPct: 40,
    rightEndYPct: 82,
    recommendedYMinPct: 66,
    recommendedYMaxPct: 74,
  },
  reels: {
    id: 'reels',
    label: 'Instagram Reels',
    shortLabel: 'Reels',
    topPct: 14,
    bottomPct: 24,
    rightPct: 14,
    rightStartYPct: 50,
    rightEndYPct: 80,
    recommendedYMinPct: 64,
    recommendedYMaxPct: 72,
  },
  shorts: {
    id: 'shorts',
    label: 'YouTube Shorts',
    shortLabel: 'Shorts',
    topPct: 12,
    bottomPct: 20,
    rightPct: 14,
    rightStartYPct: 48,
    rightEndYPct: 82,
    recommendedYMinPct: 68,
    recommendedYMaxPct: 75,
  },
};

/**
 * Computes exact pixel rectangles for blocked UI zones and the recommended
 * caption safe band for any frame dimensions.
 */
export function computeSafeZoneRects(
  width: number,
  height: number,
  platform: SafeZonePlatform,
): ComputedSafeZones | null {
  if (platform === 'none' || width <= 0 || height <= 0) {
    return null;
  }

  const spec = SAFE_ZONE_SPECS[platform];
  const topHeight = Math.round((height * spec.topPct) / 100);
  const bottomHeight = Math.round((height * spec.bottomPct) / 100);
  const rightWidth = Math.round((width * spec.rightPct) / 100);
  const rightY = Math.round((height * spec.rightStartYPct) / 100);
  const rightBottomY = Math.min(
    height - bottomHeight,
    Math.round((height * spec.rightEndYPct) / 100),
  );
  const rightHeight = Math.max(0, rightBottomY - rightY);

  const recTop = Math.round((height * (spec.recommendedYMinPct - 3)) / 100);
  const recBottom = Math.round((height * (spec.recommendedYMaxPct + 3)) / 100);
  const horizontalPad = Math.round(width * 0.06);

  return {
    blockedRects: [
      {
        x: 0,
        y: 0,
        width,
        height: topHeight,
        label: 'Top bar',
      },
      {
        x: 0,
        y: height - bottomHeight,
        width,
        height: bottomHeight,
        label: 'Username, caption, audio',
      },
      {
        x: width - rightWidth,
        y: rightY,
        width: rightWidth,
        height: rightHeight,
        label: 'Icons',
      },
    ],
    recommendedBand: {
      x: horizontalPad,
      y: recTop,
      width: Math.max(0, width - rightWidth - horizontalPad * 1.5),
      height: Math.max(0, recBottom - recTop),
      label: 'Safe place for captions',
    },
  };
}

/**
 * Checks whether a caption vertical position (Y%) sits safely clear of top and bottom UI bars.
 */
export function isCaptionInSafeZone(
  positionYPct: number,
  platform: SafeZonePlatform,
): { safe: boolean; reason?: string } {
  if (platform === 'none') {
    return { safe: true };
  }

  const spec = SAFE_ZONE_SPECS[platform];
  const maxSafeY = 100 - spec.bottomPct;

  if (positionYPct < spec.topPct) {
    return {
      safe: false,
      reason: `Captions at ${positionYPct}% may be covered by the ${spec.label} top bar (top ${spec.topPct}%).`,
    };
  }

  if (positionYPct > maxSafeY) {
    return {
      safe: false,
      reason: `Captions at ${positionYPct}% may be covered by the ${spec.label} bottom bar (bottom ${spec.bottomPct}%).`,
    };
  }

  return { safe: true };
}
