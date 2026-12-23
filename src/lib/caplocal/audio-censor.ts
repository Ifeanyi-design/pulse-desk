export type AudioCensorMode = 'mute' | 'bleep';

export interface AudioCensorRange {
  id: string;
  startSeconds: number;
  endSeconds: number;
  mode: AudioCensorMode;
}

const MIN_RANGE_SECONDS = 0.05;
const DEFAULT_BLEEP_HZ = 1000;
const DEFAULT_BLEEP_GAIN = 0.24; // ~ -12.4 dBFS broadcast censor tone
const EDGE_FADE_SECONDS = 0.008; // 8 ms anti-click crossfade

/**
 * Validates, clamps, and sorts partial mute / bleep time intervals.
 */
export function normalizeAudioCensorRanges(
  ranges: ReadonlyArray<AudioCensorRange>,
  maxDurationSeconds?: number,
): AudioCensorRange[] {
  const cleaned: AudioCensorRange[] = [];
  for (const r of ranges) {
    if (!Number.isFinite(r.startSeconds) || !Number.isFinite(r.endSeconds)) {
      continue;
    }
    const start = Math.max(0, r.startSeconds);
    const rawEnd = Math.max(start, r.endSeconds);
    const end =
      typeof maxDurationSeconds === 'number' &&
      Number.isFinite(maxDurationSeconds) &&
      maxDurationSeconds > 0
        ? Math.min(rawEnd, maxDurationSeconds)
        : rawEnd;
    if (end - start < MIN_RANGE_SECONDS) continue;
    cleaned.push({
      id: r.id,
      startSeconds: start,
      endSeconds: end,
      mode: r.mode === 'bleep' ? 'bleep' : 'mute',
    });
  }

  return cleaned.sort((a, b) => a.startSeconds - b.startSeconds);
}

/**
 * Returns whether a given timestamp falls inside a mute or bleep section.
 * If both a mute and bleep range overlap the exact same timestamp, bleep wins.
 */
export function findActiveCensorMode(
  timeSeconds: number,
  ranges: ReadonlyArray<AudioCensorRange>,
): AudioCensorMode | null {
  let matched: AudioCensorMode | null = null;
  for (const r of ranges) {
    if (timeSeconds >= r.startSeconds && timeSeconds < r.endSeconds) {
      if (r.mode === 'bleep') return 'bleep';
      matched = 'mute';
    }
  }
  return matched;
}

/**
 * Applies selective silence (mute) or a smooth 1000 Hz censor bleep directly to
 * a single float32 PCM channel slice in place.
 *
 * Uses short 8 ms fade ramps at range boundaries so edits never click or pop.
 */
export function applyCensorRangesToPcmChannel(params: {
  samples: Float32Array;
  sampleRate: number;
  startTimestampSeconds: number;
  ranges: ReadonlyArray<AudioCensorRange>;
  bleepFrequencyHz?: number;
  bleepGain?: number;
}): boolean {
  const { samples, sampleRate, startTimestampSeconds, ranges } = params;
  if (ranges.length === 0 || samples.length === 0 || sampleRate <= 0) {
    return false;
  }

  const endTimestampSeconds = startTimestampSeconds + samples.length / sampleRate;

  // Quick reject when this audio buffer does not overlap any censor range
  const overlapping = ranges.filter(
    (r) => r.endSeconds > startTimestampSeconds && r.startSeconds < endTimestampSeconds,
  );
  if (overlapping.length === 0) {
    return false;
  }

  const freq = params.bleepFrequencyHz ?? DEFAULT_BLEEP_HZ;
  const gain = params.bleepGain ?? DEFAULT_BLEEP_GAIN;
  const twoPiFreq = 2 * Math.PI * freq;

  for (let i = 0; i < samples.length; i++) {
    const t = startTimestampSeconds + i / sampleRate;
    let activeRange: AudioCensorRange | null = null;
    for (const r of overlapping) {
      if (t >= r.startSeconds && t < r.endSeconds) {
        activeRange = r;
        if (r.mode === 'bleep') break;
      }
    }
    if (!activeRange) continue;

    const distFromStart = t - activeRange.startSeconds;
    const distFromEnd = activeRange.endSeconds - t;
    const edgeDist = Math.min(distFromStart, distFromEnd);
    const fade =
      edgeDist < EDGE_FADE_SECONDS ? Math.max(0, edgeDist / EDGE_FADE_SECONDS) : 1;

    const currentSample = samples[i] ?? 0;
    if (activeRange.mode === 'mute') {
      // Smoothly attenuate original sample down to 0
      samples[i] = currentSample * (1 - fade);
    } else {
      const tone = Math.sin(twoPiFreq * t) * gain;
      samples[i] = currentSample * (1 - fade) + tone * fade;
    }
  }

  return true;
}

/**
 * Extracts lightweight normalized waveform peak bars (0..1) from a media file
 * for visual scrubbing & selective mute/bleep timeline editing.
 * Returns null cleanly if the browser cannot decode the container directly.
 */
export async function extractWaveformPeaks(
  file: File,
  barCount = 96,
): Promise<number[] | null> {
  if (typeof window === 'undefined') return null;
  // Avoid allocating huge raw PCM buffers on very large clips (> 120 MB)
  if (file.size > 120 * 1024 * 1024) return null;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  let ctx: AudioContext | null = null;
  try {
    const raw = await file.arrayBuffer();
    ctx = new AudioCtx();
    const audioBuffer = await ctx.decodeAudioData(raw.slice(0));
    const channelData = audioBuffer.getChannelData(0);
    if (!channelData || channelData.length === 0) return null;

    const count = Math.max(24, Math.min(180, barCount));
    const blockSize = Math.max(1, Math.floor(channelData.length / count));
    const peaks: number[] = [];
    let maxPeak = 0.001;

    for (let i = 0; i < count; i++) {
      const start = i * blockSize;
      const end = Math.min(channelData.length, start + blockSize);
      // Stride through samples for fast waveform extraction even on 90s clips
      const stride = Math.max(1, Math.floor((end - start) / 256));
      let peak = 0;
      for (let j = start; j < end; j += stride) {
        const abs = Math.abs(channelData[j] ?? 0);
        if (abs > peak) peak = abs;
      }
      if (peak > maxPeak) maxPeak = peak;
      peaks.push(peak);
    }

    return peaks.map((p) => Math.max(0.08, Math.min(1, p / maxPeak)));
  } catch {
    return null;
  } finally {
    if (ctx) {
      await ctx.close().catch(() => {});
    }
  }
}
