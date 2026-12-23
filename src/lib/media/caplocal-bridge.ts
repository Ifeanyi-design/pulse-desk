/**
 * Caplocal Browser Media Engine Bridge
 * Integrates client-side video/audio processing (compress, trim, resize, subtitle burn-in,
 * audio extraction) directly into Pulse Desk's Media Library & Create Studio before R2 upload.
 */

export type AspectRatioPreset = "9:16" | "4:5" | "1:1" | "16:9";

export interface PlatformMediaPreset {
  aspectRatio: AspectRatioPreset;
  width: number;
  height: number;
  maxDurationSec: number;
  maxBitrateKbps: number;
  audioCodec: "aac";
}

export const SOCIAL_VIDEO_PRESETS: Record<string, PlatformMediaPreset> = {
  INSTAGRAM_REELS: { aspectRatio: "9:16", width: 1080, height: 1920, maxDurationSec: 90, maxBitrateKbps: 5000, audioCodec: "aac" },
  TIKTOK: { aspectRatio: "9:16", width: 1080, height: 1920, maxDurationSec: 600, maxBitrateKbps: 6000, audioCodec: "aac" },
  YOUTUBE_SHORTS: { aspectRatio: "9:16", width: 1080, height: 1920, maxDurationSec: 180, maxBitrateKbps: 8000, audioCodec: "aac" },
  LINKEDIN_VERTICAL: { aspectRatio: "4:5", width: 1080, height: 1350, maxDurationSec: 600, maxBitrateKbps: 5000, audioCodec: "aac" },
  X_FEED: { aspectRatio: "16:9", width: 1280, height: 720, maxDurationSec: 140, maxBitrateKbps: 5000, audioCodec: "aac" },
};

export interface CaplocalJobOptions {
  file: File;
  trimStartSec?: number;
  trimEndSec?: number;
  targetPreset?: keyof typeof SOCIAL_VIDEO_PRESETS;
  compressCrf?: number; // 18 (high quality) to 32 (small file)
  extractAudioOnly?: boolean; // Useful for feeding audio into AI transcription -> multi-platform posts
  subtitleSrt?: string;
}

/**
 * Generates deterministic FFmpeg.wasm arguments compatible with Caplocal's client worker.
 */
export function buildCaplocalFfmpegArgs(options: CaplocalJobOptions, inputName: string, outputName: string): string[] {
  const args: string[] = [];

  if (options.trimStartSec !== undefined) {
    args.push("-ss", String(options.trimStartSec));
  }

  args.push("-i", inputName);

  if (options.trimEndSec !== undefined) {
    args.push("-to", String(options.trimEndSec));
  }

  if (options.extractAudioOnly) {
    args.push("-vn", "-acodec", "libmp3lame", "-q:a", "4", outputName);
    return args;
  }

  const filters: string[] = [];
  if (options.targetPreset) {
    const preset = SOCIAL_VIDEO_PRESETS[options.targetPreset];
    filters.push(
      `scale=${preset.width}:${preset.height}:force_original_aspect_ratio=increase`,
      `crop=${preset.width}:${preset.height}`
    );
  }

  if (filters.length > 0) {
    args.push("-vf", filters.join(","));
  }

  args.push(
    "-c:v",
    "libx264",
    "-crf",
    String(options.compressCrf ?? 24),
    "-preset",
    "veryfast",
    "-c:a",
    "aac",
    "-movflags",
    "+faststart",
    outputName
  );

  return args;
}
