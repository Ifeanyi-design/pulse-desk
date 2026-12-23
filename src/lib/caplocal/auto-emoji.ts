/**
 * Lightweight zero-RAM keyword -> emoji matcher for viral short-form captions
 * (Submagic-style automatic contextual emojis, running 100% locally in ~2 KB).
 */
const KEYWORD_EMOJI_MAP: ReadonlyArray<[RegExp, string]> = [
  [/\b(money|cash|dollar|dollars|income|earn|earning|profit|rich|paid|pay|paying|price|cost|budget|salary)\b/i, '💰'],
  [/\b(fire|insane|crazy|wild|lit|viral|banger|epic|unbelievable|explode|boom)\b/i, '🔥'],
  [/\b(stop|wait|warning|danger|mistake|never|wrong|avoid|trap|scam|careful)\b/i, '🛑'],
  [/\b(secret|tip|tips|hack|hacks|idea|ideas|trick|smart|genius|learn|strategy|think)\b/i, '💡'],
  [/\b(grow|growth|rocket|launch|scale|boost|fast|faster|speed|skyrocket|level)\b/i, '🚀'],
  [/\b(time|second|seconds|minute|minutes|hour|hours|today|now|quick|quickly|instant)\b/i, '⏱️'],
  [/\b(free|zero|gift|bonus|unlimited|save|saving)\b/i, '🎁'],
  [/\b(win|winner|winning|best|top|champion|king|queen|success|succeed|goal)\b/i, '🏆'],
  [/\b(video|videos|clip|clips|film|camera|record|recording|shoot|edit|editing|caption|captions|subtitle|subtitles)\b/i, '🎬'],
  [/\b(phone|mobile|iphone|android|app|apps|tiktok|reels|shorts)\b/i, '📱'],
  [/\b(audio|music|sound|voice|podcast|mic|microphone|song|mp3)\b/i, '🎧'],
  [/\b(laptop|computer|pc|code|coding|build|building|website|browser|ai|tech)\b/i, '💻'],
  [/\b(love|heart|amazing|awesome|beautiful|perfect|wow|magic)\b/i, '✨'],
  [/\b(laugh|funny|hilarious|joke|lol|lmao)\b/i, '😂'],
  [/\b(yes|right|true|truth|facts|real|exact|exactly|done|ready|works|working|check)\b/i, '✅'],
  [/\b(hundred|100|guarantee|guaranteed|pure|realest)\b/i, '💯'],
  [/\b(watch|look|see|eyes|focus|attention|notice|check)\b/i, '👀'],
  [/\b(energy|power|powerful|strong|electric|bolt|charge)\b/i, '⚡'],
  [/\b(target|focus|hit|nail|spot|point|key)\b/i, '🎯'],
  [/\b(world|global|everyone|people|audience|creator|creators|views|followers)\b/i, '🌍'],
  [/\b(private|privacy|local|safe|secure|lock|protect)\b/i, '🔒'],
];

/**
 * Returns a single high-impact contextual emoji for a caption segment, or null if none matches.
 */
export function pickEmojiForCaption(text: string): string | null {
  const cleaned = text.trim();
  if (!cleaned) return null;
  for (const [pattern, emoji] of KEYWORD_EMOJI_MAP) {
    if (pattern.test(cleaned)) {
      return emoji;
    }
  }
  return null;
}
