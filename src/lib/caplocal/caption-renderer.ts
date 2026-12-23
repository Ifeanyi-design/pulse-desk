import type {
  CaptionSegment,
  CaptionStyleConfig,
  SafeZonePlatform,
} from '@/types/captions';
import { findActiveSegmentAndWord } from "@/lib/caplocal/caption-grouping";
import {
  CAPTION_PRESETS,
  resolveCaptionFontFamily,
} from "@/lib/caplocal/caption-presets";
import { pickEmojiForCaption } from "@/lib/caplocal/auto-emoji";
import { computeSafeZoneRects } from "@/lib/caplocal/safe-zones";

export interface Canvas2DContextLike {
  save(): void;
  restore(): void;
  clearRect(x: number, y: number, w: number, h: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  roundRect?(x: number, y: number, w: number, h: number, radii?: number | number[]): void;
  rect(x: number, y: number, w: number, h: number): void;
  moveTo?(x: number, y: number): void;
  lineTo?(x: number, y: number): void;
  fill(): void;
  stroke(): void;
  fillText(text: string, x: number, y: number): void;
  strokeText(text: string, x: number, y: number): void;
  measureText(text: string): { width: number };
  setLineDash(segments: number[]): void;
  translate?(x: number, y: number): void;
  rotate?(angle: number): void;
  createLinearGradient?(x0: number, y0: number, x1: number, y1: number): CanvasGradient;
  globalAlpha?: number;
  font: string;
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  lineJoin: CanvasLineJoin;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
}

function drawRoundedRect(
  ctx: Canvas2DContextLike,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.rect(x, y, w, h);
  }
}

interface WrappedLine {
  words: Array<{ text: string; wordIndex: number; width: number }>;
  totalWidth: number;
}

/**
 * Smooth ease-out curve for snappy 0 -> 1 word onset animations.
 */
function easeOutBack(progress: number): number {
  const t = Math.max(0, Math.min(1, progress));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Pure deterministic Canvas2D caption renderer.
 * Shared identically between live video preview and WebCodecs MP4 export.
 */
export function renderCaptionFrame(
  ctx: Canvas2DContextLike,
  width: number,
  height: number,
  segments: CaptionSegment[],
  currentTime: number,
  style: CaptionStyleConfig,
): void {
  const { segment, activeWordIndex } = findActiveSegmentAndWord(segments, currentTime);
  if (!segment) return;

  const preset = CAPTION_PRESETS[style.preset];
  const fontFamily = resolveCaptionFontFamily(style.fontPreset ?? preset.fontPreset);
  const fontStylePrefix = style.italic ? 'italic ' : '';
  const fontSizePx = Math.max(16, Math.round((height * style.fontSizePct) / 100));
  const maxLineWidth = width * 0.84;
  const lineHeight = Math.round(fontSizePx * 1.3);

  ctx.save();
  ctx.font = `${fontStylePrefix}${preset.fontWeight} ${fontSizePx}px ${fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';

  const rawWords =
    segment.words.length > 0
      ? segment.words.map((w) => w.text)
      : segment.text.trim().split(/\s+/).filter(Boolean);

  const displayWords = rawWords.map((w) => (style.uppercase ? w.toUpperCase() : w));
  // The active word grows (pop/bounce) and every word has an outline, so widen the
  // gap enough that neighbours never visually merge ("STOPPAYING").
  const grows = style.animation === 'pop' || style.animation === 'bounce';
  const widestWord = Math.max(0, ...displayWords.map((w) => ctx.measureText(w).width));
  const strokeAllowance = fontSizePx * ((style.strokeWidthPct ?? 0) / 100) * 0.11;
  const spaceWidth =
    ctx.measureText(' ').width + strokeAllowance + (grows ? widestWord * 0.05 : 0);

  // Wrap words into lines within maxLineWidth
  const lines: WrappedLine[] = [];
  let currentLine: WrappedLine = { words: [], totalWidth: 0 };

  displayWords.forEach((wordText, idx) => {
    const measured = ctx.measureText(wordText).width;
    const addition = currentLine.words.length > 0 ? spaceWidth + measured : measured;

    if (
      currentLine.words.length > 0 &&
      (currentLine.totalWidth + addition > maxLineWidth ||
        currentLine.words.length >= Math.max(1, style.maxWordsPerLine))
    ) {
      lines.push(currentLine);
      currentLine = {
        words: [{ text: wordText, wordIndex: idx, width: measured }],
        totalWidth: measured,
      };
    } else {
      currentLine.words.push({ text: wordText, wordIndex: idx, width: measured });
      currentLine.totalWidth += addition;
    }
  });

  if (currentLine.words.length > 0) {
    lines.push(currentLine);
  }

  // Compute word onset progress (0 -> 1 over 140ms) for silky spring animation
  const activeWordMeta =
    activeWordIndex >= 0 ? segment.words[activeWordIndex] : undefined;
  const wordElapsed = activeWordMeta
    ? Math.max(0, currentTime - activeWordMeta.start)
    : 0.14;
  const onsetProgress = Math.min(1, wordElapsed / 0.14);

  const posXPct = Number.isFinite(style.positionXPct) ? style.positionXPct : 50;
  const posYPct = Number.isFinite(style.positionYPct) ? style.positionYPct : 70;
  const anchorX = (width * posXPct) / 100;
  const centerY = (height * posYPct) / 100;

  const totalBlockHeight = lines.length * lineHeight;
  const startY = centerY - totalBlockHeight / 2 + lineHeight / 2;
  const marginX = Math.max(16, Math.round(width * 0.05));

  const bgOpacity = Math.max(0, Math.min(95, style.backgroundOpacity ?? 0)) / 100;
  const strokeRatio = ((style.strokeWidthPct ?? 0) / 100) * 0.22;
  const shadowStrength = Math.max(0, Math.min(100, style.shadowIntensity ?? 0)) / 100;

  // Optional Submagic-style contextual Auto-Emoji floating above the caption block
  if (style.autoEmoji) {
    const emoji = pickEmojiForCaption(segment.text);
    if (emoji) {
      const segElapsed = Math.max(0, currentTime - segment.start);
      const emojiPop = easeOutBack(Math.min(1, segElapsed / 0.18));
      const emojiSize = Math.max(24, Math.round(fontSizePx * 1.12 * (0.85 + 0.15 * emojiPop)));
      const emojiY = Math.max(emojiSize, startY - fontSizePx * 1.15);
      ctx.save();
      ctx.font = `${emojiSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      ctx.shadowBlur = 12;
      ctx.fillText(emoji, anchorX, emojiY);
      ctx.restore();
    }
  }

  lines.forEach((line, lineIdx) => {
    const y = startY + lineIdx * lineHeight;
    const idealLeft = anchorX - line.totalWidth / 2;
    let cursorX = Math.max(
      marginX,
      Math.min(width - marginX - line.totalWidth, idealLeft),
    );

    // Optional translucent / frosted-glass line card
    if (bgOpacity > 0.01) {
      const padX = Math.round(fontSizePx * 0.44);
      const padY = Math.round(fontSizePx * 0.22);
      const boxX = cursorX - padX;
      const boxY = y - fontSizePx / 2 - padY;
      const boxW = line.totalWidth + padX * 2;
      const boxH = fontSizePx + padY * 2;
      const radius = Math.round(fontSizePx * 0.28);

      ctx.save();
      ctx.fillStyle = `rgba(9, 12, 22, ${bgOpacity.toFixed(2)})`;
      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, radius);
      ctx.fill();

      if (preset.glassBorderColor) {
        ctx.strokeStyle = preset.glassBorderColor;
        ctx.lineWidth = Math.max(1.5, Math.round(fontSizePx * 0.04));
        ctx.stroke();
      }
      ctx.restore();
    }

    line.words.forEach((wordObj, wIdx) => {
      const isActive = wordObj.wordIndex === activeWordIndex;
      const isUpcoming =
        activeWordIndex >= 0 && wordObj.wordIndex > activeWordIndex;

      // Per-word animation transforms (deterministic for frame-perfect MP4 export)
      let scale = 1;
      let yOffset = 0;
      let wordAlpha = 1;

      if (style.animation === 'reveal' && isUpcoming) {
        wordAlpha = 0.36;
      }

      if (isActive) {
        if (style.animation === 'pop') {
          scale = 1 + 0.1 * easeOutBack(onsetProgress);
        } else if (style.animation === 'bounce') {
          const bounceCurve = Math.sin(Math.min(1, onsetProgress) * Math.PI);
          scale = 1 + 0.11 * easeOutBack(onsetProgress);
          yOffset = -Math.round(fontSizePx * 0.14 * bounceCurve);
        } else if (style.animation === 'glow') {
          scale = 1 + 0.06 * Math.min(1, onsetProgress);
        } else if (style.animation === 'reveal') {
          scale = 1 + 0.05 * Math.min(1, onsetProgress);
        }
      }

      // Optional per-word karaoke pill background
      if (isActive && preset.activeWordPillBg) {
        const pillPadX = Math.round(fontSizePx * 0.26);
        const pillPadY = Math.round(fontSizePx * 0.16);
        ctx.save();
        if (shadowStrength > 0.1) {
          ctx.shadowColor = style.highlightColor || preset.activeWordPillBg;
          ctx.shadowBlur = Math.round(14 * shadowStrength);
        }
        ctx.fillStyle = style.highlightColor || preset.activeWordPillBg;
        drawRoundedRect(
          ctx,
          cursorX - pillPadX,
          y + yOffset - fontSizePx / 2 - pillPadY,
          wordObj.width + pillPadX * 2,
          fontSizePx + pillPadY * 2,
          Math.round(fontSizePx * 0.26),
        );
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      if (typeof ctx.globalAlpha === 'number') {
        ctx.globalAlpha = wordAlpha;
      }

      const wordCenterX = cursorX + wordObj.width / 2;
      const wordCenterY = y + yOffset;
      const tiltDeg = isActive ? (preset.activeWordTiltDeg ?? 0) : 0;

      const wordFontPx = Math.round(fontSizePx * scale);
      ctx.font = `${fontStylePrefix}${preset.fontWeight} ${wordFontPx}px ${fontFamily}`;

      let drawX = cursorX - (wordObj.width * (scale - 1)) / 2;
      let drawY = wordCenterY;

      if (tiltDeg !== 0 && typeof ctx.translate === 'function' && typeof ctx.rotate === 'function') {
        ctx.translate(wordCenterX, wordCenterY);
        ctx.rotate((tiltDeg * Math.PI) / 180);
        drawX = -(wordObj.width * scale) / 2;
        drawY = 0;
      }

      // 1. Hard 3D impact drop shadow (Beast Slam)
      if (preset.hardShadowOffsetRatio && shadowStrength > 0.05) {
        const offsetPx = Math.max(
          3,
          Math.round(wordFontPx * preset.hardShadowOffsetRatio * shadowStrength),
        );
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.fillText(wordObj.text, drawX + offsetPx, drawY + offsetPx);
        ctx.restore();
      }

      // 2. Soft drop shadow or neon bloom
      if (shadowStrength > 0.01) {
        const useGlow =
          preset.neonBloom || (isActive && style.animation === 'glow');
        ctx.shadowColor = useGlow
          ? isActive
            ? style.highlightColor
            : style.primaryColor
          : 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = Math.round(
          (useGlow ? 24 : 14) * shadowStrength,
        );
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = useGlow
          ? 0
          : Math.max(2, Math.round(wordFontPx * 0.06 * shadowStrength));
      }

      // 3. Double outer sticker cutout stroke (Comic Sticker)
      if (preset.doubleStrokeOuterColor && strokeRatio > 0) {
        ctx.save();
        ctx.strokeStyle = preset.doubleStrokeOuterColor;
        ctx.lineWidth = Math.max(4, Math.round(wordFontPx * strokeRatio * 1.9));
        ctx.strokeText(wordObj.text, drawX, drawY);
        ctx.restore();
      }

      // 4. Primary outline stroke
      if (strokeRatio > 0.005) {
        ctx.strokeStyle = style.strokeColor || preset.strokeColor;
        ctx.lineWidth = Math.max(2, Math.round(wordFontPx * strokeRatio));
        ctx.strokeText(wordObj.text, drawX, drawY);
      }

      // 5. Fill color or live linear gradient fill (Sunset Gradient)
      if (
        isActive &&
        preset.activeGradientColors &&
        typeof ctx.createLinearGradient === 'function'
      ) {
        const grad = ctx.createLinearGradient(
          drawX,
          drawY - wordFontPx / 2,
          drawX + wordObj.width * scale,
          drawY + wordFontPx / 2,
        );
        grad.addColorStop(0, preset.activeGradientColors[0]);
        grad.addColorStop(0.5, preset.activeGradientColors[1]);
        grad.addColorStop(1, preset.activeGradientColors[2]);
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = isActive
          ? preset.activeWordPillBg
            ? (preset.activeWordTextColor ?? '#FFFFFF')
            : style.highlightColor
          : style.primaryColor;
      }

      ctx.fillText(wordObj.text, drawX, drawY);
      ctx.restore();

      cursorX += wordObj.width + (wIdx < line.words.length - 1 ? spaceWidth : 0);
    });
  });

  ctx.restore();
}

/**
 * Draws preview-only alignment crosshair guides while dragging captions on canvas.
 * Never invoked during MP4 export.
 */
export function renderPositionDragGuides(
  ctx: Canvas2DContextLike,
  width: number,
  height: number,
  posXPct: number,
  posYPct: number,
  snappedX: boolean,
  snappedY: boolean,
): void {
  if (typeof ctx.moveTo !== 'function' || typeof ctx.lineTo !== 'function') return;
  const x = (width * posXPct) / 100;
  const y = (height * posYPct) / 100;

  ctx.save();
  ctx.lineWidth = Math.max(1.5, Math.round(width * 0.003));

  // Vertical center guide
  ctx.setLineDash(snappedX ? [] : [6, 5]);
  ctx.strokeStyle = snappedX
    ? 'rgba(34, 211, 238, 0.92)'
    : 'rgba(148, 163, 184, 0.45)';
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, height);
  ctx.stroke();

  // Horizontal position guide
  ctx.setLineDash(snappedY ? [] : [6, 5]);
  ctx.strokeStyle = snappedY
    ? 'rgba(16, 185, 129, 0.92)'
    : 'rgba(148, 163, 184, 0.45)';
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(width, y);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws preview-only TikTok / Reels / Shorts Safe-Zone overlays onto a Canvas.
 * Never invoked during MP4 export.
 */
export function renderSafeZoneOverlay(
  ctx: Canvas2DContextLike,
  width: number,
  height: number,
  platform: SafeZonePlatform,
  showBandLabel = true,
): void {
  const zones = computeSafeZoneRects(width, height, platform);
  if (!zones) return;

  ctx.save();

  // Blocked regions (amber tint + dashed amber border)
  ctx.fillStyle = 'rgba(245, 158, 11, 0.20)';
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
  ctx.lineWidth = Math.max(1.5, Math.round(width * 0.004));
  ctx.setLineDash([6, 4]);

  const labelFontPx = Math.max(11, Math.round(width * 0.032));
  ctx.font = `600 ${labelFontPx}px "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const rect of zones.blockedRects) {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.20)';
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);

    ctx.fillStyle = 'rgba(254, 243, 199, 0.92)';
    ctx.fillText(rect.label, rect.x + rect.width / 2, rect.y + rect.height / 2);
  }

  // Recommended safe caption band (emerald outline)
  const band = zones.recommendedBand;
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.9)';
  ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
  drawRoundedRect(ctx, band.x, band.y, band.width, band.height, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(167, 243, 208, 0.95)';
  if (showBandLabel) {
    ctx.fillText(band.label, band.x + band.width / 2, band.y + band.height / 2);
  }

  ctx.restore();
}
