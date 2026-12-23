import type {
  CaptionSegment,
  CaptionWord,
  SubtitleParseResult,
} from '@/types/captions';

export interface GroupWordsOptions {
  /** Maximum number of words per caption segment (default: 4). */
  maxWordsPerLine?: number;
  /** Maximum characters per caption segment before forcing a wrap (default: 32). */
  maxCharsPerLine?: number;
  /** Pause gap in seconds that forces a new segment (default: 0.65). */
  maxPauseSeconds?: number;
}

const SENTENCE_END_RE = /[.!?]$/;
const SRT_TIME_RE = /^(\d{2}):(\d{2}):(\d{2}),(\d{3})$/;
const VTT_TIME_RE = /^(?:(\d{2}):)?(\d{2}):(\d{2})\.(\d{3})$/;

function roundMs(seconds: number): number {
  return Math.max(0, Math.round(seconds * 1000) / 1000);
}

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}

function pad3(n: number): string {
  return String(Math.floor(n)).padStart(3, '0');
}

/**
 * Formats seconds into SRT timestamp format: HH:MM:SS,mmm
 */
export function formatTimestampSRT(seconds: number): string {
  const safeMs = Math.max(0, Math.round(seconds * 1000));
  const hours = Math.floor(safeMs / 3_600_000);
  const minutes = Math.floor((safeMs % 3_600_000) / 60_000);
  const secs = Math.floor((safeMs % 60_000) / 1000);
  const ms = safeMs % 1000;
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(secs)},${pad3(ms)}`;
}

/**
 * Formats seconds into WebVTT timestamp format: HH:MM:SS.mmm
 */
export function formatTimestampVTT(seconds: number): string {
  return formatTimestampSRT(seconds).replace(',', '.');
}

/**
 * Formats seconds into compact studio display format: MM:SS.cc (e.g. 00:01.80)
 */
export function formatDisplayTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const centis = Math.floor((safe - Math.floor(safe)) * 100);
  return `${pad2(minutes)}:${pad2(secs)}.${pad2(centis)}`;
}

/**
 * Parses either SRT (`HH:MM:SS,mmm`) or VTT (`[HH:]MM:SS.mmm`) timestamp string into seconds.
 * Returns null if invalid.
 */
export function parseTimestamp(raw: string, format: 'srt' | 'vtt'): number | null {
  const trimmed = raw.trim();
  if (format === 'srt') {
    const match = SRT_TIME_RE.exec(trimmed);
    if (!match) return null;
    const [, hh, mm, ss, ms] = match;
    const h = Number(hh);
    const m = Number(mm);
    const s = Number(ss);
    const millis = Number(ms);
    if (m >= 60 || s >= 60) return null;
    return roundMs(h * 3600 + m * 60 + s + millis / 1000);
  }

  const match = VTT_TIME_RE.exec(trimmed);
  if (!match) return null;
  const [, hh, mm, ss, ms] = match;
  const h = hh ? Number(hh) : 0;
  const m = Number(mm);
  const s = Number(ss);
  const millis = Number(ms);
  if (m >= 60 || s >= 60) return null;
  return roundMs(h * 3600 + m * 60 + s + millis / 1000);
}

/**
 * Evenly distributes word timestamps across a segment duration when word-level
 * timings aren't explicitly provided (e.g., uploaded .srt or edited text).
 */
export function distributeWordsAcrossSegment(
  text: string,
  start: number,
  end: number,
  idPrefix: string,
): CaptionWord[] {
  const safeStart = roundMs(start);
  const safeEnd = Math.max(safeStart, roundMs(end));
  const tokens = text
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0);

  if (tokens.length === 0) return [];

  const duration = Math.max(0.05, safeEnd - safeStart);
  // Weight slightly by character length so longer spoken words hold highlight longer.
  const weights = tokens.map((token) => Math.max(1, token.replace(/[^a-zA-Z0-9]/g, '').length));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);

  let cursor = safeStart;
  return tokens.map((token, idx) => {
    const weight = weights[idx] ?? 1;
    const isLast = idx === tokens.length - 1;
    const wordEnd = isLast
      ? safeEnd
      : roundMs(cursor + (duration * weight) / totalWeight);
    const word: CaptionWord = {
      id: `${idPrefix}-w${idx + 1}`,
      text: token,
      start: roundMs(cursor),
      end: Math.max(roundMs(cursor), wordEnd),
    };
    cursor = word.end;
    return word;
  });
}

/**
 * Groups flat word-level timestamps (e.g., from Whisper `return_timestamps: 'word'`)
 * into punchy short-form caption segments optimized for vertical 9:16 readability.
 */
export function groupWordsIntoSegments(
  words: CaptionWord[],
  options: GroupWordsOptions = {},
): CaptionSegment[] {
  const maxWords = Math.max(1, options.maxWordsPerLine ?? 4);
  const maxChars = Math.max(8, options.maxCharsPerLine ?? 32);
  const maxPause = Math.max(0.1, options.maxPauseSeconds ?? 0.65);

  const cleaned = words
    .map((w) => ({
      ...w,
      text: w.text.trim(),
      start: roundMs(w.start),
      end: Math.max(roundMs(w.start), roundMs(w.end)),
    }))
    .filter((w) => w.text.length > 0);

  if (cleaned.length === 0) return [];

  const segments: CaptionSegment[] = [];
  let bucket: CaptionWord[] = [];

  const flushBucket = () => {
    if (bucket.length === 0) return;
    const first = bucket[0];
    const last = bucket[bucket.length - 1];
    if (!first || !last) return;
    const index = segments.length + 1;
    segments.push({
      id: `seg-${index}`,
      start: first.start,
      end: Math.max(first.start, last.end),
      text: bucket.map((w) => w.text).join(' '),
      words: bucket.map((w, idx) => ({
        ...w,
        id: w.id || `seg-${index}-w${idx + 1}`,
      })),
    });
    bucket = [];
  };

  for (const word of cleaned) {
    if (bucket.length > 0) {
      const prev = bucket[bucket.length - 1];
      const projectedText = [...bucket.map((w) => w.text), word.text].join(' ');
      const gap = prev ? word.start - prev.end : 0;

      if (
        bucket.length >= maxWords ||
        projectedText.length > maxChars ||
        gap >= maxPause
      ) {
        flushBucket();
      }
    }

    bucket.push(word);

    if (SENTENCE_END_RE.test(word.text)) {
      flushBucket();
    }
  }

  flushBucket();
  return segments;
}

/**
 * Parses an SRT subtitle document into structured CaptionSegments.
 * Returns actionable line-numbered errors if timestamps are malformed.
 */
export function parseSRT(raw: string): SubtitleParseResult {
  const normalized = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');

  if (normalized.trim().length === 0) {
    return {
      ok: false,
      error: {
        line: 1,
        message: 'The subtitle file is empty.',
        expected: '00:00:00,200 --> 00:00:01,800',
      },
    };
  }

  const segments: CaptionSegment[] = [];
  let i = 0;

  while (i < lines.length) {
    // Skip blank lines between blocks
    while (i < lines.length && (lines[i] ?? '').trim() === '') {
      i += 1;
    }
    if (i >= lines.length) break;

    // Optional numeric cue index line
    const maybeIndex = (lines[i] ?? '').trim();
    if (/^\d+$/.test(maybeIndex)) {
      i += 1;
    }

    if (i >= lines.length) break;

    const timingLineNumber = i + 1;
    const timingLine = (lines[i] ?? '').trim();
    const arrowParts = timingLine.split('-->');

    if (arrowParts.length !== 2) {
      return {
        ok: false,
        error: {
          line: timingLineNumber,
          message: `Line ${timingLineNumber} has a broken timestamp.`,
          expected: '00:00:03,400 --> 00:00:05,100',
        },
      };
    }

    const startRaw = arrowParts[0]?.trim() ?? '';
    const endRaw = (arrowParts[1]?.trim() ?? '').split(/\s+/)[0] ?? '';
    const start = parseTimestamp(startRaw, 'srt');
    const end = parseTimestamp(endRaw, 'srt');

    if (start === null || end === null || end < start) {
      return {
        ok: false,
        error: {
          line: timingLineNumber,
          message: `Line ${timingLineNumber} has a broken timestamp.`,
          expected: '00:00:03,400 --> 00:00:05,100',
        },
      };
    }

    i += 1;
    const textLines: string[] = [];
    while (i < lines.length && (lines[i] ?? '').trim() !== '') {
      textLines.push((lines[i] ?? '').trim());
      i += 1;
    }

    const text = textLines.join(' ').replace(/\s+/g, ' ').trim();
    if (text.length > 0) {
      const segId = `seg-${segments.length + 1}`;
      segments.push({
        id: segId,
        start,
        end,
        text,
        words: distributeWordsAcrossSegment(text, start, end, segId),
      });
    }
  }

  if (segments.length === 0) {
    return {
      ok: false,
      error: {
        line: 1,
        message: 'No valid subtitle cues were found.',
        expected: '00:00:00,200 --> 00:00:01,800',
      },
    };
  }

  return { ok: true, format: 'srt', segments };
}

/**
 * Parses a WebVTT subtitle document into structured CaptionSegments.
 */
export function parseVTT(raw: string): SubtitleParseResult {
  const normalized = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');

  if (normalized.trim().length === 0) {
    return {
      ok: false,
      error: {
        line: 1,
        message: 'The WebVTT file is empty.',
        expected: 'WEBVTT',
      },
    };
  }

  let i = 0;
  while (i < lines.length && (lines[i] ?? '').trim() === '') {
    i += 1;
  }

  const firstLine = (lines[i] ?? '').trim();
  if (!firstLine.startsWith('WEBVTT')) {
    return {
      ok: false,
      error: {
        line: i + 1,
        message: `Line ${i + 1} is missing the WEBVTT header.`,
        expected: 'WEBVTT',
      },
    };
  }
  i += 1;

  // Skip optional header metadata lines until first blank line
  while (i < lines.length && (lines[i] ?? '').trim() !== '') {
    i += 1;
  }

  const segments: CaptionSegment[] = [];

  while (i < lines.length) {
    while (i < lines.length && (lines[i] ?? '').trim() === '') {
      i += 1;
    }
    if (i >= lines.length) break;

    const current = (lines[i] ?? '').trim();

    // Skip NOTE or STYLE blocks
    if (current.startsWith('NOTE') || current.startsWith('STYLE') || current.startsWith('REGION')) {
      i += 1;
      while (i < lines.length && (lines[i] ?? '').trim() !== '') {
        i += 1;
      }
      continue;
    }

    // Optional cue identifier line before the `-->` timing line
    if (!current.includes('-->') && i + 1 < lines.length && (lines[i + 1] ?? '').includes('-->')) {
      i += 1;
    }

    const timingLineNumber = i + 1;
    const timingLine = (lines[i] ?? '').trim();
    const arrowParts = timingLine.split('-->');

    if (arrowParts.length !== 2) {
      return {
        ok: false,
        error: {
          line: timingLineNumber,
          message: `Line ${timingLineNumber} has a broken WebVTT timestamp.`,
          expected: '00:00:03.400 --> 00:00:05.100',
        },
      };
    }

    const startRaw = arrowParts[0]?.trim() ?? '';
    const endRaw = (arrowParts[1]?.trim() ?? '').split(/\s+/)[0] ?? '';
    const start = parseTimestamp(startRaw, 'vtt');
    const end = parseTimestamp(endRaw, 'vtt');

    if (start === null || end === null || end < start) {
      return {
        ok: false,
        error: {
          line: timingLineNumber,
          message: `Line ${timingLineNumber} has a broken WebVTT timestamp.`,
          expected: '00:00:03.400 --> 00:00:05.100',
        },
      };
    }

    i += 1;
    const textLines: string[] = [];
    while (i < lines.length && (lines[i] ?? '').trim() !== '') {
      // Strip inline VTT tags like <c>, <b>, <i>
      const stripped = (lines[i] ?? '').replace(/<[^>]+>/g, '').trim();
      if (stripped.length > 0) {
        textLines.push(stripped);
      }
      i += 1;
    }

    const text = textLines.join(' ').replace(/\s+/g, ' ').trim();
    if (text.length > 0) {
      const segId = `seg-${segments.length + 1}`;
      segments.push({
        id: segId,
        start,
        end,
        text,
        words: distributeWordsAcrossSegment(text, start, end, segId),
      });
    }
  }

  if (segments.length === 0) {
    return {
      ok: false,
      error: {
        line: 1,
        message: 'No valid WebVTT cues were found.',
        expected: '00:00:00.200 --> 00:00:01.800',
      },
    };
  }

  return { ok: true, format: 'vtt', segments };
}

/**
 * Auto-detects WebVTT vs. SRT and parses accordingly.
 */
export function parseSubtitles(raw: string): SubtitleParseResult {
  const trimmed = raw.replace(/^\uFEFF/, '').trimStart();
  if (trimmed.startsWith('WEBVTT')) {
    return parseVTT(raw);
  }
  return parseSRT(raw);
}

/**
 * Serializes CaptionSegments to valid SubRip (.srt) format.
 */
export function serializeSRT(segments: CaptionSegment[]): string {
  return segments
    .map((seg, idx) => {
      const start = formatTimestampSRT(seg.start);
      const end = formatTimestampSRT(Math.max(seg.start, seg.end));
      return `${idx + 1}\n${start} --> ${end}\n${seg.text.trim()}`;
    })
    .join('\n\n')
    .concat(segments.length > 0 ? '\n' : '');
}

/**
 * Serializes CaptionSegments to valid WebVTT (.vtt) format.
 */
export function serializeVTT(segments: CaptionSegment[]): string {
  if (segments.length === 0) return 'WEBVTT\n';
  const body = segments
    .map((seg) => {
      const start = formatTimestampVTT(seg.start);
      const end = formatTimestampVTT(Math.max(seg.start, seg.end));
      return `${start} --> ${end}\n${seg.text.trim()}`;
    })
    .join('\n\n');
  return `WEBVTT\n\n${body}\n`;
}

/**
 * Serializes CaptionSegments to clean plain text transcript (.txt).
 */
export function serializeTXT(segments: CaptionSegment[]): string {
  return segments
    .map((seg) => seg.text.trim())
    .filter((t) => t.length > 0)
    .join('\n')
    .concat(segments.length > 0 ? '\n' : '');
}

/**
 * Shifts all segment and word timestamps by `offsetMs` milliseconds,
 * clamping safely at 0 seconds so negative timestamps never occur.
 */
export function shiftTimestamps(
  segments: CaptionSegment[],
  offsetMs: number,
): CaptionSegment[] {
  const deltaSec = offsetMs / 1000;
  return segments.map((seg) => {
    const newStart = roundMs(Math.max(0, seg.start + deltaSec));
    const newEnd = roundMs(Math.max(newStart, seg.end + deltaSec));
    const words = seg.words.map((w) => {
      const wStart = roundMs(Math.max(0, w.start + deltaSec));
      const wEnd = roundMs(Math.max(wStart, w.end + deltaSec));
      return { ...w, start: wStart, end: wEnd };
    });
    return { ...seg, start: newStart, end: newEnd, words };
  });
}

/**
 * Updates a segment's text and redistributes word timestamps proportionally across its window.
 */
export function updateSegmentText(
  segments: CaptionSegment[],
  segmentId: string,
  newText: string,
): CaptionSegment[] {
  return segments.map((seg) => {
    if (seg.id !== segmentId) return seg;
    return {
      ...seg,
      text: newText,
      words: distributeWordsAcrossSegment(newText, seg.start, seg.end, seg.id),
    };
  });
}

/**
 * Splits a segment into two segments at `splitWordIndex` (defaults to midpoint).
 * If the segment has fewer than 2 words, returns the original list unchanged.
 */
export function splitSegment(
  segments: CaptionSegment[],
  segmentId: string,
  splitWordIndex?: number,
): CaptionSegment[] {
  const index = segments.findIndex((s) => s.id === segmentId);
  if (index === -1) return segments;
  const target = segments[index];
  if (!target) return segments;

  const words =
    target.words.length >= 2
      ? target.words
      : distributeWordsAcrossSegment(target.text, target.start, target.end, target.id);

  if (words.length < 2) return segments;

  const cut = Math.min(
    words.length - 1,
    Math.max(1, splitWordIndex ?? Math.ceil(words.length / 2)),
  );

  const leftWords = words.slice(0, cut);
  const rightWords = words.slice(cut);
  const leftLast = leftWords[leftWords.length - 1];
  const rightFirst = rightWords[0];
  if (!leftLast || !rightFirst) return segments;

  const splitTime = roundMs((leftLast.end + rightFirst.start) / 2);

  const leftSeg: CaptionSegment = {
    id: `${target.id}a`,
    start: target.start,
    end: Math.max(target.start, splitTime),
    text: leftWords.map((w) => w.text).join(' '),
    words: leftWords,
  };

  const rightSeg: CaptionSegment = {
    id: `${target.id}b`,
    start: Math.max(leftSeg.end, rightFirst.start),
    end: Math.max(rightFirst.start, target.end),
    text: rightWords.map((w) => w.text).join(' '),
    words: rightWords,
  };

  return [
    ...segments.slice(0, index),
    leftSeg,
    rightSeg,
    ...segments.slice(index + 1),
  ];
}

/**
 * Merges a segment with the immediately following segment.
 */
export function mergeWithNextSegment(
  segments: CaptionSegment[],
  segmentId: string,
): CaptionSegment[] {
  const index = segments.findIndex((s) => s.id === segmentId);
  if (index === -1 || index >= segments.length - 1) return segments;

  const first = segments[index];
  const second = segments[index + 1];
  if (!first || !second) return segments;

  const mergedText = `${first.text.trim()} ${second.text.trim()}`.trim();
  const mergedWords = [...first.words, ...second.words];

  const merged: CaptionSegment = {
    id: first.id,
    start: Math.min(first.start, second.start),
    end: Math.max(first.end, second.end),
    text: mergedText,
    words:
      mergedWords.length > 0
        ? mergedWords
        : distributeWordsAcrossSegment(
            mergedText,
            Math.min(first.start, second.start),
            Math.max(first.end, second.end),
            first.id,
          ),
  };

  return [
    ...segments.slice(0, index),
    merged,
    ...segments.slice(index + 2),
  ];
}

/**
 * Finds the active CaptionSegment and active word index at a given playback timestamp.
 */
export function findActiveSegmentAndWord(
  segments: CaptionSegment[],
  currentTime: number,
): { segment: CaptionSegment | null; activeWordIndex: number } {
  const segment =
    segments.find((seg) => currentTime >= seg.start && currentTime <= seg.end) ??
    null;

  if (!segment) {
    return { segment: null, activeWordIndex: -1 };
  }

  let activeWordIndex = segment.words.findIndex(
    (w) => currentTime >= w.start && currentTime <= w.end,
  );

  // If currentTime sits in a tiny inter-word gap, highlight the nearest preceding word.
  if (activeWordIndex === -1 && segment.words.length > 0) {
    for (let i = segment.words.length - 1; i >= 0; i -= 1) {
      const w = segment.words[i];
      if (w && currentTime >= w.start) {
        activeWordIndex = i;
        break;
      }
    }
    if (activeWordIndex === -1) activeWordIndex = 0;
  }

  return { segment, activeWordIndex };
}
