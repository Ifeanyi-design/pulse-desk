export type KokoroVoiceId =
  | 'af_heart'
  | 'af_bella'
  | 'af_nicole'
  | 'af_sky'
  | 'af_nova'
  | 'af_sarah'
  | 'am_adam'
  | 'am_michael'
  | 'am_fenrir'
  | 'am_onyx'
  | 'am_liam'
  | 'am_echo'
  | 'bf_emma'
  | 'bf_alice'
  | 'bf_isabella'
  | 'bm_george'
  | 'bm_daniel'
  | 'bm_fable';

export interface VoiceOption {
  id: KokoroVoiceId;
  name: string;
  accent: 'US English' | 'UK English';
  gender: 'Female' | 'Male';
  vibe: string;
  featured?: boolean;
}

/**
 * Curated top 18 highest-graded Kokoro-82M voices for TikTok, Reels, Shorts,
 * YouTube explainers, podcasts, and documentary narration (100% Apache 2.0 free).
 */
export const VOICEOVER_VOICES: ReadonlyArray<VoiceOption> = [
  {
    id: 'af_heart',
    name: 'Heart',
    accent: 'US English',
    gender: 'Female',
    vibe: 'Warm, expressive storytelling (Top Rated)',
    featured: true,
  },
  {
    id: 'am_michael',
    name: 'Michael',
    accent: 'US English',
    gender: 'Male',
    vibe: 'Crisp YouTube & explainer narrator',
    featured: true,
  },
  {
    id: 'af_bella',
    name: 'Bella',
    accent: 'US English',
    gender: 'Female',
    vibe: 'Bright, energetic TikTok & Reels voice',
    featured: true,
  },
  {
    id: 'am_adam',
    name: 'Adam',
    accent: 'US English',
    gender: 'Male',
    vibe: 'Deep, viral short-form hook voice',
    featured: true,
  },
  {
    id: 'bf_emma',
    name: 'Emma',
    accent: 'UK English',
    gender: 'Female',
    vibe: 'Polished British editorial & tutorials',
    featured: true,
  },
  {
    id: 'bm_george',
    name: 'George',
    accent: 'UK English',
    gender: 'Male',
    vibe: 'Authoritative British documentary narrator',
    featured: true,
  },
  {
    id: 'af_sky',
    name: 'Sky',
    accent: 'US English',
    gender: 'Female',
    vibe: 'Clear, upbeat social media & product demos',
  },
  {
    id: 'af_nicole',
    name: 'Nicole',
    accent: 'US English',
    gender: 'Female',
    vibe: 'Calm, intimate podcast & ASMR style',
  },
  {
    id: 'af_nova',
    name: 'Nova',
    accent: 'US English',
    gender: 'Female',
    vibe: 'Modern SaaS promo & tech voice',
  },
  {
    id: 'af_sarah',
    name: 'Sarah',
    accent: 'US English',
    gender: 'Female',
    vibe: 'Friendly conversational tutorial host',
  },
  {
    id: 'am_fenrir',
    name: 'Fenrir',
    accent: 'US English',
    gender: 'Male',
    vibe: 'Bold, dramatic trailer & gaming voice',
  },
  {
    id: 'am_onyx',
    name: 'Onyx',
    accent: 'US English',
    gender: 'Male',
    vibe: 'Smooth, resonant finance & business voice',
  },
  {
    id: 'am_liam',
    name: 'Liam',
    accent: 'US English',
    gender: 'Male',
    vibe: 'Casual Gen-Z vlog & Shorts energy',
  },
  {
    id: 'am_echo',
    name: 'Echo',
    accent: 'US English',
    gender: 'Male',
    vibe: 'Clean, balanced news & commentary voice',
  },
  {
    id: 'bf_alice',
    name: 'Alice',
    accent: 'UK English',
    gender: 'Female',
    vibe: 'Crisp UK explainer & educational guide',
  },
  {
    id: 'bf_isabella',
    name: 'Isabella',
    accent: 'UK English',
    gender: 'Female',
    vibe: 'Refined luxury brand & ad narration',
  },
  {
    id: 'bm_daniel',
    name: 'Daniel',
    accent: 'UK English',
    gender: 'Male',
    vibe: 'Modern UK tech reviewer & podcast host',
  },
  {
    id: 'bm_fable',
    name: 'Fable',
    accent: 'UK English',
    gender: 'Male',
    vibe: 'Storybook & creative Shorts narration',
  },
];

export const SAMPLE_VOICEOVER_SCRIPTS: ReadonlyArray<{
  label: string;
  text: string;
}> = [
  {
    label: 'TikTok Hook',
    text: 'Stop paying twenty dollars a month just to add captions and voiceovers to your videos. Everything you need runs right inside your browser for free, with zero watermarks.',
  },
  {
    label: 'Product Demo',
    text: 'Drop your clip, pick a studio voice, and mix it straight onto your MP4 in seconds. Your files stay private on your own device and never get uploaded to a server.',
  },
  {
    label: 'Storytelling',
    text: 'Most creators quit right before their tenth video. Keep your pacing tight, hook viewers in the first two seconds, and let clear captions carry the story even on mute.',
  },
];

/**
 * Splits a script cleanly into manageable sentences/chunks so Kokoro-82M
 * synthesizes smoothly with real progress updates and low memory usage.
 */
export function splitScriptIntoChunks(rawText: string, maxChars = 240): string[] {
  const cleaned = rawText.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);
  const chunks: string[] = [];

  for (const sentence of sentences) {
    if (sentence.length <= maxChars) {
      chunks.push(sentence);
    } else {
      // Split very long run-on sentences cleanly at commas or spaces
      const words = sentence.split(' ');
      let current = '';
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (candidate.length > maxChars && current) {
          chunks.push(current);
          current = word;
        } else {
          current = candidate;
        }
      }
      if (current) chunks.push(current);
    }
  }

  return chunks;
}

export function estimateVoiceoverDurationSeconds(
  text: string,
  speed = 1.0,
): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  const safeSpeed = Math.max(0.5, Math.min(2.0, speed));
  // Average natural narration pace is ~155 words/min (~2.58 words/sec)
  return Math.max(1, Math.round((words / (2.58 * safeSpeed)) * 10) / 10);
}
