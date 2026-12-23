import type {
  CaptionSegment,
  CaptionStyleConfig,
  Mp4ExportQuality,
} from '@/types/captions';
import { renderCaptionFrame } from "@/lib/caplocal/caption-renderer";

export interface Mp4ExportResult {
  blob: Blob;
  filename: string;
  usedSafeMode?: boolean;
}

/**
 * Checks whether the current browser exposes WebCodecs VideoEncoder.
 */
export function isWebCodecsSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.VideoEncoder !== 'undefined' &&
    typeof window.VideoFrame !== 'undefined'
  );
}

/**
 * Triggers a direct browser download for a generated binary Blob (e.g. MP4).
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Computes clean even H.264 dimensions capped according to the chosen export quality
 * so 4K/high-res footage encodes 2x-6x faster without crashing integrated laptop GPUs.
 */
export function computeExportDimensions(
  sourceWidth: number,
  sourceHeight: number,
  quality: Mp4ExportQuality,
): { width: number; height: number } {
  const safeW = Math.max(2, Math.round(sourceWidth));
  const safeH = Math.max(2, Math.round(sourceHeight));

  const maxShortEdge =
    quality === 'fast-720p'
      ? 720
      : quality === 'balanced-1080p'
        ? 1080
        : Number.POSITIVE_INFINITY;

  const shortEdge = Math.min(safeW, safeH);
  const scale = shortEdge > maxShortEdge ? maxShortEdge / shortEdge : 1;

  const targetW = Math.max(2, Math.floor((safeW * scale) / 2) * 2);
  const targetH = Math.max(2, Math.floor((safeH * scale) / 2) * 2);
  return { width: targetW, height: targetH };
}

async function runSingleMp4Conversion(params: {
  file: File;
  segments: CaptionSegment[];
  styleConfig: CaptionStyleConfig;
  quality: Mp4ExportQuality;
  hardwareAcceleration: 'no-preference' | 'prefer-software';
  stallTimeoutMs: number;
  onProgress: (percent: number) => void;
  signal?: AbortSignal;
}): Promise<Mp4ExportResult> {
  const {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    Conversion,
    ConversionCanceledError,
    Input,
    Mp4OutputFormat,
    Output,
    QUALITY_HIGH,
    QUALITY_MEDIUM,
  } = await import('mediabunny');

  const input = new Input({
    source: new BlobSource(params.file),
    formats: ALL_FORMATS,
  });

  // Probe source video dimensions upfront so the H.264 encoder initializes cleanly
  let targetDims: { width: number; height: number } | null = null;
  try {
    const videoTrack = await input.getPrimaryVideoTrack();
    if (videoTrack && videoTrack.displayWidth > 0 && videoTrack.displayHeight > 0) {
      targetDims = computeExportDimensions(
        videoTrack.displayWidth,
        videoTrack.displayHeight,
        params.quality,
      );
    }
  } catch {
    targetDims = null;
  }

  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target,
  });

  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;

  const frameRate = params.quality === 'original' ? undefined : 30;
  const encodeQuality =
    params.quality === 'original' ? QUALITY_HIGH : QUALITY_MEDIUM;

  const conversion = await Conversion.init({
    input,
    output,
    tracks: 'primary',
    showWarnings: false,
    video: {
      codec: 'avc',
      quality: encodeQuality,
      frameRate,
      hardwareAcceleration: params.hardwareAcceleration,
      allowTransformationMetadata: false,
      forceTranscode: true,
      processedWidth: targetDims?.width,
      processedHeight: targetDims?.height,
      process: (sample) => {
        const dims =
          targetDims ??
          computeExportDimensions(
            sample.displayWidth,
            sample.displayHeight,
            params.quality,
          );
        const w = dims.width;
        const h = dims.height;

        if (!canvas || canvas.width !== w || canvas.height !== h) {
          canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          ctx = canvas.getContext('2d', { alpha: false });
        }

        if (!ctx || !canvas) {
          return sample;
        }

        ctx.clearRect(0, 0, w, h);
        sample.draw(ctx, 0, 0, w, h);
        renderCaptionFrame(
          ctx,
          w,
          h,
          params.segments,
          sample.timestamp,
          params.styleConfig,
        );
        return canvas;
      },
    },
  });

  if (!conversion.isValid) {
    input.dispose();
    throw new Error(
      'Could not initialize MP4 export for this video codec in your browser. Try Safe Mode, download .SRT, or re-save the source clip as H.264 MP4.',
    );
  }

  let stalled = false;
  let lastProgressTs = Date.now();
  let lastPct = 0;

  const onAbort = () => {
    void conversion.cancel();
  };
  params.signal?.addEventListener('abort', onAbort, { once: true });

  conversion.onProgress = (ratio) => {
    const nextPct = Math.min(99, Math.max(1, Math.round(ratio * 100)));
    if (nextPct > lastPct) {
      lastPct = nextPct;
      lastProgressTs = Date.now();
    }
    params.onProgress(nextPct);
  };

  // Watchdog: detects silent browser GPU-process crash where hardware VideoEncoder hangs at 1%
  const watchdogId =
    params.stallTimeoutMs > 0
      ? window.setInterval(() => {
          const idleMs = Date.now() - lastProgressTs;
          const threshold = lastPct <= 2 ? params.stallTimeoutMs : params.stallTimeoutMs * 2;
          if (idleMs >= threshold) {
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
      throw new DOMException('Export cancelled by user.', 'AbortError');
    }
    throw err;
  } finally {
    if (watchdogId !== null) window.clearInterval(watchdogId);
    params.signal?.removeEventListener('abort', onAbort);
    input.dispose();
  }

  if (!target.buffer) {
    throw new Error('MP4 export finished without producing output bytes.');
  }

  params.onProgress(100);
  const baseName = params.file.name.replace(/\.[^.]+$/, '') || 'caplocal-video';
  return {
    blob: new Blob([target.buffer], { type: 'video/mp4' }),
    filename: `${baseName}-captions.mp4`,
    usedSafeMode: params.hardwareAcceleration === 'prefer-software',
  };
}

/**
 * Renders animated captions onto every video frame locally using Mediabunny + WebCodecs
 * (H.264 MP4), preserving source audio with zero server uploads and zero watermark.
 *
 * Includes automatic GPU-stall recovery: if a laptop's hardware VideoEncoder crashes
 * or hangs at ~1%, it automatically switches to reliable software encoding (`prefer-software`).
 */
export async function exportCaptionedMp4(params: {
  file: File;
  segments: CaptionSegment[];
  styleConfig: CaptionStyleConfig;
  quality?: Mp4ExportQuality;
  safeMode?: boolean;
  onProgress: (percent: number) => void;
  onStatus?: (message: string) => void;
  signal?: AbortSignal;
}): Promise<Mp4ExportResult> {
  if (!isWebCodecsSupported()) {
    throw new Error(
      'WebCodecs MP4 export is not available in this browser. Download .SRT subtitles or try Chrome, Edge, or Safari.',
    );
  }

  const quality: Mp4ExportQuality = params.quality ?? 'balanced-1080p';

  if (params.safeMode) {
    params.onStatus?.('Encoding locally in Safe Mode (CPU encoder — zero GPU crashes)...');
    return runSingleMp4Conversion({
      file: params.file,
      segments: params.segments,
      styleConfig: params.styleConfig,
      quality,
      hardwareAcceleration: 'prefer-software',
      stallTimeoutMs: 0,
      onProgress: params.onProgress,
      signal: params.signal,
    });
  }

  params.onStatus?.('Encoding locally on your device...');
  try {
    return await runSingleMp4Conversion({
      file: params.file,
      segments: params.segments,
      styleConfig: params.styleConfig,
      quality,
      hardwareAcceleration: 'no-preference',
      stallTimeoutMs: 10_000,
      onProgress: params.onProgress,
      signal: params.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }

    // Automatic fallback to software encoder if hardware encoder crashed or stalled at 1%
    params.onProgress(3);
    params.onStatus?.(
      'Hardware GPU encoder stalled — automatically switched to Safe Mode (more reliable on this PC)...',
    );
    return runSingleMp4Conversion({
      file: params.file,
      segments: params.segments,
      styleConfig: params.styleConfig,
      quality,
      hardwareAcceleration: 'prefer-software',
      stallTimeoutMs: 0,
      onProgress: params.onProgress,
      signal: params.signal,
    });
  }
}

/**
 * Generates a real downloadable 9:16 H.264 MP4 for the built-in Sample Clip mode
 * so any visitor can verify end-to-end MP4 export in 1 click without uploading a file.
 */
export async function exportSampleClipMp4(params: {
  segments: CaptionSegment[];
  styleConfig: CaptionStyleConfig;
  durationSeconds: number;
  drawBackdrop: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    t: number,
  ) => void;
  onProgress: (percent: number) => void;
  signal?: AbortSignal;
}): Promise<Mp4ExportResult> {
  if (!isWebCodecsSupported()) {
    throw new Error(
      'WebCodecs MP4 export is not available in this browser. Download .SRT subtitles or try Chrome, Edge, or Safari.',
    );
  }

  const {
    BufferTarget,
    CanvasSource,
    Mp4OutputFormat,
    Output,
    QUALITY_MEDIUM,
  } = await import('mediabunny');

  const width = 540;
  const height = 960;
  const fps = 30;
  const totalFrames = Math.max(1, Math.ceil(params.durationSeconds * fps));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Could not create 2D canvas for sample MP4 export.');
  }

  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    target,
  });

  const videoSource = new CanvasSource(canvas, {
    codec: 'avc',
    bitrate: QUALITY_MEDIUM,
    hardwareAcceleration: 'prefer-software',
  });
  output.addVideoTrack(videoSource, { frameRate: fps });

  await output.start();

  const frameDuration = 1 / fps;
  for (let i = 0; i < totalFrames; i += 1) {
    if (params.signal?.aborted) {
      await output.cancel();
      throw new DOMException('Export cancelled by user.', 'AbortError');
    }
    const t = i * frameDuration;
    ctx.clearRect(0, 0, width, height);
    params.drawBackdrop(ctx, width, height, t);
    renderCaptionFrame(ctx, width, height, params.segments, t, params.styleConfig);
    await videoSource.add(t, frameDuration);
    if (i % 5 === 0 || i === totalFrames - 1) {
      params.onProgress(Math.min(99, Math.round(((i + 1) / totalFrames) * 100)));
    }
  }

  videoSource.close();
  await output.finalize();

  if (!target.buffer) {
    throw new Error('Sample MP4 export finished without producing output bytes.');
  }

  params.onProgress(100);
  return {
    blob: new Blob([target.buffer], { type: 'video/mp4' }),
    filename: 'caplocal-sample-captions.mp4',
  };
}
