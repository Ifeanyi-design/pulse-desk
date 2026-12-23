import type { CaptionSegment } from '@/types/captions';
import { distributeWordsAcrossSegment, serializeSRT } from "@/lib/caplocal/caption-grouping";

export const SAMPLE_CLIP_DURATION = 8.4;

export const SAMPLE_CLIP_SEGMENTS: CaptionSegment[] = [
  {
    id: 'sample-1',
    start: 0.2,
    end: 1.8,
    text: 'Stop paying for',
    words: distributeWordsAcrossSegment('Stop paying for', 0.2, 1.8, 'sample-1'),
  },
  {
    id: 'sample-2',
    start: 1.85,
    end: 3.4,
    text: 'auto captions',
    words: distributeWordsAcrossSegment('auto captions', 1.85, 3.4, 'sample-2'),
  },
  {
    id: 'sample-3',
    start: 3.45,
    end: 5.2,
    text: 'make them right here',
    words: distributeWordsAcrossSegment('make them right here', 3.45, 5.2, 'sample-3'),
  },
  {
    id: 'sample-4',
    start: 5.25,
    end: 6.8,
    text: '100% in your browser',
    words: distributeWordsAcrossSegment('100% in your browser', 5.25, 6.8, 'sample-4'),
  },
  {
    id: 'sample-5',
    start: 6.85,
    end: 8.2,
    text: 'zero uploads, no watermark!',
    words: distributeWordsAcrossSegment('zero uploads, no watermark!', 6.85, 8.2, 'sample-5'),
  },
];

export const SAMPLE_SRT_TEXT = serializeSRT(SAMPLE_CLIP_SEGMENTS);
