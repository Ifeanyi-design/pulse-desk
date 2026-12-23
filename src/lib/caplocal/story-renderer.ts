import type { CaptionStyleConfig } from '@/types/captions';
import { renderCaptionFrame } from "@/lib/caplocal/caption-renderer";
import {
  CHAT_THEMES,
  STORY_GRADIENTS,
  type ChatThemeId,
  type StoryGradientId,
  type StoryMode,
  type StoryPostConfig,
  type StoryTimeline,
} from "@/lib/caplocal/story-timeline";

export interface StoryFrameRenderParams {
  mode: StoryMode;
  timeline: StoryTimeline;
  currentTime: number;
  gradientId: StoryGradientId;
  chatTheme: ChatThemeId;
  contactName: string;
  postConfig: StoryPostConfig;
  showCaptions: boolean;
  captionStyle: CaptionStyleConfig;
  /** Optional background video frame or canvas already decoded for this timestamp. */
  backgroundSource?: CanvasImageSource | null;
  backgroundWidth?: number;
  backgroundHeight?: number;
  /** When true, assumes the caller already painted the background onto ctx. */
  skipBackground?: boolean;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Draws a rich animated 9:16 backdrop gradient with softly drifting glowing orbs
 * so stories look polished even without an uploaded background video.
 */
export function drawAnimatedGradientBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  gradientId: StoryGradientId,
  timeSec: number,
): void {
  const meta =
    STORY_GRADIENTS.find((g) => g.id === gradientId) ?? STORY_GRADIENTS[0]!;

  const grad = ctx.createLinearGradient(0, 0, width * 0.4, height);
  grad.addColorStop(0, meta.stops[0]);
  grad.addColorStop(0.5, meta.stops[1]);
  grad.addColorStop(1, meta.stops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle animated glowing orbs
  const orb1X = width * (0.28 + 0.16 * Math.sin(timeSec * 0.65));
  const orb1Y = height * (0.24 + 0.1 * Math.cos(timeSec * 0.5));
  const orb1R = Math.max(width, height) * 0.42;
  const g1 = ctx.createRadialGradient(orb1X, orb1Y, 0, orb1X, orb1Y, orb1R);
  g1.addColorStop(0, meta.orbA);
  g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, width, height);

  const orb2X = width * (0.74 + 0.15 * Math.cos(timeSec * 0.55));
  const orb2Y = height * (0.74 + 0.1 * Math.sin(timeSec * 0.7));
  const orb2R = Math.max(width, height) * 0.46;
  const g2 = ctx.createRadialGradient(orb2X, orb2Y, 0, orb2X, orb2Y, orb2R);
  g2.addColorStop(0, meta.orbB);
  g2.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, width, height);

  // Faint geometric dot texture
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  const step = Math.max(24, Math.round(width / 16));
  const driftY = (timeSec * 14) % step;
  for (let y = -step; y < height + step; y += step) {
    for (let x = step / 2; x < width; x += step) {
      ctx.beginPath();
      ctx.arc(x, y + driftY, Math.max(1, width * 0.0022), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Draws an uploaded background video frame scaled to cover 9:16 cleanly,
 * plus a gentle dark scrim so foreground story cards and captions stay readable.
 */
export function drawBackgroundVideoCover(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): void {
  const safeSrcW = Math.max(1, srcW);
  const safeSrcH = Math.max(1, srcH);
  const scale = Math.max(dstW / safeSrcW, dstH / safeSrcH);
  const drawW = safeSrcW * scale;
  const drawH = safeSrcH * scale;
  const dx = (dstW - drawW) / 2;
  const dy = (dstH - drawH) / 2;

  ctx.drawImage(source, dx, dy, drawW, drawH);

  // Soft cinematic scrim for foreground readability
  const scrim = ctx.createLinearGradient(0, 0, 0, dstH);
  scrim.addColorStop(0, 'rgba(6, 9, 18, 0.32)');
  scrim.addColorStop(0.5, 'rgba(6, 9, 18, 0.24)');
  scrim.addColorStop(1, 'rgba(6, 9, 18, 0.45)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, dstW, dstH);
}

/**
 * Draws CapLocal's original mobile chat story card inside the 9:16 safe zone,
 * popping messages in smoothly as each voice clip begins and auto-scrolling upward.
 */
function drawChatStoryCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  params: StoryFrameRenderParams,
): void {
  const theme = CHAT_THEMES[params.chatTheme] ?? CHAT_THEMES.midnight;
  const items = params.timeline.items;
  const t = params.currentTime;

  const cardW = width * 0.86;
  const cardX = (width - cardW) / 2;
  const cardY = params.showCaptions ? height * 0.13 : height * 0.16;
  const cardH = params.showCaptions ? height * 0.50 : height * 0.62;
  const cardRadius = Math.round(width * 0.045);

  ctx.save();
  // Card drop shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
  ctx.shadowBlur = Math.round(width * 0.045);
  ctx.shadowOffsetY = Math.round(height * 0.012);

  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.fillStyle = theme.cardBg;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = Math.max(1.5, width * 0.0025);
  ctx.strokeStyle = theme.cardBorder;
  ctx.stroke();

  // Clip interior to card bounds
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.clip();

  // Header bar
  const headerH = Math.round(height * 0.068);
  ctx.fillStyle = theme.headerBg;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Subtle header bottom divider
  ctx.fillStyle = theme.cardBorder;
  ctx.fillRect(cardX, cardY + headerH - 1, cardW, 1);

  // Avatar circle with initials
  const contact = params.contactName.trim() || 'Chat Story';
  const initials = contact
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'CS';
  const avatarR = Math.round(headerH * 0.32);
  const avatarX = cardX + width * 0.04 + avatarR;
  const avatarY = cardY + headerH / 2;

  ctx.beginPath();
  ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
  ctx.fillStyle = theme.avatarBg;
  ctx.fill();

  ctx.fillStyle = theme.avatarText;
  ctx.font = `800 ${Math.round(avatarR * 0.9)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials, avatarX, avatarY + 1);

  // Contact name + generic active dot
  const nameX = avatarX + avatarR + width * 0.025;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.headerText;
  ctx.font = `700 ${Math.round(width * 0.034)}px Inter, system-ui, sans-serif`;
  ctx.fillText(contact.slice(0, 28), nameX, avatarY - headerH * 0.13);

  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(nameX + 4, avatarY + headerH * 0.18, Math.max(3, width * 0.0055), 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.headerSubtext;
  ctx.font = `500 ${Math.round(width * 0.023)}px Inter, system-ui, sans-serif`;
  ctx.fillText('Active chat', nameX + width * 0.02, avatarY + headerH * 0.19);

  // Message stream viewport
  const bodyTop = cardY + headerH + height * 0.016;
  const bodyBottom = cardY + cardH - height * 0.018;
  const bodyH = Math.max(40, bodyBottom - bodyTop);
  const padX = width * 0.036;
  const maxBubbleW = cardW * 0.74;
  const fontSize = Math.round(width * 0.033);
  const lineHeight = Math.round(fontSize * 1.32);
  const bubblePadX = Math.round(width * 0.032);
  const bubblePadY = Math.round(height * 0.012);
  const bubbleGap = Math.round(height * 0.013);
  const bubbleRadius = Math.round(width * 0.034);

  ctx.save();
  ctx.beginPath();
  ctx.rect(cardX, bodyTop, cardW, bodyH);
  ctx.clip();

  ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;

  const visibleItems = items.filter((item) => t >= item.start - 0.01);
  // Check if next message is arriving within 0.28s to show a clean typing bubble
  const upcoming = items.find((item) => item.start > t && item.start - t <= 0.34);

  interface MeasuredBubble {
    side: 'left' | 'right';
    lines: string[];
    width: number;
    height: number;
    animProgress: number;
    isTyping?: boolean;
  }

  const measured: MeasuredBubble[] = visibleItems.map((item) => {
    const lines = wrapTextLines(ctx, item.text, maxBubbleW - bubblePadX * 2);
    const maxTextW = Math.max(
      fontSize * 1.8,
      ...lines.map((l) => ctx.measureText(l).width),
    );
    const bW = Math.min(maxBubbleW, maxTextW + bubblePadX * 2);
    const bH = lines.length * lineHeight + bubblePadY * 2;
    const animProgress =
      item.index === 0 && t < 0.05
        ? 1
        : easeOutCubic((t - item.start) / 0.22);
    return {
      side: item.side === 'right' ? 'right' : 'left',
      lines,
      width: bW,
      height: bH,
      animProgress,
    };
  });

  if (upcoming) {
    measured.push({
      side: upcoming.side === 'right' ? 'right' : 'left',
      lines: [],
      width: Math.round(width * 0.14),
      height: Math.round(lineHeight + bubblePadY * 1.6),
      animProgress: 1,
      isTyping: true,
    });
  }

  const totalStackH = measured.reduce(
    (acc, b, idx) => acc + b.height + (idx > 0 ? bubbleGap : 0),
    0,
  );

  // Auto-scroll smoothly upward once bubbles exceed the visible chat height
  const scrollOffset = Math.max(0, totalStackH - bodyH);
  let cursorY = bodyTop - scrollOffset;

  for (const bubble of measured) {
    const bx =
      bubble.side === 'right'
        ? cardX + cardW - padX - bubble.width
        : cardX + padX;
    const slideY = (1 - bubble.animProgress) * (height * 0.018);
    const drawY = cursorY + slideY;

    if (drawY + bubble.height >= bodyTop - 10 && drawY <= bodyBottom + 10) {
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.75 * bubble.animProgress;

      drawRoundedRectPath(ctx, bx, drawY, bubble.width, bubble.height, bubbleRadius);
      ctx.fillStyle =
        bubble.side === 'right' ? theme.rightBubbleBg : theme.leftBubbleBg;
      ctx.fill();

      if (bubble.isTyping) {
        const dotR = Math.max(2.5, width * 0.0055);
        const midY = drawY + bubble.height / 2;
        const midX = bx + bubble.width / 2;
        ctx.fillStyle =
          bubble.side === 'right' ? theme.rightBubbleText : theme.leftBubbleText;
        for (let d = -1; d <= 1; d += 1) {
          const bounce = Math.sin(t * 10 + d * 1.1) * (dotR * 0.75);
          ctx.beginPath();
          ctx.arc(midX + d * dotR * 3.1, midY + bounce, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle =
          bubble.side === 'right' ? theme.rightBubbleText : theme.leftBubbleText;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        bubble.lines.forEach((line, lineIdx) => {
          ctx.fillText(
            line,
            bx + bubblePadX,
            drawY + bubblePadY + lineIdx * lineHeight + 1,
          );
        });
      }

      ctx.restore();
    }

    cursorY += bubble.height + bubbleGap;
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Draws CapLocal's original Post Story card (independent card design, no third-party logos).
 * Shows the full headline card during title narration, then transitions cleanly during body narration.
 */
function drawPostStoryCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  params: StoryFrameRenderParams,
): void {
  const { postConfig, timeline, currentTime, showCaptions } = params;
  const activeItem =
    timeline.items.find(
      (item) => currentTime >= item.start && currentTime <= item.end + 0.3,
    ) ?? timeline.items[0];
  const isTitlePhase = Boolean(activeItem?.isTitle) || timeline.items.length === 0;

  const cardW = width * 0.86;
  const cardX = (width - cardW) / 2;
  const padX = Math.round(width * 0.048);
  const padY = Math.round(height * 0.024);
  const cardRadius = Math.round(width * 0.045);

  const tag = (postConfig.tag.trim() || 'StoryTime').replace(/^#+/, '');
  const author = postConfig.author.trim() || 'storyteller';
  const titleText = postConfig.title.trim() || 'Your story headline appears here';

  ctx.save();

  const titleFontSize = Math.round(
    width * (isTitlePhase || !showCaptions ? 0.044 : 0.032),
  );
  const titleLineHeight = Math.round(titleFontSize * 1.28);
  ctx.font = `800 ${titleFontSize}px Inter, system-ui, sans-serif`;
  const titleLines = wrapTextLines(ctx, titleText, cardW - padX * 2).slice(
    0,
    isTitlePhase || !showCaptions ? 5 : 3,
  );

  // If captions are turned off during body phase, show the active body sentence right inside the card
  const bodyFontSize = Math.round(width * 0.034);
  const bodyLineHeight = Math.round(bodyFontSize * 1.36);
  let bodyLines: string[] = [];
  if (!isTitlePhase && !showCaptions && activeItem) {
    ctx.font = `500 ${bodyFontSize}px Inter, system-ui, sans-serif`;
    bodyLines = wrapTextLines(ctx, activeItem.text, cardW - padX * 2).slice(0, 6);
  }

  const headerH = Math.round(height * 0.042);
  const footerH = Math.round(height * 0.04);
  const bodyBlockH =
    bodyLines.length > 0 ? bodyLines.length * bodyLineHeight + height * 0.022 : 0;
  const cardH =
    padY * 2 +
    headerH +
    titleLines.length * titleLineHeight +
    bodyBlockH +
    footerH +
    height * 0.012;

  const cardY =
    isTitlePhase || !showCaptions
      ? Math.max(height * 0.16, (height - cardH) * 0.42)
      : height * 0.13;

  const entryScale =
    isTitlePhase && activeItem
      ? 0.92 + 0.08 * easeOutCubic((currentTime - activeItem.start) / 0.25)
      : 1;

  ctx.translate(width / 2, cardY + cardH / 2);
  ctx.scale(entryScale, entryScale);
  ctx.translate(-width / 2, -(cardY + cardH / 2));

  // Shadow + white/slate elevated story card
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = Math.round(width * 0.05);
  ctx.shadowOffsetY = Math.round(height * 0.014);

  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, cardRadius);
  ctx.fillStyle = 'rgba(17, 23, 39, 0.94)';
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = Math.max(1.5, width * 0.003);
  ctx.strokeStyle = 'rgba(99, 102, 241, 0.45)';
  ctx.stroke();

  // Top tag pill + author
  let cursorY = cardY + padY;
  const tagText = `#${tag}`;
  const tagFontSize = Math.round(width * 0.026);
  ctx.font = `700 ${tagFontSize}px Inter, system-ui, sans-serif`;
  const tagW = ctx.measureText(tagText).width + width * 0.036;
  const tagH = Math.round(tagFontSize * 1.7);

  drawRoundedRectPath(ctx, cardX + padX, cursorY, tagW, tagH, tagH / 2);
  ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
  ctx.fill();

  ctx.fillStyle = '#67E8F9';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, cardX + padX + tagW / 2, cursorY + tagH / 2 + 1);

  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 ${Math.round(width * 0.025)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText(
    `by ${author.slice(0, 24)}`,
    cardX + padX + tagW + width * 0.024,
    cursorY + tagH / 2 + 1,
  );

  cursorY += headerH + height * 0.008;

  // Headline
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `800 ${titleFontSize}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, cardX + padX, cursorY + idx * titleLineHeight);
  });
  cursorY += titleLines.length * titleLineHeight;

  // Optional inline body text (when captions are disabled)
  if (bodyLines.length > 0) {
    cursorY += height * 0.016;
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 ${bodyFontSize}px Inter, system-ui, sans-serif`;
    bodyLines.forEach((line, idx) => {
      ctx.fillText(line, cardX + padX, cursorY + idx * bodyLineHeight);
    });
    cursorY += bodyLines.length * bodyLineHeight;
  }

  // Generic engagement counter bar (no third-party brand icons)
  const footY = cardY + cardH - padY - footerH * 0.5;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(cardX + padX, footY - footerH * 0.65, cardW - padX * 2, 1);

  ctx.fillStyle = '#94A3B8';
  ctx.font = `700 ${Math.round(width * 0.026)}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const likes = postConfig.likes.trim() || '4.8k';
  const comments = postConfig.comments.trim() || '312';
  ctx.fillText(`▲ ${likes}   •   💬 ${comments} comments`, cardX + padX, footY);

  ctx.restore();
}

/**
 * Renders a complete 9:16 Story Video frame (background -> chat/post card -> captions).
 * Used identically for live interactive Canvas preview and WebCodecs MP4 export.
 */
export function renderStoryCompositeFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  params: StoryFrameRenderParams,
): void {
  if (!params.skipBackground) {
    ctx.clearRect(0, 0, width, height);

    if (params.backgroundSource && params.backgroundWidth && params.backgroundHeight) {
      drawBackgroundVideoCover(
        ctx,
        params.backgroundSource,
        params.backgroundWidth,
        params.backgroundHeight,
        width,
        height,
      );
    } else {
      drawAnimatedGradientBackground(
        ctx,
        width,
        height,
        params.gradientId,
        params.currentTime,
      );
    }
  }

  if (params.mode === 'chat') {
    drawChatStoryCard(ctx, width, height, params);
  } else {
    drawPostStoryCard(ctx, width, height, params);
  }

  if (params.showCaptions && params.timeline.segments.length > 0) {
    renderCaptionFrame(
      ctx,
      width,
      height,
      params.timeline.segments,
      params.currentTime,
      params.captionStyle,
    );
  }
}
