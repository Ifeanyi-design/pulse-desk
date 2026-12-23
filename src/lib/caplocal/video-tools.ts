import { isWebCodecsSupported } from "@/lib/caplocal/mp4-exporter";
import {
  applyCensorRangesToPcmChannel,
  normalizeAudioCensorRanges,
  type AudioCensorRange,
} from "@/lib/caplocal/audio-censor";
import { emitProcessingState } from "@/lib/caplocal/holiday-season";

export type AspectRatioTarget = '9:16' | '1:1' | '4:5' | '16:9';
export type AspectFillMode = 'blur' | 'crop' | 'bars';

export interface AspectDimensions {
  width: number;
  height: number;
  label: string;
  useCase: string;
}

export const ASPECT_RATIO_PRESETS: Record<AspectRatioTarget, AspectDimensions> = {
  '9:16': {
    width: 1080,
    height: 1920,
    label: '9:16 Vertical',
    useCase: 'TikTok, Reels & Shorts',
  },
  '1:1': {
    width: 1080,
    height: 1080,
    label: '1:1 Square',
    useCase: 'Instagram & LinkedIn Feed',
  },
  '4:5': {
    width: 1080,
    height: 1350,
    label: '4:5 Portrait',
    useCase: 'Instagram Feed (Max Screen)',
  },
  '16:9': {
    width: 1920,
    height: 1080,
    label: '16:9 Landscape',
    useCase: 'YouTube & Widescreen',
  },
};

export interface CompressionTargetPreset {
  id: 'discord' | 'whatsapp' | 'email' | 'balanced';
  label: string;
  targetMb: number;
  maxShortEdge: number;
  hint: string;
}

export const COMPRESSION_PRESETS: ReadonlyArray<CompressionTargetPreset> = [
  {
    id: 'discord',
    label: 'Discord (10 MB)',
    targetMb: 9.5,
    maxShortEdge: 720,
    hint: 'Fits under 10 MB free Discord limit',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp (16 MB)',
    targetMb: 15,
    maxShortEdge: 720,
    hint: 'Fast crisp sharing on WhatsApp',
  },
  {
    id: 'email',
    label: 'Email (25 MB)',
    targetMb: 23,
    maxShortEdge: 1080,
    hint: 'Fits Gmail / Outlook 25 MB cap',
  },
  {
    id: 'balanced',
    label: 'Web Compact (~50%)',
    targetMb: 0,
    maxShortEdge: 720,
    hint: 'Shrinks file size cleanly at 720p',
  },
];

/**
 * Pure bitrate estimator: computes a safe H.264 video bitrate (bits/sec) to hit a target MB file size.
 */
export function calculateTargetVideoBitrate(params: {
  targetMb: number;
  durationSeconds: number;
  audioBitrateBps?: number;
}): number {
  const safeDuration = Math.max(1, params.durationSeconds);
  const audioBps = params.audioBitrateBps ?? 128_000;
  // Reserve ~10% container overhead so final MP4 lands reliably under the target MB
  const usableBits = Math.max(0.5, params.targetMb) * 0.9 * 8 * 1024 * 1024;
  const totalBps = usableBits / safeDuration;
  const videoBps = Math.round(totalBps - audioBps);
  // Clamp between 300 kbps (still watchable) and 12 Mbps
  return Math.max(300_000, Math.min(12_000_000, videoBps));
}

/**
 * Computes source/destination draw rectangles for crop vs fit-inside aspect ratio conversion.
 */
export function computeAspectFitRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  mode: 'contain' | 'cover',
): { dx: number; dy: number; dw: number; dh: number } {
  const safeSrcW = Math.max(1, srcW);
  const safeSrcH = Math.max(1, srcH);
  const scale =
    mode === 'cover'
      ? Math.max(dstW / safeSrcW, dstH / safeSrcH)
      : Math.min(dstW / safeSrcW, dstH / safeSrcH);
  const dw = safeSrcW * scale;
  const dh = safeSrcH * scale;
  return {
    dx: (dstW - dw) / 2,
    dy: (dstH - dh) / 2,
    dw,
    dh,
  };
}

export interface VideoToolResult {
  blob: Blob;
  filename: string;
  sizeBytes: number;
  usedSafeMode: boolean;
}

async function runWithSafeModeFallback<T>(params: {
  safeMode?: boolean;
  onStatus?: (msg: string) => void;
  onProgress: (pct: number) => void;
  runner: (hw: 'no-preference' | 'prefer-software', stallMs: number) => Promise<T>;
}): Promise<T> {
  if (params.safeMode) {
    params.onStatus?.('Processing locally in Safe Mode (CPU encoder)...');
    return params.runner('prefer-software', 0);
  }

  params.onStatus?.('Processing locally on your device...');
  try {
    return await params.runner('no-preference', 10_000);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    params.onProgress(3);
    params.onStatus?.(
      'GPU encoder stalled — switched automatically to Safe Mode (software encoder)...',
    );
    return params.runner('prefer-software', 0);
  }
}

/**
 * Compresses an MP4, MOV, WebM, or MKV video locally in the browser to a target MB or 720p compact size.
 */
export async function compressVideoLocally(params: {
  file: File;
  targetMb: number; // 0 = auto balanced 720p
  maxShortEdge: number;
  safeMode?: boolean;
  onProgress: (percent: number) => void;
  onStatus?: (message: string) => void;
  signal?: AbortSignal;
}): Promise<VideoToolResult> {
  if (!isWebCodecsSupported()) {
    throw new Error(
      'Browser video compression requires WebCodecs support (Chrome, Edge, or modern Safari).',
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
    QUALITY_LOW,
  } = await import('mediabunny');

  const executeAttempt = async (
    hardwareAcceleration: 'no-preference' | 'prefer-software',
    stallMs: number,
  ): Promise<VideoToolResult> => {
    const input = new Input({
      source: new BlobSource(params.file),
      formats: ALL_FORMATS,
    });

    let durationSec = 30;
    let outWidth: number | undefined;
    let outHeight: number | undefined;

    try {
      const dur = await input.computeDuration();
      if (Number.isFinite(dur) && dur > 0) durationSec = dur;
      const track = await input.getPrimaryVideoTrack();
      if (track && track.displayWidth > 0 && track.displayHeight > 0) {
        const shortEdge = Math.min(track.displayWidth, track.displayHeight);
        const scale =
          shortEdge > params.maxShortEdge ? params.maxShortEdge / shortEdge : 1;
        outWidth = Math.max(2, Math.floor((track.displayWidth * scale) / 2) * 2);
        outHeight = Math.max(2, Math.floor((track.displayHeight * scale) / 2) * 2);
      }
    } catch {
      // Fallback to default probing
    }

    const target = new BufferTarget();
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target,
    });

    const audioBitrate = params.targetMb > 0 && params.targetMb <= 12 ? 96_000 : 128_000;
    const videoBitrate =
      params.targetMb > 0
        ? calculateTargetVideoBitrate({
            targetMb: params.targetMb,
            durationSeconds: durationSec,
            audioBitrateBps: audioBitrate,
          })
        : QUALITY_LOW;

    // Some browsers cannot encode AAC. Asking them to would silently drop the sound,
    // so in that case leave the audio options out and the original track is copied.
    const canEncodeAac = await canEncodeAudio('aac').catch(() => false);

    const conversion = await Conversion.init({
      input,
      output,
      tracks: 'primary',
      showWarnings: false,
      video: {
        codec: 'avc',
        width: outWidth,
        height: outHeight,
        // mediabunny requires `fit` whenever both width and height are set
        ...(outWidth && outHeight ? { fit: 'contain' as const } : {}),
        frameRate: 30,
        bitrate: videoBitrate,
        hardwareAcceleration,
        forceTranscode: true,
      },
      audio: canEncodeAac ? { codec: 'aac', bitrate: audioBitrate } : undefined,
    });

    if (!conversion.isValid) {
      input.dispose();
      throw new Error(
        'Could not initialize browser video compression for this codec. Try Safe Mode or a standard MP4/MOV/WebM clip.',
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
        throw new DOMException('Compression cancelled.', 'AbortError');
      }
      throw err;
    } finally {
      if (watchdog !== null) window.clearInterval(watchdog);
      params.signal?.removeEventListener('abort', onAbort);
      input.dispose();
    }

    if (!target.buffer) {
      throw new Error('Compression produced no output bytes.');
    }

    params.onProgress(100);
    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    const base = params.file.name.replace(/\.[^.]+$/, '') || 'video';
    return {
      blob,
      filename: `${base}-compressed.mp4`,
      sizeBytes: blob.size,
      usedSafeMode: hardwareAcceleration === 'prefer-software',
    };
  };

  return runWithSafeModeFallback({
    safeMode: params.safeMode,
    onProgress: params.onProgress,
    onStatus: params.onStatus,
    runner: executeAttempt,
  });
}

/**
 * Converts a video between 16:9, 9:16, 1:1, and 4:5 aspect ratios locally in Canvas2D + WebCodecs,
 * supporting the popular blurred-background vertical Shorts look, center crop, or clean black bars.
 */
export async function resizeVideoAspectRatio(params: {
  file: File;
  targetRatio: AspectRatioTarget;
  fillMode: AspectFillMode;
  quality?: '720p' | '1080p';
  safeMode?: boolean;
  onProgress: (percent: number) => void;
  onStatus?: (message: string) => void;
  signal?: AbortSignal;
}): Promise<VideoToolResult> {
  if (!isWebCodecsSupported()) {
    throw new Error(
      'Browser aspect-ratio conversion requires WebCodecs support (Chrome, Edge, or modern Safari).',
    );
  }

  const {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    Conversion,
    ConversionCanceledError,
    Input,
    Mp4OutputFormat,
    Output,
    QUALITY_MEDIUM,
  } = await import('mediabunny');

  const preset = ASPECT_RATIO_PRESETS[params.targetRatio];
  const scaleFactor = params.quality === '720p' ? 720 / 1080 : 1;
  const dstW = Math.max(2, Math.floor((preset.width * scaleFactor) / 2) * 2);
  const dstH = Math.max(2, Math.floor((preset.height * scaleFactor) / 2) * 2);

  const executeAttempt = async (
    hardwareAcceleration: 'no-preference' | 'prefer-software',
    stallMs: number,
  ): Promise<VideoToolResult> => {
    const input = new Input({
      source: new BlobSource(params.file),
      formats: ALL_FORMATS,
    });

    const target = new BufferTarget();
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target,
    });

    const canvas = document.createElement('canvas');
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext('2d', { alpha: false });

    const conversion = await Conversion.init({
      input,
      output,
      tracks: 'primary',
      showWarnings: false,
      video: {
        codec: 'avc',
        quality: QUALITY_MEDIUM,
        frameRate: 30,
        hardwareAcceleration,
        allowTransformationMetadata: false,
        forceTranscode: true,
        processedWidth: dstW,
        processedHeight: dstH,
        process: (sample) => {
          if (!ctx) return sample;

          ctx.save();
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, dstW, dstH);

          if (params.fillMode === 'blur') {
            const cover = computeAspectFitRect(
              sample.displayWidth,
              sample.displayHeight,
              dstW,
              dstH,
              'cover',
            );
            ctx.save();
            ctx.filter = 'blur(26px) brightness(0.62)';
            sample.draw(
              ctx,
              cover.dx - 24,
              cover.dy - 24,
              cover.dw + 48,
              cover.dh + 48,
            );
            ctx.restore();

            const contain = computeAspectFitRect(
              sample.displayWidth,
              sample.displayHeight,
              dstW,
              dstH,
              'contain',
            );
            sample.draw(ctx, contain.dx, contain.dy, contain.dw, contain.dh);
          } else if (params.fillMode === 'crop') {
            const cover = computeAspectFitRect(
              sample.displayWidth,
              sample.displayHeight,
              dstW,
              dstH,
              'cover',
            );
            sample.draw(ctx, cover.dx, cover.dy, cover.dw, cover.dh);
          } else {
            const contain = computeAspectFitRect(
              sample.displayWidth,
              sample.displayHeight,
              dstW,
              dstH,
              'contain',
            );
            sample.draw(ctx, contain.dx, contain.dy, contain.dw, contain.dh);
          }

          ctx.restore();
          return canvas;
        },
      },
    });

    if (!conversion.isValid) {
      input.dispose();
      throw new Error(
        'Could not initialize aspect-ratio conversion for this file in your browser. Try Safe Mode or a standard MP4/MOV/WebM video.',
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
        throw new DOMException('Conversion cancelled.', 'AbortError');
      }
      throw err;
    } finally {
      if (watchdog !== null) window.clearInterval(watchdog);
      params.signal?.removeEventListener('abort', onAbort);
      input.dispose();
    }

    if (!target.buffer) {
      throw new Error('Aspect-ratio conversion produced no output bytes.');
    }

    params.onProgress(100);
    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    const base = params.file.name.replace(/\.[^.]+$/, '') || 'video';
    const ratioTag = params.targetRatio.replace(':', 'x');
    return {
      blob,
      filename: `${base}-${ratioTag}.mp4`,
      sizeBytes: blob.size,
      usedSafeMode: hardwareAcceleration === 'prefer-software',
    };
  };

  return runWithSafeModeFallback({
    safeMode: params.safeMode,
    onProgress: params.onProgress,
    onStatus: params.onStatus,
    runner: executeAttempt,
  });
}

/**
 * Trims start/end, removes audio completely, and/or mutes/bleeps specific time
 * sections on an MP4/MOV/WebM/MKV video completely locally in the browser.
 */
export async function trimAndMuteVideo(params: {
  file: File;
  startSeconds: number | null;
  endSeconds: number | null;
  muteAudio: boolean;
  censorRanges?: ReadonlyArray<AudioCensorRange>;
  safeMode?: boolean;
  onProgress: (percent: number) => void;
  onStatus?: (message: string) => void;
  signal?: AbortSignal;
}): Promise<VideoToolResult> {
  if (!isWebCodecsSupported()) {
    throw new Error(
      'Browser video trimming requires WebCodecs support (Chrome, Edge, or modern Safari).',
    );
  }

  const {
    ALL_FORMATS,
    AudioSample,
    BlobSource,
    BufferTarget,
    canEncodeAudio,
    Conversion,
    ConversionCanceledError,
    Input,
    Mp4OutputFormat,
    Output,
    QUALITY_HIGH,
  } = await import('mediabunny');

  const normalizedRanges = !params.muteAudio
    ? normalizeAudioCensorRanges(params.censorRanges ?? [])
    : [];
  const hasPartialCensor = normalizedRanges.length > 0;

  const trim =
    params.startSeconds !== null || params.endSeconds !== null
      ? {
          ...(params.startSeconds !== null ? { start: params.startSeconds } : {}),
          ...(params.endSeconds !== null ? { end: params.endSeconds } : {}),
        }
      : undefined;

  const executeAttempt = async (
    hardwareAcceleration: 'no-preference' | 'prefer-software',
    stallMs: number,
  ): Promise<VideoToolResult> => {
    emitProcessingState(true);
    const input = new Input({
      source: new BlobSource(params.file),
      formats: ALL_FORMATS,
    });

    const target = new BufferTarget();
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target,
    });

    let audioOptions:
      | { discard: true }
      | {
          codec: 'aac';
          bitrate: number;
          forceTranscode: true;
          process: (sample: InstanceType<typeof AudioSample>) => InstanceType<typeof AudioSample>;
        }
      | undefined;

    if (params.muteAudio) {
      audioOptions = { discard: true };
    } else if (hasPartialCensor) {
      const canEncodeAac = await canEncodeAudio('aac').catch(() => false);
      if (!canEncodeAac) {
        input.dispose();
        throw new Error(
          'Your browser cannot encode AAC audio for partial mute/bleep. Try Chrome, Edge, or modern Safari.',
        );
      }

      audioOptions = {
        codec: 'aac',
        bitrate: 192_000,
        forceTranscode: true,
        process: (sample) => {
          const channels = Math.max(1, sample.numberOfChannels);
          const frames = sample.numberOfFrames;
          const sampleRate = sample.sampleRate;
          if (frames <= 0) return sample;

          const sampleStart = sample.timestamp;
          const sampleEnd = sampleStart + frames / sampleRate;
          const overlaps = normalizedRanges.some(
            (r) => r.endSeconds > sampleStart && r.startSeconds < sampleEnd,
          );
          if (!overlaps) {
            return sample;
          }

          const planar = new Float32Array(frames * channels);
          for (let ch = 0; ch < channels; ch++) {
            const channelView = planar.subarray(ch * frames, (ch + 1) * frames);
            sample.copyTo(channelView, {
              planeIndex: ch,
              format: 'f32-planar',
            });
            applyCensorRangesToPcmChannel({
              samples: channelView,
              sampleRate,
              startTimestampSeconds: sampleStart,
              ranges: normalizedRanges,
            });
          }

          const processed = new AudioSample({
            data: planar,
            format: 'f32-planar',
            numberOfChannels: channels,
            sampleRate,
            timestamp: sampleStart,
          });
          sample.close();
          return processed;
        },
      };
    }

    const conversion = await Conversion.init({
      input,
      output,
      tracks: 'primary',
      showWarnings: false,
      ...(trim ? { trim } : {}),
      // When only muting/bleeping without trimming, prefer lossless video packet copy
      ...(hasPartialCensor && !trim ? { copy: { mode: 'preferred' as const } } : {}),
      video: {
        codec: 'avc',
        quality: QUALITY_HIGH,
        hardwareAcceleration,
      },
      audio: audioOptions,
    });

    if (!conversion.isValid) {
      input.dispose();
      throw new Error(
        'Could not process this file in your browser. Try Safe Mode or a standard MP4/MOV/WebM video.',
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
        throw new DOMException('Trim cancelled.', 'AbortError');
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
    const hasBleep = normalizedRanges.some((r) => r.mode === 'bleep');
    const suffix = params.muteAudio
      ? 'muted'
      : hasBleep
        ? 'censored'
        : hasPartialCensor
          ? 'partial-muted'
          : 'trimmed';
    return {
      blob,
      filename: `${base}-${suffix}.mp4`,
      sizeBytes: blob.size,
      usedSafeMode: hardwareAcceleration === 'prefer-software',
    };
  };

  return runWithSafeModeFallback({
    safeMode: params.safeMode,
    onProgress: params.onProgress,
    onStatus: params.onStatus,
    runner: executeAttempt,
  });
}
