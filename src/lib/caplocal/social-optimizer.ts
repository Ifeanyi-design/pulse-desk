import { isWebCodecsSupported } from "@/lib/caplocal/mp4-exporter";
import { emitProcessingState } from "@/lib/caplocal/holiday-season";
import type { VideoToolResult } from "@/lib/caplocal/video-tools";

export type SocialPlatformId = 'tiktok' | 'reels' | 'shorts' | 'x';
export type OptimizerResolutionCap = 'source' | '1080' | '720';
export type OptimizerFpsMode = 'keep' | 'cap60' | 'cap30';

export interface SocialPlatformSpec {
  id: SocialPlatformId;
  label: string;
  shortLabel: string;
  recommendedShortEdge: number;
  maxFps: number;
  minFps: number;
  defaultBitrate30Mbps: number;
  defaultBitrate60Mbps: number;
  maxRecommendedDurationSec: number;
  maxFileSizeMb: number;
  summary: string;
}

/**
 * Published baseline specs & practical creator targets per platform.
 * Source frame rate is preserved by default (up to each platform's 60 fps ceiling).
 */
export const SOCIAL_PLATFORM_SPECS: Record<SocialPlatformId, SocialPlatformSpec> = {
  tiktok: {
    id: 'tiktok',
    label: 'TikTok (9:16 HD)',
    shortLabel: 'TikTok',
    recommendedShortEdge: 1080,
    maxFps: 60,
    minFps: 23,
    defaultBitrate30Mbps: 12,
    defaultBitrate60Mbps: 18,
    maxRecommendedDurationSec: 600,
    maxFileSizeMb: 4096,
    summary:
      'H.264 MP4, 1080×1920 vertical, 23–60 fps (keep source), AAC stereo 48 kHz, fast-start container.',
  },
  reels: {
    id: 'reels',
    label: 'Instagram Reels',
    shortLabel: 'Reels',
    recommendedShortEdge: 1080,
    maxFps: 60,
    minFps: 30,
    defaultBitrate30Mbps: 10,
    defaultBitrate60Mbps: 15,
    maxRecommendedDurationSec: 180,
    maxFileSizeMb: 300,
    summary:
      'H.264 MP4, 1080×1920, 30–60 fps (keep source; 30 fps optional for talking-head clips), AAC stereo.',
  },
  shorts: {
    id: 'shorts',
    label: 'YouTube Shorts',
    shortLabel: 'Shorts',
    recommendedShortEdge: 1080,
    maxFps: 60,
    minFps: 24,
    defaultBitrate30Mbps: 12,
    defaultBitrate60Mbps: 18,
    maxRecommendedDurationSec: 180,
    maxFileSizeMb: 2048,
    summary:
      'H.264 MP4, native resolution (1080p or 4K), keep recorded frame rate, AAC-LC stereo 48 kHz.',
  },
  x: {
    id: 'x',
    label: 'X / Twitter Video',
    shortLabel: 'X',
    recommendedShortEdge: 1080,
    maxFps: 60,
    minFps: 24,
    defaultBitrate30Mbps: 10,
    defaultBitrate60Mbps: 15,
    maxRecommendedDurationSec: 140,
    maxFileSizeMb: 512,
    summary:
      'H.264 High Profile MP4, 1080p max short edge, up to 60 fps, AAC-LC stereo, fast-start container.',
  },
};

export interface LocalVideoProbe {
  fileName: string;
  fileSizeBytes: number;
  containerExt: string;
  durationSeconds: number;
  width: number;
  height: number;
  videoCodec: string | null;
  fps: number | null;
  isConstantFrameRate: boolean | null;
  videoBitrateBps: number | null;
  isHdr: boolean;
  colorPrimaries: string | null;
  audioCodec: string | null;
  audioSampleRate: number | null;
  audioChannels: number | null;
  audioBitrateBps: number | null;
  canDecodeVideo: boolean;
}

export type AuditSeverity = 'ok' | 'info' | 'warn';

export interface SocialAuditCheck {
  id: string;
  label: string;
  value: string;
  severity: AuditSeverity;
  detail: string;
}

export type OptimizerVerdict = 'ready' | 'remux' | 'optimize';

export interface SocialReadinessReport {
  verdict: OptimizerVerdict;
  score: number; // 0..100
  headline: string;
  recommendation: string;
  suggestedReencode: boolean;
  suggestedResolutionCap: OptimizerResolutionCap;
  suggestedFpsMode: OptimizerFpsMode;
  suggestedBitrateMbps: number;
  checks: SocialAuditCheck[];
}

export function formatBitrateMbps(bps: number | null): string {
  if (!bps || !Number.isFinite(bps) || bps <= 0) return 'Unknown';
  if (bps < 1_000_000) {
    return `${Math.round(bps / 1_000)} kbps`;
  }
  return `${(bps / 1_000_000).toFixed(1)} Mbps`;
}

/**
 * Pure heuristic evaluator that compares a probed local video against a target
 * social platform's published specifications without guessing or forcing re-encodes.
 */
export function evaluateSocialReadiness(
  probe: LocalVideoProbe,
  platformId: SocialPlatformId,
): SocialReadinessReport {
  const spec = SOCIAL_PLATFORM_SPECS[platformId];
  const checks: SocialAuditCheck[] = [];
  let penalty = 0;
  let needsVideoTranscode = false;
  let needsContainerOrAudioPrep = false;

  const shortEdge = Math.min(probe.width, probe.height);
  const longEdge = Math.max(probe.width, probe.height);
  const isVertical = probe.height > probe.width;
  const ext = probe.containerExt.toLowerCase();
  const codec = (probe.videoCodec ?? '').toLowerCase();
  const isH264 = codec === 'avc' || codec.includes('264');
  const isMp4 = ext === 'mp4' || ext === 'm4v';

  // 1. Container & Codec
  if (isMp4 && isH264) {
    checks.push({
      id: 'codec',
      label: 'Container & Codec',
      value: `MP4 • H.264 (AVC)`,
      severity: 'ok',
      detail: 'Most consistent format accepted across mobile & desktop uploaders.',
    });
  } else if (isH264 && !isMp4) {
    penalty += 10;
    needsContainerOrAudioPrep = true;
    checks.push({
      id: 'codec',
      label: 'Container & Codec',
      value: `${ext.toUpperCase() || 'Video'} • H.264`,
      severity: 'info',
      detail:
        'Video stream is already H.264—can be remuxed into a fast-start MP4 without re-encoding video.',
    });
  } else {
    penalty += 18;
    needsVideoTranscode = true;
    checks.push({
      id: 'codec',
      label: 'Container & Codec',
      value: `${ext.toUpperCase() || 'Video'} • ${probe.videoCodec?.toUpperCase() || 'Unknown'}`,
      severity: 'warn',
      detail:
        'Non-H.264 codecs (like HEVC, VP9, or ProRes/MKV) are more likely to trigger heavy server transcoding or upload errors.',
    });
  }

  // 2. Resolution & Aspect Ratio
  if (shortEdge <= 0 || longEdge <= 0) {
    penalty += 20;
    checks.push({
      id: 'resolution',
      label: 'Resolution',
      value: 'Unknown',
      severity: 'warn',
      detail: 'Could not read video dimensions from container metadata.',
    });
  } else if (shortEdge < 720) {
    penalty += 15;
    checks.push({
      id: 'resolution',
      label: 'Resolution',
      value: `${probe.width}×${probe.height}`,
      severity: 'warn',
      detail:
        'Below 720p minimum recommended width. Keep native resolution (upscaling does not recover lost detail).',
    });
  } else if (shortEdge > spec.recommendedShortEdge && platformId !== 'shorts') {
    penalty += 12;
    needsVideoTranscode = true;
    checks.push({
      id: 'resolution',
      label: 'Resolution',
      value: `${probe.width}×${probe.height}`,
      severity: 'info',
      detail: `${spec.shortLabel} typically delivers at 1080p. Downscaling cleanly to 1080p before upload avoids uncontrolled server scaling and oversized files.`,
    });
  } else {
    checks.push({
      id: 'resolution',
      label: 'Resolution',
      value: `${probe.width}×${probe.height}${isVertical ? ' (Vertical)' : ''}`,
      severity: 'ok',
      detail:
        !isVertical && platformId !== 'x'
          ? 'Clean resolution. For full-screen 9:16 feeds, you can also convert aspect ratio in our 16:9 → 9:16 Resizer.'
          : `Matches ${spec.shortLabel} HD delivery cleanly.`,
    });
  }

  // 3. Frame rate (preserve source FPS up to platform max!)
  const fps = probe.fps;
  if (fps === null || fps <= 0) {
    checks.push({
      id: 'fps',
      label: 'Frame Rate',
      value: 'Unknown',
      severity: 'info',
      detail: 'Frame rate could not be measured reliably; preserving source timestamps.',
    });
  } else if (fps > spec.maxFps + 1) {
    penalty += 15;
    needsVideoTranscode = true;
    checks.push({
      id: 'fps',
      label: 'Frame Rate',
      value: `${Math.round(fps)} fps`,
      severity: 'warn',
      detail: `Exceeds ${spec.shortLabel}’s ${spec.maxFps} fps ceiling. Capping to ${spec.maxFps} fps avoids frame dropping on upload.`,
    });
  } else if (probe.isConstantFrameRate === false) {
    penalty += 8;
    checks.push({
      id: 'fps',
      label: 'Frame Rate',
      value: `~${Math.round(fps)} fps (VFR)`,
      severity: 'info',
      detail:
        'Variable frame rate detected (common on phone screen recordings). Re-encoding can normalize timing if you notice audio drift.',
    });
  } else {
    checks.push({
      id: 'fps',
      label: 'Frame Rate',
      value: `${Math.round(fps)} fps (CFR)`,
      severity: 'ok',
      detail: `Inside ${spec.shortLabel}’s ${spec.minFps}–${spec.maxFps} fps range—keep your original frame rate.`,
    });
  }

  // 4. Video Bitrate
  const mbps = probe.videoBitrateBps ? probe.videoBitrateBps / 1_000_000 : null;
  if (mbps !== null) {
    if (mbps < 3.5 && shortEdge >= 1000) {
      penalty += 12;
      checks.push({
        id: 'bitrate',
        label: 'Video Bitrate',
        value: formatBitrateMbps(probe.videoBitrateBps),
        severity: 'warn',
        detail:
          'Source bitrate is already low for 1080p. Re-encoding at a higher bitrate will not restore lost sharpness—export higher from your original editor if possible.',
      });
    } else if (mbps > 35) {
      penalty += 10;
      needsVideoTranscode = true;
      checks.push({
        id: 'bitrate',
        label: 'Video Bitrate',
        value: formatBitrateMbps(probe.videoBitrateBps),
        severity: 'info',
        detail:
          'Very high source bitrate. Preparing a clean 12–18 Mbps H.264 master shrinks upload size cleanly without visible loss.',
      });
    } else {
      checks.push({
        id: 'bitrate',
        label: 'Video Bitrate',
        value: formatBitrateMbps(probe.videoBitrateBps),
        severity: 'ok',
        detail: 'Healthy bitrate headroom for social platform ingest.',
      });
    }
  }

  // 5. Color Space / HDR check
  if (probe.isHdr) {
    penalty += 15;
    checks.push({
      id: 'color',
      label: 'Color Space',
      value: `HDR (${probe.colorPrimaries ?? 'BT.2020'})`,
      severity: 'warn',
      detail:
        'HDR footage (such as iPhone Dolby Vision / HLG) can appear washed out or overly bright on feeds that expect SDR Rec.709. Keep your original master if you want native HDR playback.',
    });
  } else {
    checks.push({
      id: 'color',
      label: 'Color Space',
      value: probe.colorPrimaries ? `SDR (${probe.colorPrimaries})` : 'SDR (Standard)',
      severity: 'ok',
      detail: 'Standard dynamic range avoids HDR tone-mapping color shifts.',
    });
  }

  // 6. Audio Track
  const audioCodec = (probe.audioCodec ?? '').toLowerCase();
  if (!probe.audioCodec) {
    checks.push({
      id: 'audio',
      label: 'Audio Track',
      value: 'Silent / No audio',
      severity: 'ok',
      detail: 'No audio track detected.',
    });
  } else if (audioCodec === 'aac') {
    checks.push({
      id: 'audio',
      label: 'Audio Track',
      value: `AAC • ${probe.audioSampleRate ? `${Math.round(probe.audioSampleRate / 1000)} kHz` : 'Standard'}${probe.audioChannels ? ` • ${probe.audioChannels === 1 ? 'Mono' : 'Stereo'}` : ''}`,
      severity: 'ok',
      detail: 'AAC audio matches recommended social upload specs.',
    });
  } else {
    penalty += 10;
    needsContainerOrAudioPrep = true;
    checks.push({
      id: 'audio',
      label: 'Audio Track',
      value: `${probe.audioCodec.toUpperCase()}`,
      severity: 'warn',
      detail: 'Converting audio to AAC stereo improves compatibility across TikTok, Reels, and Shorts.',
    });
  }

  const score = Math.max(15, Math.min(100, 100 - penalty));
  const isHighFps = fps !== null && fps >= 48;
  const suggestedBitrateMbps = isHighFps
    ? spec.defaultBitrate60Mbps
    : spec.defaultBitrate30Mbps;
  const suggestedResolutionCap: OptimizerResolutionCap =
    shortEdge > spec.recommendedShortEdge && platformId !== 'shorts'
      ? '1080'
      : 'source';
  const suggestedFpsMode: OptimizerFpsMode =
    fps !== null && fps > spec.maxFps + 1 ? 'cap60' : 'keep';

  let verdict: OptimizerVerdict = 'ready';
  let headline = `Already upload-ready for ${spec.shortLabel}`;
  let recommendation =
    'Your video already matches H.264 MP4 + AAC guidelines. Avoid unnecessary re-encoding (every extra encode can soften detail)—upload your original file, or use lossless FastStart remux if you only want instant playback metadata.';

  if (needsVideoTranscode) {
    verdict = 'optimize';
    headline = `Recommended: prepare a clean ${spec.shortLabel} H.264 MP4`;
    recommendation =
      'One or more properties (codec, resolution, frame rate, or excessive bitrate) could cause heavy re-processing or upload issues. Exporting a clean H.264/AAC MP4 below prepares a reliable master.';
  } else if (needsContainerOrAudioPrep) {
    verdict = 'remux';
    headline = 'Fast lossless video remux recommended';
    recommendation =
      'Your video stream is already H.264! We can repackage it into a clean fast-start MP4 (and convert audio to AAC if needed) without re-encoding the video frames.';
  }

  return {
    verdict,
    score,
    headline,
    recommendation,
    suggestedReencode: needsVideoTranscode,
    suggestedResolutionCap,
    suggestedFpsMode,
    suggestedBitrateMbps,
    checks,
  };
}

/**
 * Lazily reads local video & audio track specifications via Mediabunny in the browser.
 */
export async function probeVideoLocally(file: File): Promise<LocalVideoProbe> {
  const { ALL_FORMATS, BlobSource, Input } = await import('mediabunny');
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });

  try {
    const durationSeconds = await input.computeDuration().catch(() => 0);
    const videoTrack = await input.getPrimaryVideoTrack();
    const audioTrack = await input.getPrimaryAudioTrack();

    let width = 0;
    let height = 0;
    let videoCodec: string | null = null;
    let fps: number | null = null;
    let isConstantFrameRate: boolean | null = null;
    let videoBitrateBps: number | null = null;
    let isHdr = false;
    let colorPrimaries: string | null = null;
    let canDecodeVideo = false;

    if (videoTrack) {
      width = await videoTrack.getDisplayWidth().catch(() => 0);
      height = await videoTrack.getDisplayHeight().catch(() => 0);
      videoCodec = await videoTrack.getCodec().catch(() => null);
      canDecodeVideo = await videoTrack.canDecode().catch(() => false);
      isHdr = await videoTrack.hasHighDynamicRange().catch(() => false);
      const colorSpace = await videoTrack.getColorSpace().catch(() => null);
      colorPrimaries = colorSpace?.primaries ?? null;

      const fpsMetrics = await videoTrack
        .computeFrameRateMetrics({ targetPacketCount: 180 })
        .catch(() => null);
      if (fpsMetrics && Number.isFinite(fpsMetrics.bestGuessFrameRate)) {
        fps = fpsMetrics.bestGuessFrameRate;
        isConstantFrameRate = fpsMetrics.frameRateIsConstant;
      }

      const stats = await videoTrack.computePacketStats(180).catch(() => null);
      if (stats && Number.isFinite(stats.averageBitrate) && stats.averageBitrate > 0) {
        videoBitrateBps = stats.averageBitrate;
      }
    }

    let audioCodec: string | null = null;
    let audioSampleRate: number | null = null;
    let audioChannels: number | null = null;
    let audioBitrateBps: number | null = null;

    if (audioTrack) {
      audioCodec = await audioTrack.getCodec().catch(() => null);
      audioSampleRate = audioTrack.sampleRate ?? null;
      audioChannels = audioTrack.numberOfChannels ?? null;
      const aStats = await audioTrack.computePacketStats(120).catch(() => null);
      if (aStats && Number.isFinite(aStats.averageBitrate) && aStats.averageBitrate > 0) {
        audioBitrateBps = aStats.averageBitrate;
      }
    }

    const extMatch = /\.([^.]+)$/.exec(file.name);
    const containerExt = extMatch?.[1]?.toLowerCase() ?? '';

    return {
      fileName: file.name,
      fileSizeBytes: file.size,
      containerExt,
      durationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : 0,
      width,
      height,
      videoCodec,
      fps,
      isConstantFrameRate,
      videoBitrateBps,
      isHdr,
      colorPrimaries,
      audioCodec,
      audioSampleRate,
      audioChannels,
      audioBitrateBps,
      canDecodeVideo,
    };
  } finally {
    input.dispose();
  }
}

/**
 * Prepares a platform-ready H.264 / AAC MP4 locally via Mediabunny + WebCodecs.
 * Supports lossless video remux (when reencodeVideo=false) or clean H.264 High export.
 */
export async function optimizeSocialVideoLocally(params: {
  file: File;
  platform: SocialPlatformId;
  reencodeVideo: boolean;
  resolutionCap: OptimizerResolutionCap;
  fpsMode: OptimizerFpsMode;
  targetBitrateMbps: number;
  audioBitrateKbps: 128 | 192;
  safeMode?: boolean;
  onProgress: (percent: number) => void;
  onStatus?: (message: string) => void;
  signal?: AbortSignal;
}): Promise<VideoToolResult> {
  if (!isWebCodecsSupported()) {
    throw new Error(
      'Browser video preparation requires WebCodecs support (Chrome, Edge, or modern Safari).',
    );
  }

  const {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    canEncodeAudio,
    Conversion,
    ConversionCanceledError,
    Input,
    Mp4OutputFormat,
    Output,
  } = await import('mediabunny');

  const executeAttempt = async (
    hardwareAcceleration: 'no-preference' | 'prefer-software',
    stallMs: number,
  ): Promise<VideoToolResult> => {
    emitProcessingState(true);
    const input = new Input({
      source: new BlobSource(params.file),
      formats: ALL_FORMATS,
    });

    let outWidth: number | undefined;
    let outHeight: number | undefined;
    let targetFrameRate: number | undefined;

    try {
      const track = await input.getPrimaryVideoTrack();
      if (track && params.reencodeVideo) {
        const srcW = await track.getDisplayWidth().catch(() => 0);
        const srcH = await track.getDisplayHeight().catch(() => 0);
        const capPx =
          params.resolutionCap === '1080'
            ? 1080
            : params.resolutionCap === '720'
              ? 720
              : 0;
        if (capPx > 0 && srcW > 0 && srcH > 0) {
          const shortEdge = Math.min(srcW, srcH);
          if (shortEdge > capPx) {
            const scale = capPx / shortEdge;
            outWidth = Math.max(2, Math.floor((srcW * scale) / 2) * 2);
            outHeight = Math.max(2, Math.floor((srcH * scale) / 2) * 2);
          }
        }

        if (params.fpsMode === 'cap30') {
          targetFrameRate = 30;
        } else if (params.fpsMode === 'cap60') {
          targetFrameRate = 60;
        }
      }
    } catch {
      // Fallback to source dimensions
    }

    const target = new BufferTarget();
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target,
    });

    const canEncodeAac = await canEncodeAudio('aac').catch(() => false);
    const bitrateBps = Math.max(
      2_000_000,
      Math.min(28_000_000, Math.round(params.targetBitrateMbps * 1_000_000)),
    );

    const conversion = await Conversion.init({
      input,
      output,
      tracks: 'primary',
      showWarnings: false,
      ...(params.reencodeVideo ? {} : { copy: { mode: 'preferred' as const } }),
      video: params.reencodeVideo
        ? {
            codec: 'avc',
            width: outWidth,
            height: outHeight,
            ...(outWidth && outHeight ? { fit: 'contain' as const } : {}),
            ...(targetFrameRate ? { frameRate: targetFrameRate } : {}),
            bitrate: bitrateBps,
            hardwareAcceleration,
            forceTranscode: true,
          }
        : {
            codec: 'avc',
            hardwareAcceleration,
          },
      audio: canEncodeAac
        ? {
            codec: 'aac',
            bitrate: params.audioBitrateKbps * 1000,
          }
        : undefined,
    });

    if (!conversion.isValid) {
      input.dispose();
      throw new Error(
        'Could not prepare this file in your browser. Try enabling Re-encode or Safe Mode.',
      );
    }

    let stalled = false;
    let lastProgressTs = Date.now();
    let lastPct = 0;

    const onAbort = () => void conversion.cancel();
    params.signal?.addEventListener('abort', onAbort, { once: true });

    conversion.onProgress = (ratio) => {
      const pct = Math.min(99, Math.max(1, Math.round(ratio * 100)));
      if (pct > lastPct) {
        lastPct = pct;
        lastProgressTs = Date.now();
      }
      params.onProgress(pct);
    };

    const watchdog =
      stallMs > 0
        ? window.setInterval(() => {
            const idle = Date.now() - lastProgressTs;
            if (idle >= (lastPct <= 2 ? stallMs : stallMs * 2)) {
              stalled = true;
              void conversion.cancel();
            }
          }, 1500)
        : null;

    try {
      await conversion.execute();
    } catch (err) {
      if (stalled && !params.signal?.aborted) {
        throw new Error('GPU_ENCODER_STALLED');
      }
      if (err instanceof ConversionCanceledError || params.signal?.aborted) {
        throw new DOMException('Optimization cancelled.', 'AbortError');
      }
      throw err;
    } finally {
      if (watchdog !== null) window.clearInterval(watchdog);
      params.signal?.removeEventListener('abort', onAbort);
      input.dispose();
      emitProcessingState(false);
    }

    if (!target.buffer) {
      throw new Error('Export finished without producing output bytes.');
    }

    params.onProgress(100);
    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    const base = params.file.name.replace(/\.[^.]+$/, '') || 'video';
    return {
      blob,
      filename: `${base}-${params.platform}-ready.mp4`,
      sizeBytes: blob.size,
      usedSafeMode: hardwareAcceleration === 'prefer-software',
    };
  };

  if (params.safeMode) {
    params.onStatus?.('Preparing locally in Safe Mode (CPU encoder)...');
    return executeAttempt('prefer-software', 0);
  }

  params.onStatus?.(
    params.reencodeVideo
      ? 'Preparing clean H.264 MP4 locally on your device...'
      : 'Remuxing into fast-start MP4 locally (keeping original video packets)...',
  );
  try {
    return await executeAttempt('no-preference', 10_000);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    params.onProgress(3);
    params.onStatus?.(
      'GPU encoder stalled — switched automatically to Safe Mode (software encoder)...',
    );
    return executeAttempt('prefer-software', 0);
  }
}
