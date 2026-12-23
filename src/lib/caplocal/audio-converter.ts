export type AudioOutputFormat = 'mp3' | 'wav' | 'm4a' | 'flac';

export type AudioBitrateKbps = 128 | 192 | 320;

export interface AudioFormatMeta {
  id: AudioOutputFormat;
  label: string;
  extension: string;
  mimeType: string;
  tagline: string;
  supportsBitrate: boolean;
}

export const AUDIO_OUTPUT_FORMATS: ReadonlyArray<AudioFormatMeta> = [
  {
    id: 'mp3',
    label: 'MP3',
    extension: '.mp3',
    mimeType: 'audio/mpeg',
    tagline: 'Universal — plays on every phone, car, and editor',
    supportsBitrate: true,
  },
  {
    id: 'wav',
    label: 'WAV',
    extension: '.wav',
    mimeType: 'audio/wav',
    tagline: 'Uncompressed lossless PCM for podcasts & editing',
    supportsBitrate: false,
  },
  {
    id: 'm4a',
    label: 'M4A (AAC)',
    extension: '.m4a',
    mimeType: 'audio/mp4',
    tagline: 'Compact high-efficiency Apple & YouTube audio',
    supportsBitrate: true,
  },
  {
    id: 'flac',
    label: 'FLAC',
    extension: '.flac',
    mimeType: 'audio/flac',
    tagline: 'Lossless studio quality with smaller file size',
    supportsBitrate: false,
  },
];

export const AUDIO_BITRATE_OPTIONS: ReadonlyArray<{
  kbps: AudioBitrateKbps;
  label: string;
  hint: string;
}> = [
  { kbps: 128, label: '128 kbps', hint: 'Smaller file (voice & speech)' },
  { kbps: 192, label: '192 kbps', hint: 'Balanced (recommended)' },
  { kbps: 320, label: '320 kbps', hint: 'Maximum quality (music & studio)' },
];

export function buildExtractedAudioFilename(
  sourceFilename: string,
  format: AudioOutputFormat,
): string {
  const cleaned = sourceFilename.trim().replace(/\.[^.]+$/, '') || 'caplocal-audio';
  return `${cleaned}.${format}`;
}

export function validateTrimRange(
  startSeconds: number | null,
  endSeconds: number | null,
): { valid: boolean; error?: string; trim?: { start?: number; end?: number } } {
  if (startSeconds !== null && (!Number.isFinite(startSeconds) || startSeconds < 0)) {
    return { valid: false, error: 'Trim start time must be 0 or greater.' };
  }
  if (endSeconds !== null && (!Number.isFinite(endSeconds) || endSeconds <= 0)) {
    return { valid: false, error: 'Trim end time must be greater than 0.' };
  }
  if (
    startSeconds !== null &&
    endSeconds !== null &&
    endSeconds <= startSeconds + 0.1
  ) {
    return {
      valid: false,
      error: 'Trim end time must be after the trim start time.',
    };
  }

  if (startSeconds === null && endSeconds === null) {
    return { valid: true };
  }

  return {
    valid: true,
    trim: {
      ...(startSeconds !== null ? { start: startSeconds } : {}),
      ...(endSeconds !== null ? { end: endSeconds } : {}),
    },
  };
}

export interface AudioExtractResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

let mp3EncoderRegistered = false;

/**
 * Extracts or converts audio from a local video/audio file (MP4, MKV, MOV, WebM, M4V, OGV, etc.)
 * into MP3, WAV, M4A, or FLAC completely inside the browser using Mediabunny + LAME MP3 encoder.
 * Zero server uploads, zero file size paywalls, zero watermarks.
 */
export async function extractAudioFromMedia(params: {
  file: File;
  format: AudioOutputFormat;
  bitrateKbps: AudioBitrateKbps;
  trimStartSeconds?: number | null;
  trimEndSeconds?: number | null;
  onProgress: (percent: number) => void;
  signal?: AbortSignal;
}): Promise<AudioExtractResult> {
  const trimCheck = validateTrimRange(
    params.trimStartSeconds ?? null,
    params.trimEndSeconds ?? null,
  );
  if (!trimCheck.valid) {
    throw new Error(trimCheck.error ?? 'Invalid trim time range.');
  }

  const {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    canEncodeAudio,
    Conversion,
    ConversionCanceledError,
    FlacOutputFormat,
    Input,
    Mp3OutputFormat,
    Mp4OutputFormat,
    Output,
    WavOutputFormat,
  } = await import('mediabunny');

  if (params.format === 'mp3' && !mp3EncoderRegistered) {
    const hasNativeMp3 = await canEncodeAudio('mp3').catch(() => false);
    if (!hasNativeMp3) {
      const { registerMp3Encoder } = await import('@mediabunny/mp3-encoder');
      registerMp3Encoder();
    }
    mp3EncoderRegistered = true;
  }

  const formatMeta =
    AUDIO_OUTPUT_FORMATS.find((f) => f.id === params.format) ??
    AUDIO_OUTPUT_FORMATS[0]!;

  const input = new Input({
    source: new BlobSource(params.file),
    formats: ALL_FORMATS,
  });

  const target = new BufferTarget();
  const outputFormat =
    params.format === 'mp3'
      ? new Mp3OutputFormat()
      : params.format === 'wav'
        ? new WavOutputFormat()
        : params.format === 'flac'
          ? new FlacOutputFormat()
          : new Mp4OutputFormat({ fastStart: 'in-memory' });

  const output = new Output({
    format: outputFormat,
    target,
  });

  const audioOptions =
    params.format === 'mp3'
      ? {
          codec: 'mp3' as const,
          bitrate: params.bitrateKbps * 1000,
          forceTranscode: true,
        }
      : params.format === 'm4a'
        ? {
            codec: 'aac' as const,
            bitrate: params.bitrateKbps * 1000,
            forceTranscode: true,
          }
        : params.format === 'flac'
          ? {
              codec: 'flac' as const,
              forceTranscode: true,
            }
          : {
              // Uncompressed 16-bit PCM WAV
              forceTranscode: true,
            };

  const conversion = await Conversion.init({
    input,
    output,
    tracks: 'primary',
    showWarnings: false,
    ...(trimCheck.trim ? { trim: trimCheck.trim } : {}),
    video: { discard: true },
    audio: audioOptions,
  });

  if (!conversion.isValid) {
    input.dispose();
    throw new Error(
      `Could not extract ${formatMeta.label} audio from this file in your browser. Make sure the file has an audio track (or try WAV / MP3 format).`,
    );
  }

  const onAbort = () => {
    void conversion.cancel();
  };
  params.signal?.addEventListener('abort', onAbort, { once: true });

  conversion.onProgress = (ratio) => {
    params.onProgress(Math.min(99, Math.max(1, Math.round(ratio * 100))));
  };

  try {
    await conversion.execute();
  } catch (err) {
    if (err instanceof ConversionCanceledError || params.signal?.aborted) {
      throw new DOMException('Audio extraction cancelled by user.', 'AbortError');
    }
    throw err;
  } finally {
    params.signal?.removeEventListener('abort', onAbort);
    input.dispose();
  }

  if (!target.buffer) {
    throw new Error('Audio extraction finished without producing output bytes.');
  }

  params.onProgress(100);
  const blob = new Blob([target.buffer], { type: formatMeta.mimeType });
  return {
    blob,
    filename: buildExtractedAudioFilename(params.file.name, params.format),
    mimeType: formatMeta.mimeType,
    sizeBytes: blob.size,
  };
}
