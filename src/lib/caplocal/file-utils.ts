import { BRAND } from '@/config/brand';

export interface VideoValidationResult {
  valid: boolean;
  error?: string;
  sizeWarning?: string;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

/**
 * Shared HTML file-input `accept` attribute for all video upload pickers.
 */
export function getAcceptedVideoFileAttr(): string {
  return [
    ...BRAND.limits.acceptedMimeTypes,
    ...BRAND.limits.acceptedExtensions,
  ].join(',');
}

/**
 * Shared HTML file-input `accept` attribute for Video/Audio -> Audio converter.
 */
export function getAcceptedMediaForAudioAttr(): string {
  return [
    ...BRAND.limits.acceptedMimeTypes,
    ...BRAND.limits.acceptedExtensions,
    'audio/*',
    ...BRAND.limits.acceptedAudioExtensions,
  ].join(',');
}

/**
 * Validates a user-selected video file before loading into the local Studio.
 * Supports MP4, MOV, WebM, MKV, M4V, and OGV.
 */
export function validateVideoFile(file: {
  name: string;
  type: string;
  size: number;
}): VideoValidationResult {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = BRAND.limits.acceptedExtensions.some((ext) =>
    lowerName.endsWith(ext),
  );
  const hasAllowedMime =
    file.type.startsWith('video/') ||
    BRAND.limits.acceptedMimeTypes.some((m) => m === file.type);

  if (!hasAllowedExt && !hasAllowedMime) {
    return {
      valid: false,
      error:
        'We could not open this file. Please choose an MP4, MOV, WebM, MKV, or M4V video.',
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'This file is empty (0 bytes). Please choose another video.',
    };
  }

  const maxBytes = BRAND.limits.softMaxFileSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: true,
      sizeWarning: `This file is ${formatFileSize(file.size)}. Files over ${BRAND.limits.softMaxFileSizeMB} MB may run slower in browser memory.`,
    };
  }

  return { valid: true };
}

/**
 * Validates a video or audio file for the local Video-to-Audio (MP3/WAV/M4A/FLAC) tool.
 */
export function validateMediaForAudioExtract(file: {
  name: string;
  type: string;
  size: number;
}): VideoValidationResult {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt =
    BRAND.limits.acceptedExtensions.some((ext) => lowerName.endsWith(ext)) ||
    BRAND.limits.acceptedAudioExtensions.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime =
    file.type.startsWith('video/') || file.type.startsWith('audio/');

  if (!hasAllowedExt && !hasAllowedMime) {
    return {
      valid: false,
      error:
        'Please choose a video or audio file (MP4, MKV, MOV, WebM, M4V, WAV, M4A, MP3, or FLAC).',
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'This file is empty (0 bytes). Please choose another file.',
    };
  }

  const maxBytes = 500 * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: true,
      sizeWarning: `Large file (${formatFileSize(file.size)}). Extraction stays local on your device and may take a minute on older laptops/phones.`,
    };
  }

  return { valid: true };
}

/**
 * Parses flexible studio time inputs like `00:01.80`, `1:05.5`, or `3.4` into seconds.
 * Returns null if invalid or negative.
 */
export function parseEditableTimeInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Plain seconds float (e.g. "3.4" or "12")
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const val = Number(trimmed);
    return Number.isFinite(val) ? Math.round(val * 1000) / 1000 : null;
  }

  // MM:SS(.cc) or HH:MM:SS(.cc)
  const parts = trimmed.split(':');
  if (parts.length === 2) {
    const mm = Number(parts[0]);
    const ss = Number(parts[1]);
    if (!Number.isFinite(mm) || !Number.isFinite(ss) || mm < 0 || ss < 0 || ss >= 60) {
      return null;
    }
    return Math.round((mm * 60 + ss) * 1000) / 1000;
  }

  if (parts.length === 3) {
    const hh = Number(parts[0]);
    const mm = Number(parts[1]);
    const ss = Number(parts[2]);
    if (
      !Number.isFinite(hh) ||
      !Number.isFinite(mm) ||
      !Number.isFinite(ss) ||
      hh < 0 ||
      mm < 0 ||
      mm >= 60 ||
      ss < 0 ||
      ss >= 60
    ) {
      return null;
    }
    return Math.round((hh * 3600 + mm * 60 + ss) * 1000) / 1000;
  }

  return null;
}

/**
 * Triggers a clean browser download for generated text files (.srt, .vtt, .txt).
 */
export function triggerTextDownload(
  content: string,
  filename: string,
  mimeType = 'text/plain;charset=utf-8',
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
