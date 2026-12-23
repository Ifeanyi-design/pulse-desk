/**
 * Concatenates multiple Float32Array PCM chunks with a short natural silence gap
 * between sentences for crisp, human-paced narration.
 */
export function concatPcmChunks(
  chunks: Float32Array[],
  sampleRate: number,
  pauseSeconds = 0.16,
): Float32Array {
  if (chunks.length === 0) return new Float32Array(0);
  const gapSamples = Math.max(0, Math.round(sampleRate * pauseSeconds));
  const totalSamples =
    chunks.reduce((acc, c) => acc + c.length, 0) +
    gapSamples * Math.max(0, chunks.length - 1);

  const merged = new Float32Array(totalSamples);
  let offset = 0;
  for (let i = 0; i < chunks.length; i += 1) {
    const chunk = chunks[i];
    if (!chunk) continue;
    merged.set(chunk, offset);
    offset += chunk.length;
    if (i < chunks.length - 1) {
      offset += gapSamples;
    }
  }
  return merged;
}

/**
 * Pure deterministic 16-bit mono PCM WAV encoder (zero external dependencies).
 */
export function encodeMonoPcmToWav(
  samples: Float32Array,
  sampleRate: number,
): ArrayBuffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const bytesPerSample = bitsPerSample / 8;
  const dataByteLength = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeStr = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return buffer;
}
