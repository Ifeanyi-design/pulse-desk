/**
 * Memory-safe, looping background video frame streamer built on Mediabunny VideoSampleSink.
 * Decodes frames in monotonic passes and closes each GPU VideoSample immediately after drawing
 * so long stories (up to 60s+) never exhaust phone browser memory.
 */

export interface LoopingBackgroundReader {
  width: number;
  height: number;
  durationSeconds: number;
  /**
   * Draws the background video frame for `storyTimeSec` (wrapping via modulo if story > clip)
   * onto `targetCtx`, covering `dstW x dstH` with a gentle readability scrim.
   */
  drawFrameAt: (
    targetCtx: CanvasRenderingContext2D,
    storyTimeSec: number,
    dstW: number,
    dstH: number,
  ) => Promise<void>;
  dispose: () => void;
}

/**
 * Opens an uploaded MP4/MOV/WebM/MKV file as a sequential looping background frame reader.
 * Uses `VideoSampleSink.samplesAtTimestamps` in monotonic loop passes (one pass per video loop)
 * so every packet is decoded sequentially without random re-seeking or leaking VideoFrames.
 */
export async function createLoopingBackgroundReader(params: {
  file: File;
  totalFrames: number;
  fps: number;
}): Promise<LoopingBackgroundReader> {
  const { ALL_FORMATS, BlobSource, Input, VideoSampleSink } = await import(
    'mediabunny'
  );

  const input = new Input({
    source: new BlobSource(params.file),
    formats: ALL_FORMATS,
  });

  const videoTrack = await input.getPrimaryVideoTrack();
  if (!videoTrack) {
    input.dispose();
    throw new Error('Uploaded background file has no playable video track.');
  }

  const rawDuration = await videoTrack.computeDuration().catch(() => 0);
  const durationSeconds =
    Number.isFinite(rawDuration) && rawDuration > 0.25 ? rawDuration : 10;
  const width = Math.max(2, videoTrack.displayWidth || 720);
  const height = Math.max(2, videoTrack.displayHeight || 1280);

  const sink = new VideoSampleSink(videoTrack);

  // Scratch canvas holds the most recent decoded frame so if a trailing timestamp returns null
  // (e.g. near the very end of a loop), we cleanly reuse the last valid frame with zero flicker.
  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = Math.min(1080, width);
  frameCanvas.height = Math.min(1920, height);
  const frameCtx = frameCanvas.getContext('2d', { alpha: false });

  // Pre-group story frame timestamps into monotonic loop passes
  const passes: number[][] = [];
  let currentPass: number[] = [];
  let prevMapped = -1;
  const safeLoopSpan = Math.max(0.2, durationSeconds - 0.04);

  for (let i = 0; i < params.totalFrames; i += 1) {
    const t = i / params.fps;
    const mapped = t % safeLoopSpan;
    if (mapped < prevMapped && currentPass.length > 0) {
      passes.push(currentPass);
      currentPass = [];
    }
    currentPass.push(mapped);
    prevMapped = mapped;
  }
  if (currentPass.length > 0) {
    passes.push(currentPass);
  }

  let passIndex = 0;
  let activeIterator: AsyncGenerator<
    Awaited<ReturnType<typeof sink.getSample>>,
    void,
    unknown
  > | null = null;
  let hasDrawnAnyFrame = false;

  const nextSample = async () => {
    while (passIndex < passes.length) {
      if (!activeIterator) {
        const timestamps = passes[passIndex];
        if (!timestamps || timestamps.length === 0) {
          passIndex += 1;
          continue;
        }
        activeIterator = sink.samplesAtTimestamps(timestamps);
      }

      const step = await activeIterator.next();
      if (!step.done) {
        return step.value;
      }

      activeIterator = null;
      passIndex += 1;
    }
    return null;
  };

  const drawFrameAt = async (
    targetCtx: CanvasRenderingContext2D,
    _storyTimeSec: number,
    dstW: number,
    dstH: number,
  ) => {
    const sample = await nextSample();
    if (sample && frameCtx) {
      try {
        sample.draw(frameCtx, 0, 0, frameCanvas.width, frameCanvas.height);
        hasDrawnAnyFrame = true;
      } finally {
        // Critical for phone RAM: release underlying GPU/WebCodecs VideoFrame immediately
        sample.close();
      }
    }

    if (hasDrawnAnyFrame) {
      const scale = Math.max(
        dstW / frameCanvas.width,
        dstH / frameCanvas.height,
      );
      const drawW = frameCanvas.width * scale;
      const drawH = frameCanvas.height * scale;
      const dx = (dstW - drawW) / 2;
      const dy = (dstH - drawH) / 2;
      targetCtx.drawImage(frameCanvas, dx, dy, drawW, drawH);

      const scrim = targetCtx.createLinearGradient(0, 0, 0, dstH);
      scrim.addColorStop(0, 'rgba(6, 9, 18, 0.32)');
      scrim.addColorStop(0.5, 'rgba(6, 9, 18, 0.24)');
      scrim.addColorStop(1, 'rgba(6, 9, 18, 0.45)');
      targetCtx.fillStyle = scrim;
      targetCtx.fillRect(0, 0, dstW, dstH);
    }
  };

  const dispose = () => {
    if (activeIterator) {
      void activeIterator.return?.();
      activeIterator = null;
    }
    input.dispose();
  };

  return {
    width,
    height,
    durationSeconds,
    drawFrameAt,
    dispose,
  };
}
