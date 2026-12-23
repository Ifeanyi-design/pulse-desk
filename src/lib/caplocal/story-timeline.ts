import type { CaptionSegment } from '@/types/captions';
import {
  distributeWordsAcrossSegment,
  groupWordsIntoSegments,
} from "@/lib/caplocal/caption-grouping";
import { splitScriptIntoChunks } from "@/lib/caplocal/voiceover-voices";

export type StoryMode = 'chat' | 'post';

export type ChatThemeId = 'midnight' | 'slate' | 'daylight';

export type StoryGradientId =
  | 'aurora-pulse'
  | 'cyber-dusk'
  | 'ocean-drift'
  | 'ember-glow'
  | 'emerald-mist';

export interface StoryChatMessage {
  id: string;
  side: 'left' | 'right';
  text: string;
}

export interface StoryPostConfig {
  tag: string;
  author: string;
  title: string;
  body: string;
  likes: string;
  comments: string;
}

export interface StorySpokenLine {
  id: string;
  side: 'left' | 'right' | 'narrator';
  text: string;
  isTitle?: boolean;
}

export interface TimedStoryItem extends StorySpokenLine {
  index: number;
  start: number;
  end: number;
}

export interface StoryTimeline {
  items: TimedStoryItem[];
  totalDuration: number;
  segments: CaptionSegment[];
}

export interface ChatThemeMeta {
  id: ChatThemeId;
  label: string;
  cardBg: string;
  cardBorder: string;
  headerBg: string;
  headerText: string;
  headerSubtext: string;
  leftBubbleBg: string;
  leftBubbleText: string;
  rightBubbleBg: string;
  rightBubbleText: string;
  avatarBg: string;
  avatarText: string;
}

/**
 * Original CapLocal chat themes — distinct palette, rounded geometry, and typography
 * (intentionally independent of third-party messaging brands).
 */
export const CHAT_THEMES: Record<ChatThemeId, ChatThemeMeta> = {
  midnight: {
    id: 'midnight',
    label: 'Midnight Violet',
    cardBg: 'rgba(13, 17, 29, 0.90)',
    cardBorder: 'rgba(148, 163, 184, 0.22)',
    headerBg: 'rgba(20, 27, 45, 0.96)',
    headerText: '#F8FAFC',
    headerSubtext: '#94A3B8',
    leftBubbleBg: '#232B42',
    leftBubbleText: '#F1F5F9',
    rightBubbleBg: '#5B5FF0',
    rightBubbleText: '#FFFFFF',
    avatarBg: '#22D3EE',
    avatarText: '#08101A',
  },
  slate: {
    id: 'slate',
    label: 'Carbon Teal',
    cardBg: 'rgba(15, 23, 32, 0.90)',
    cardBorder: 'rgba(56, 189, 248, 0.22)',
    headerBg: 'rgba(22, 33, 46, 0.96)',
    headerText: '#F8FAFC',
    headerSubtext: '#7DD3FC',
    leftBubbleBg: '#1E293B',
    leftBubbleText: '#E2E8F0',
    rightBubbleBg: '#0EA5E9',
    rightBubbleText: '#FFFFFF',
    avatarBg: '#38BDF8',
    avatarText: '#082F49',
  },
  daylight: {
    id: 'daylight',
    label: 'Clean Daylight',
    cardBg: 'rgba(248, 250, 252, 0.94)',
    cardBorder: 'rgba(15, 23, 42, 0.14)',
    headerBg: 'rgba(241, 245, 249, 0.98)',
    headerText: '#0F172A',
    headerSubtext: '#475569',
    leftBubbleBg: '#E2E8F0',
    leftBubbleText: '#0F172A',
    rightBubbleBg: '#4F46E5',
    rightBubbleText: '#FFFFFF',
    avatarBg: '#4F46E5',
    avatarText: '#FFFFFF',
  },
};

export interface StoryGradientMeta {
  id: StoryGradientId;
  label: string;
  stops: [string, string, string];
  orbA: string;
  orbB: string;
}

export const STORY_GRADIENTS: ReadonlyArray<StoryGradientMeta> = [
  {
    id: 'aurora-pulse',
    label: 'Aurora Pulse',
    stops: ['#090D1C', '#171C3B', '#0B1325'],
    orbA: 'rgba(99, 102, 241, 0.42)',
    orbB: 'rgba(34, 211, 238, 0.34)',
  },
  {
    id: 'cyber-dusk',
    label: 'Cyber Dusk',
    stops: ['#140B24', '#2A1447', '#0F1326'],
    orbA: 'rgba(236, 72, 153, 0.38)',
    orbB: 'rgba(129, 140, 248, 0.35)',
  },
  {
    id: 'ocean-drift',
    label: 'Ocean Drift',
    stops: ['#06131F', '#0D2942', '#071B29'],
    orbA: 'rgba(14, 165, 233, 0.4)',
    orbB: 'rgba(45, 212, 191, 0.3)',
  },
  {
    id: 'ember-glow',
    label: 'Ember Glow',
    stops: ['#1C0C10', '#381520', '#130D19'],
    orbA: 'rgba(249, 115, 22, 0.38)',
    orbB: 'rgba(244, 63, 94, 0.32)',
  },
  {
    id: 'emerald-mist',
    label: 'Emerald Mist',
    stops: ['#061614', '#0F2E28', '#08171D'],
    orbA: 'rgba(16, 185, 129, 0.38)',
    orbB: 'rgba(56, 189, 248, 0.28)',
  },
];

export const SAMPLE_CHAT_CONTACT = 'Maya (Co-founder)';

export const SAMPLE_CHAT_MESSAGES: ReadonlyArray<StoryChatMessage> = [
  {
    id: 'msg-1',
    side: 'left',
    text: 'Wait, did you really ship our whole launch video from your phone?',
  },
  {
    id: 'msg-2',
    side: 'right',
    text: 'Yep. Voices, animated chat bubbles, and zero watermarks.',
  },
  {
    id: 'msg-3',
    side: 'left',
    text: 'How much did the subscription cost us this month?',
  },
  {
    id: 'msg-4',
    side: 'right',
    text: 'Literally zero dollars. Everything rendered locally in the browser.',
  },
  {
    id: 'msg-5',
    side: 'left',
    text: 'No way. Send me the link right now before our meeting starts!',
  },
];

export const SAMPLE_POST_STORY: StoryPostConfig = {
  tag: 'StoryTime',
  author: 'u/creative_builder',
  title: 'I accidentally left my mic muted during a live product pitch—and it saved the deal',
  body: 'Five minutes into our biggest client demo, I realized nobody could hear a single word I was saying. Instead of panicking, I turned on live animated captions on screen so every key point popped in bold yellow text. By the time I unmuted, the client had already typed in the chat asking where we got our video workflow. Turns out clear visuals beat loud talking every time.',
  likes: '4.8k',
  comments: '312',
};

function roundMs(seconds: number): number {
  return Math.max(0, Math.round(seconds * 1000) / 1000);
}

/**
 * Estimates spoken duration in seconds for a text line at the chosen speech speed.
 * Used for instant pre-synthesis preview and phone memory duration warnings.
 */
export function estimateLineDurationSeconds(text: string, speed = 1.0): number {
  const words = text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  if (words === 0) return 0;
  const safeSpeed = Math.max(0.7, Math.min(1.6, speed));
  // Average conversational TTS pace ~2.55 words/sec at 1.0x + tiny natural tail
  return roundMs(Math.max(0.85, words / (2.55 * safeSpeed) + 0.18));
}

/**
 * Parses a pasted bulk chat script into alternating Left/Right messages.
 * Supports prefixes like `A:`, `B:`, `Left:`, `Right:`, `Me:`, `Them:`, `1:`, `2:`.
 */
export function parseChatScriptText(raw: string): StoryChatMessage[] {
  const lines = raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const messages: StoryChatMessage[] = [];
  let nextFallbackSide: 'left' | 'right' = 'left';

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line) continue;

    let side: 'left' | 'right' = nextFallbackSide;
    let cleaned = line;

    const prefixMatch = /^([a-zA-Z0-9_-]{1,12})\s*:\s*(.+)$/.exec(line);
    if (prefixMatch) {
      const label = (prefixMatch[1] ?? '').toLowerCase();
      const body = (prefixMatch[2] ?? '').trim();
      if (body.length > 0) {
        if (['r', 'right', 'b', 'me', '2', 'sender', 'you'].includes(label)) {
          side = 'right';
        } else if (['l', 'left', 'a', 'them', '1', 'friend', 'other'].includes(label)) {
          side = 'left';
        }
        cleaned = body;
      }
    }

    messages.push({
      id: `msg-${i + 1}`,
      side,
      text: cleaned,
    });
    nextFallbackSide = side === 'left' ? 'right' : 'left';
  }

  return messages;
}

/**
 * Splits a Post Story (headline + story body) into ordered spoken clips:
 * headline first (`isTitle: true`), followed by clean sentence chunks.
 */
export function splitPostIntoSpokenItems(post: StoryPostConfig): StorySpokenLine[] {
  const lines: StorySpokenLine[] = [];
  const title = post.title.trim();
  if (title.length > 0) {
    lines.push({
      id: 'post-title',
      side: 'narrator',
      text: title,
      isTitle: true,
    });
  }

  const bodyChunks = splitScriptIntoChunks(post.body, 190);
  bodyChunks.forEach((chunk, idx) => {
    lines.push({
      id: `post-body-${idx + 1}`,
      side: 'narrator',
      text: chunk,
      isTitle: false,
    });
  });

  return lines;
}

/**
 * Converts either Chat messages or Post story config into ordered spoken lines.
 */
export function collectStorySpokenLines(
  mode: StoryMode,
  chatMessages: ReadonlyArray<StoryChatMessage>,
  postConfig: StoryPostConfig,
): StorySpokenLine[] {
  if (mode === 'chat') {
    return chatMessages
      .map((msg) => ({
        id: msg.id,
        side: msg.side,
        text: msg.text.trim(),
        isTitle: false,
      }))
      .filter((msg) => msg.text.length > 0);
  }
  return splitPostIntoSpokenItems(postConfig);
}

/**
 * Builds an exact, deterministic timeline and synced word-level CaptionSegment[]
 * from spoken lines and their durations (either estimated for instant preview
 * or exact sample-accurate durations from Kokoro voice clips).
 */
export function buildStoryTimeline(params: {
  lines: ReadonlyArray<StorySpokenLine>;
  durationsSeconds: ReadonlyArray<number>;
  pauseBetweenSeconds?: number;
  maxWordsPerLine?: number;
  tailSeconds?: number;
}): StoryTimeline {
  const pause = Math.max(0.05, params.pauseBetweenSeconds ?? 0.28);
  const maxWords = Math.max(1, params.maxWordsPerLine ?? 4);
  const tail = Math.max(0.2, params.tailSeconds ?? 0.6);

  const items: TimedStoryItem[] = [];
  const allSegments: CaptionSegment[] = [];
  let cursor = 0;

  for (let i = 0; i < params.lines.length; i += 1) {
    const line = params.lines[i];
    if (!line || !line.text.trim()) continue;

    const rawDur = params.durationsSeconds[i];
    const duration =
      typeof rawDur === 'number' && Number.isFinite(rawDur) && rawDur > 0.1
        ? roundMs(rawDur)
        : estimateLineDurationSeconds(line.text, 1.0);

    const start = roundMs(cursor);
    const end = roundMs(start + duration);

    items.push({
      ...line,
      index: items.length,
      start,
      end,
    });

    const words = distributeWordsAcrossSegment(line.text, start, end, `story-${i + 1}`);
    const grouped = groupWordsIntoSegments(words, {
      maxWordsPerLine: maxWords,
      maxCharsPerLine: 26,
      maxPauseSeconds: 1.5,
    });

    for (const seg of grouped) {
      allSegments.push({
        ...seg,
        id: `story-seg-${allSegments.length + 1}`,
      });
    }

    cursor = end + pause;
  }

  const totalDuration =
    items.length > 0
      ? roundMs((items[items.length - 1]?.end ?? 0) + tail)
      : 0;

  return {
    items,
    totalDuration,
    segments: allSegments,
  };
}

/**
 * Builds a fast estimated timeline so the user gets an instant live animated preview
 * even before synthesizing AI voices.
 */
export function buildEstimatedStoryTimeline(params: {
  mode: StoryMode;
  chatMessages: ReadonlyArray<StoryChatMessage>;
  postConfig: StoryPostConfig;
  speed: number;
  pauseBetweenSeconds?: number;
  maxWordsPerLine?: number;
}): StoryTimeline {
  const lines = collectStorySpokenLines(
    params.mode,
    params.chatMessages,
    params.postConfig,
  );
  const durations = lines.map((line) =>
    estimateLineDurationSeconds(line.text, params.speed),
  );
  return buildStoryTimeline({
    lines,
    durationsSeconds: durations,
    pauseBetweenSeconds: params.pauseBetweenSeconds,
    maxWordsPerLine: params.maxWordsPerLine,
  });
}
