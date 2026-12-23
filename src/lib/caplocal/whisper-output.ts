import type { CaptionSegment, CaptionWord } from '@/types/captions';
import {
  distributeWordsAcrossSegment,
  groupWordsIntoSegments,
} from "@/lib/caplocal/caption-grouping";

export interface WhisperChunk {
  text: string;
  timestamp: [number | null, number | null];
}

export interface WhisperRawOutput {
  text?: string;
  chunks?: WhisperChunk[];
}

/**
 * Normalizes raw Transformers.js Whisper output (word-level or chunk-level)
 * into clean CaptionWord[] and grouped CaptionSegment[] records.
 */
export function normalizeWhisperOutput(
  output: WhisperRawOutput,
  fallbackDurationSeconds: number,
  maxWordsPerLine = 4,
): CaptionSegment[] {
  const chunks = output.chunks ?? [];
  const words: CaptionWord[] = [];

  for (let i = 0; i < chunks.length; i += 1) {
    const chunk = chunks[i];
    if (!chunk) continue;
    const text = chunk.text.trim();
    if (!text) continue;

    const startRaw = chunk.timestamp[0];
    const endRaw = chunk.timestamp[1];
    const nextStart = chunks[i + 1]?.timestamp[0] ?? null;

    const prevEnd = words[words.length - 1]?.end ?? 0;
    const start =
      typeof startRaw === 'number' && Number.isFinite(startRaw)
        ? Math.max(0, startRaw)
        : prevEnd;

    let end: number;
    if (typeof endRaw === 'number' && Number.isFinite(endRaw)) {
      end = Math.max(start + 0.05, endRaw);
    } else if (typeof nextStart === 'number' && Number.isFinite(nextStart)) {
      end = Math.max(start + 0.05, nextStart);
    } else {
      end = Math.max(
        start + 0.35,
        fallbackDurationSeconds > start ? fallbackDurationSeconds : start + 0.4,
      );
    }

    // If a chunk contains multiple space-separated words (e.g., fallback chunk timestamps),
    // split them proportionally across the chunk duration.
    const subTokens = text.split(/\s+/).filter(Boolean);
    if (subTokens.length > 1) {
      const distributed = distributeWordsAcrossSegment(
        text,
        start,
        end,
        `w-${i + 1}`,
      );
      words.push(...distributed);
    } else {
      words.push({
        id: `w-${words.length + 1}`,
        text,
        start,
        end,
      });
    }
  }

  // Fallback if Whisper returned plain text without chunks
  if (words.length === 0 && output.text && output.text.trim().length > 0) {
    const dur = Math.max(1, fallbackDurationSeconds || 4);
    const distributed = distributeWordsAcrossSegment(
      output.text.trim(),
      0,
      dur,
      'w-fallback',
    );
    words.push(...distributed);
  }

  return groupWordsIntoSegments(words, { maxWordsPerLine });
}
