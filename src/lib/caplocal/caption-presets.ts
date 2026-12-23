import type {
  CaptionAnimationMode,
  CaptionFontPreset,
  CaptionPresetId,
  CaptionStyleConfig,
} from '@/types/captions';

export const CAPTION_FONT_OPTIONS: ReadonlyArray<{
  id: CaptionFontPreset;
  label: string;
  fontFamily: string;
}> = [
  {
    id: 'bold-sans',
    label: 'Bold Impact',
    fontFamily: '"Montserrat", "Inter", system-ui, sans-serif',
  },
  {
    id: 'modern-clean',
    label: 'Clean Sans',
    fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
  },
  {
    id: 'editorial-serif',
    label: 'Editorial Serif',
    fontFamily: 'Georgia, "Times New Roman", serif',
  },
  {
    id: 'tech-mono',
    label: 'Tech Mono',
    fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
];

export const CAPTION_ANIMATION_OPTIONS: ReadonlyArray<{
  id: CaptionAnimationMode;
  label: string;
  hint: string;
}> = [
  { id: 'pop', label: 'Pop', hint: 'Active word punches up smoothly' },
  { id: 'bounce', label: 'Bounce', hint: 'Active word jumps with energy' },
  { id: 'glow', label: 'Neon Glow', hint: 'Luminous halo on spoken word' },
  { id: 'reveal', label: 'Word Reveal', hint: 'Upcoming words fade in as spoken' },
  { id: 'none', label: 'Static', hint: 'Color highlight only, zero motion' },
];

export const HIGHLIGHT_COLOR_SWATCHES: ReadonlyArray<{
  label: string;
  color: string;
}> = [
  { label: 'Hormozi Gold', color: '#FACC15' },
  { label: 'Beast Lime', color: '#4ADE80' },
  { label: 'Electric Cyan', color: '#22D3EE' },
  { label: 'Hot Pink', color: '#F472B6' },
  { label: 'Indigo Pill', color: '#6366F1' },
  { label: 'Sunset Coral', color: '#FB7185' },
  { label: 'Pure White', color: '#FFFFFF' },
];

export function resolveCaptionFontFamily(fontPreset: CaptionFontPreset): string {
  return (
    CAPTION_FONT_OPTIONS.find((opt) => opt.id === fontPreset)?.fontFamily ??
    '"Montserrat", "Inter", system-ui, sans-serif'
  );
}

export interface CaptionPresetDefinition {
  id: CaptionPresetId;
  name: string;
  shortLabel: string;
  badge?: string;
  description: string;
  fontPreset: CaptionFontPreset;
  fontWeight: number;
  uppercase: boolean;
  italic: boolean;
  primaryColor: string;
  highlightColor: string;
  strokeColor: string;
  strokeWidthPct: number;
  shadowIntensity: number;
  backgroundOpacity: number;
  animation: CaptionAnimationMode;
  /** Pill drawn behind the active word (Karaoke Pill style). */
  activeWordPillBg?: string;
  activeWordTextColor?: string;
  /** Glass card border when backgroundOpacity > 0 or frosted glass style. */
  glassBorderColor?: string;
  /** Active word gradient stops (Sunset Glow). */
  activeGradientColors?: [string, string, string];
  /** Sticker-style outer cutout border drawn behind main stroke (Comic Sticker). */
  doubleStrokeOuterColor?: string;
  /** Hard 3D comic drop shadow offset ratio (Beast Slam). */
  hardShadowOffsetRatio?: number;
  /** Playful slight tilt in degrees on the active spoken word. */
  activeWordTiltDeg?: number;
  /** Glow mode flag for luminous neon bloom. */
  neonBloom?: boolean;
  previewSample: {
    prefix: string;
    highlight: string;
  };
}

export const CAPTION_PRESETS: Record<CaptionPresetId, CaptionPresetDefinition> = {
  'hormozi-pop': {
    id: 'hormozi-pop',
    name: 'Hormozi Pop',
    shortLabel: 'Hormozi',
    badge: 'Viral',
    description:
      'Bold uppercase with punchy yellow active-word pop and crisp black outline.',
    fontPreset: 'bold-sans',
    fontWeight: 900,
    uppercase: true,
    italic: false,
    primaryColor: '#FFFFFF',
    highlightColor: '#FACC15',
    strokeColor: '#000000',
    strokeWidthPct: 68,
    shadowIntensity: 70,
    backgroundOpacity: 0,
    animation: 'pop',
    previewSample: { prefix: 'STOP', highlight: 'PAYING' },
  },
  'beast-slam': {
    id: 'beast-slam',
    name: 'Beast Slam',
    shortLabel: 'Beast Slam',
    badge: 'New',
    description:
      'Ultra-heavy impact text with 3D hard drop shadow, energetic bounce, and tilted active-word punch.',
    fontPreset: 'bold-sans',
    fontWeight: 900,
    uppercase: true,
    italic: true,
    primaryColor: '#FFFFFF',
    highlightColor: '#4ADE80',
    strokeColor: '#000000',
    strokeWidthPct: 86,
    shadowIntensity: 90,
    backgroundOpacity: 0,
    animation: 'bounce',
    hardShadowOffsetRatio: 0.1,
    activeWordTiltDeg: -2.4,
    previewSample: { prefix: 'WIN', highlight: 'BIG' },
  },
  'karaoke-pill': {
    id: 'karaoke-pill',
    name: 'Karaoke Pill',
    shortLabel: 'Karaoke',
    description:
      'High-contrast rounded highlight pill tracking every spoken word smoothly.',
    fontPreset: 'bold-sans',
    fontWeight: 800,
    uppercase: false,
    italic: false,
    primaryColor: '#FFFFFF',
    highlightColor: '#6366F1',
    strokeColor: '#000000',
    strokeWidthPct: 24,
    shadowIntensity: 55,
    backgroundOpacity: 0,
    animation: 'pop',
    activeWordPillBg: '#6366F1',
    activeWordTextColor: '#FFFFFF',
    previewSample: { prefix: 'Stop', highlight: 'paying' },
  },
  'neon-creator': {
    id: 'neon-creator',
    name: 'Neon Creator',
    shortLabel: 'Neon Glow',
    description:
      'Vibrant double-layer cyan & magenta neon bloom built for tech, gaming, and commentary.',
    fontPreset: 'bold-sans',
    fontWeight: 800,
    uppercase: false,
    italic: false,
    primaryColor: '#22D3EE',
    highlightColor: '#F472B6',
    strokeColor: '#090D16',
    strokeWidthPct: 42,
    shadowIntensity: 95,
    backgroundOpacity: 0,
    animation: 'glow',
    neonBloom: true,
    previewSample: { prefix: 'Next', highlight: 'level' },
  },
  'sunset-glow': {
    id: 'sunset-glow',
    name: 'Sunset Gradient',
    shortLabel: 'Sunset',
    badge: 'New',
    description:
      'Live coral-to-gold gradient fill on the active word with soft cinematic shadow.',
    fontPreset: 'bold-sans',
    fontWeight: 900,
    uppercase: true,
    italic: false,
    primaryColor: '#F8FAFC',
    highlightColor: '#FB7185',
    strokeColor: '#1E1B4B',
    strokeWidthPct: 48,
    shadowIntensity: 80,
    backgroundOpacity: 0,
    animation: 'pop',
    activeGradientColors: ['#FB7185', '#FACC15', '#F472B6'],
    previewSample: { prefix: 'PURE', highlight: 'MAGIC' },
  },
  'word-reveal': {
    id: 'word-reveal',
    name: 'Word Reveal',
    shortLabel: 'Reveal',
    badge: 'New',
    description:
      'Progressive TikTok retention style where upcoming words stay soft and snap bright as spoken.',
    fontPreset: 'modern-clean',
    fontWeight: 800,
    uppercase: false,
    italic: false,
    primaryColor: '#FFFFFF',
    highlightColor: '#FBBF24',
    strokeColor: '#000000',
    strokeWidthPct: 35,
    shadowIntensity: 75,
    backgroundOpacity: 0,
    animation: 'reveal',
    previewSample: { prefix: 'Watch', highlight: 'this' },
  },
  'frosted-glass': {
    id: 'frosted-glass',
    name: 'Frosted Glass',
    shortLabel: 'Glass Box',
    badge: 'New',
    description:
      'Sleek dark frosted glass card with luminous border—made for podcasts and business Reels.',
    fontPreset: 'modern-clean',
    fontWeight: 700,
    uppercase: false,
    italic: false,
    primaryColor: '#F8FAFC',
    highlightColor: '#38BDF8',
    strokeColor: '#000000',
    strokeWidthPct: 0,
    shadowIntensity: 35,
    backgroundOpacity: 62,
    animation: 'pop',
    glassBorderColor: 'rgba(255, 255, 255, 0.24)',
    previewSample: { prefix: 'Studio', highlight: 'clean' },
  },
  'comic-sticker': {
    id: 'comic-sticker',
    name: 'Comic Sticker',
    shortLabel: 'Sticker',
    badge: 'New',
    description:
      'Double-outline sticker cutout (white outer border + bold black stroke) with playful tilt.',
    fontPreset: 'bold-sans',
    fontWeight: 900,
    uppercase: true,
    italic: false,
    primaryColor: '#FDE047',
    highlightColor: '#F43F5E',
    strokeColor: '#0F172A',
    strokeWidthPct: 72,
    shadowIntensity: 65,
    backgroundOpacity: 0,
    animation: 'bounce',
    doubleStrokeOuterColor: '#FFFFFF',
    activeWordTiltDeg: 2.2,
    previewSample: { prefix: 'BOOM', highlight: 'POP!' },
  },
  'clean-minimal': {
    id: 'clean-minimal',
    name: 'Clean Minimal',
    shortLabel: 'Minimal',
    description:
      'Crisp editorial typography with subtle drop shadow for storytelling and talking-head clips.',
    fontPreset: 'editorial-serif',
    fontWeight: 700,
    uppercase: false,
    italic: true,
    primaryColor: '#F8FAFC',
    highlightColor: '#38BDF8',
    strokeColor: '#000000',
    strokeWidthPct: 0,
    shadowIntensity: 65,
    backgroundOpacity: 0,
    animation: 'none',
    previewSample: { prefix: 'Stay', highlight: 'focused' },
  },
  'classic-subtitle': {
    id: 'classic-subtitle',
    name: 'Classic Bar',
    shortLabel: 'Classic',
    description:
      'High-contrast translucent black lower-third bar for guaranteed readability on any footage.',
    fontPreset: 'modern-clean',
    fontWeight: 600,
    uppercase: false,
    italic: false,
    primaryColor: '#F8FAFC',
    highlightColor: '#FDE047',
    strokeColor: '#000000',
    strokeWidthPct: 0,
    shadowIntensity: 20,
    backgroundOpacity: 78,
    animation: 'none',
    previewSample: { prefix: 'Clear', highlight: 'subtitles' },
  },
};

export const CAPTION_PRESET_LIST: CaptionPresetDefinition[] = [
  CAPTION_PRESETS['hormozi-pop'],
  CAPTION_PRESETS['beast-slam'],
  CAPTION_PRESETS['karaoke-pill'],
  CAPTION_PRESETS['neon-creator'],
  CAPTION_PRESETS['sunset-glow'],
  CAPTION_PRESETS['word-reveal'],
  CAPTION_PRESETS['frosted-glass'],
  CAPTION_PRESETS['comic-sticker'],
  CAPTION_PRESETS['clean-minimal'],
  CAPTION_PRESETS['classic-subtitle'],
];

export function createDefaultStyleConfig(
  presetId: CaptionPresetId = 'hormozi-pop',
): CaptionStyleConfig {
  const preset = CAPTION_PRESETS[presetId];
  return {
    preset: preset.id,
    fontSizePct: 5.8,
    positionXPct: 50,
    positionYPct: 70,
    uppercase: preset.uppercase,
    italic: preset.italic,
    primaryColor: preset.primaryColor,
    highlightColor: preset.highlightColor,
    strokeColor: preset.strokeColor,
    strokeWidthPct: preset.strokeWidthPct,
    shadowIntensity: preset.shadowIntensity,
    backgroundOpacity: preset.backgroundOpacity,
    animation: preset.animation,
    fontPreset: preset.fontPreset,
    autoEmoji: false,
    maxWordsPerLine: 4,
  };
}

/**
 * Applies a preset's full aesthetic while preserving the creator's custom layout/position.
 */
export function applyPresetToStyle(
  current: CaptionStyleConfig,
  presetId: CaptionPresetId,
): CaptionStyleConfig {
  const preset = CAPTION_PRESETS[presetId];
  return {
    ...current,
    preset: preset.id,
    uppercase: preset.uppercase,
    italic: preset.italic,
    primaryColor: preset.primaryColor,
    highlightColor: preset.highlightColor,
    strokeColor: preset.strokeColor,
    strokeWidthPct: preset.strokeWidthPct,
    shadowIntensity: preset.shadowIntensity,
    backgroundOpacity: preset.backgroundOpacity,
    animation: preset.animation,
    fontPreset: preset.fontPreset,
  };
}
