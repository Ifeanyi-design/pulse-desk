const WHISPER_SAMPLE_RATE = 16_000;

/**
 * Pure helper: averages multi-channel PCM buffers into a single mono Float32Array.
 */
export function downmixToMono(channels: Float32Array[]): Float32Array {
  if (channels.length === 0) return new Float32Array(0);
  const first = channels[0];
  if (!first) return new Float32Array(0);
  if (channels.length === 1) return first;

  const length = first.length;
  const mono = new Float32Array(length);
  const count = channels.length;

  for (let i = 0; i < length; i += 1) {
    let sum = 0;
    for (let c = 0; c < count; c += 1) {
      sum += channels[c]?.[i] ?? 0;
    }
    mono[i] = sum / count;
  }

  return mono;
}

/**
 * Fallback demuxer using Mediabunny when a browser's native AudioContext.decodeAudioData
 * cannot directly parse containers such as .MKV or certain .MOV files.
 */
async function demuxAudioToWavBuffer(file: File): Promise<ArrayBuffer> {
  const {
    ALL_FORMATS,
    BlobSource,
    BufferTarget,
    Conversion,
    Input,
    Output,
    WavOutputFormat,
  } = await import('mediabunny');

  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });

  const target = new BufferTarget();
  const output = new Output({
    format: new WavOutputFormat(),
    target,
  });

  try {
    const conversion = await Conversion.init({
      input,
      output,
      tracks: 'primary',
      showWarnings: false,
      video: { discard: true },
      audio: {
        numberOfChannels: 1,
        sampleRate: WHISPER_SAMPLE_RATE,
      },
    });

    if (!conversion.isValid) {
      throw new Error('UNSUPPORTED_AUDIO_CONTAINER');
    }

    await conversion.execute();
    if (!target.buffer) {
      throw new Error('EMPTY_WAV_BUFFER');
    }
    return target.buffer;
  } finally {
    input.dispose();
  }
}

/**
 * Extracts 16kHz mono PCM audio from a local video/audio File entirely in the browser.
 * Supports MP4, MOV, WebM, MKV, and M4V with automatic Mediabunny demux fallback.
 * Never transmits bytes over the network.
 */
export async function extractMono16kAudio(file: File): Promise<Float32Array> {
  if (typeof window === 'undefined' || typeof AudioContext === 'undefined') {
    throw new Error('Web Audio API is not available in this browser.');
  }

  const audioCtx = new AudioContext();

  try {
    let decoded: AudioBuffer;
    try {
      const arrayBuffer = await file.arrayBuffer();
      decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    } catch {
      // Fallback for .MKV or non-standard containers via Mediabunny local demuxing
      try {
        const wavBuffer = await demuxAudioToWavBuffer(file);
        decoded = await audioCtx.decodeAudioData(wavBuffer.slice(0));
      } catch {
        throw new Error(
          'Could not read an audio track from this file. Make sure the clip has sound and uses a browser-supported codec (AAC, Opus, MP3, or PCM inside MP4, MOV, WebM, or MKV).',
        );
      }
    }

    if (decoded.duration <= 0 || decoded.length === 0) {
      throw new Error('This video appears to have an empty audio track.');
    }

    const targetLength = Math.max(
      1,
      Math.ceil(decoded.duration * WHISPER_SAMPLE_RATE),
    );
    const offlineCtx = new OfflineAudioContext(
      1,
      targetLength,
      WHISPER_SAMPLE_RATE,
    );
    const source = offlineCtx.createBufferSource();
    source.buffer = decoded;
    source.connect(offlineCtx.destination);
    source.start(0);

    const rendered = await offlineCtx.startRendering();
    const channels: Float32Array[] = [];
    for (let c = 0; c < rendered.numberOfChannels; c += 1) {
      channels.push(rendered.getChannelData(c));
    }

    return downmixToMono(channels);
  } finally {
    await audioCtx.close().catch(() => undefined);
  }
}
