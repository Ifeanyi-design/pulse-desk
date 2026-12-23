import { isWebCodecsSupported } from "@/lib/caplocal/mp4-exporter";
import type { VideoToolResult } from "@/lib/caplocal/video-tools";

/**
 * Decodes the generated AI voiceover WAV and optionally blends it over the video's
 * original audio track (e.g., 0% = replace original audio, 15% = ducked background sound),
 * then muxes the mixed AAC track cleanly onto the video locally using Mediabunny.
 */
export async function mixVoiceoverIntoVideo(params: {
  videoFile: File;
  voiceoverBlob: Blob;
  /** 0 = completely replace original video audio; 0.15 = keep original softly underneath. */
  originalAudioVolume: number;
  safeMode?: boolean;
  onProgress: (percent: number) => void;
  onStatus?: (message: string) => void;
  signal?: AbortSignal;
}): Promise<VideoToolResult> {
  if (!isWebCodecsSupported()) {
    throw new Error(
      'Mixing voiceover onto MP4 requires WebCodecs support (Chrome, Edge, or modern Safari). You can still download the standalone WAV/MP3 voiceover above!',
    );
  }
  if (typeof window === 'undefined' || typeof AudioContext === 'undefined') {
    throw new Error('Web Audio API is unavailable in this browser.');
  }

  params.onProgress(5);
  params.onStatus?.('Preparing voiceover audio mix locally...');

  // 1. Decode voiceover WAV into an AudioBuffer
  const decodeCtx = new AudioContext();
  let voiceBuffer: AudioBuffer;
  let originalBuffer: AudioBuffer | null = null;

  try {
    const voiceArr = await params.voiceoverBlob.arrayBuffer();
    voiceBuffer = await decodeCtx.decodeAudioData(voiceArr.slice(0));

    if (params.originalAudioVolume > 0.01) {
      try {
        const videoArr = await params.videoFile.arrayBuffer();
        originalBuffer = await decodeCtx.decodeAudioData(videoArr.slice(0));
      } catch {
        // Video may have no audio track or non-native container — proceed cleanly with voiceover only
        originalBuffer = null;
      }
    }
  } finally {
    await decodeCtx.close().catch(() => undefined);
  }

  if (params.signal?.aborted) {
    throw new DOMException('Cancelled by user.', 'AbortError');
  }

  // 2. Render mixed 48kHz stereo AudioBuffer locally using OfflineAudioContext
  const targetSampleRate = 48_000;
  const mixDuration = Math.max(
    voiceBuffer.duration,
    originalBuffer ? originalBuffer.duration : 0,
  );
  const frameCount = Math.max(1, Math.ceil(mixDuration * targetSampleRate));
  const offline = new OfflineAudioContext(2, frameCount, targetSampleRate);

  const voiceSource = offline.createBufferSource();
  voiceSource.buffer = voiceBuffer;
  const voiceGain = offline.createGain();
  voiceGain.gain.value = 1.0;
  voiceSource.connect(voiceGain);
  voiceGain.connect(offline.destination);
  voiceSource.start(0);

  if (originalBuffer && params.originalAudioVolume > 0.01) {
    const origSource = offline.createBufferSource();
    origSource.buffer = originalBuffer;
    const origGain = offline.createGain();
    origGain.gain.value = Math.max(0, Math.min(1, params.originalAudioVolume));
    origSource.connect(origGain);
    origGain.connect(offline.destination);
    origSource.start(0);
  }

  const mixedAudio = await offline.startRendering();
  params.onProgress(22);

  // 3. Mux original video + mixed audio track into a clean H.264 MP4
  const {
    ALL_FORMATS,
    AudioBufferSource,
    BlobSource,
    BufferTarget,
    canEncodeAudio,
    Conversion,
    ConversionCanceledError,
    Input,
    Mp4OutputFormat,
    Output,
    QUALITY_HIGH,
  } = await import('mediabunny');

  // Choose the most compatible MP4 audio codec supported by this browser (AAC -> Opus -> LAME MP3)
  let selectedAudioCodec: 'aac' | 'opus' | 'mp3' = 'aac';
  const supportsAac = await canEncodeAudio('aac').catch(() => false);
  if (!supportsAac) {
    const supportsOpus = await canEncodeAudio('opus').catch(() => false);
    if (supportsOpus) {
      selectedAudioCodec = 'opus';
    } else {
      const supportsNativeMp3 = await canEncodeAudio('mp3').catch(() => false);
      if (!supportsNativeMp3) {
        const { registerMp3Encoder } = await import('@mediabunny/mp3-encoder');
        registerMp3Encoder();
      }
      selectedAudioCodec = 'mp3';
    }
  }

  const runMux = async (
    hardwareAcceleration: 'no-preference' | 'prefer-software',
  ): Promise<VideoToolResult> => {
    const input = new Input({
      source: new BlobSource(params.videoFile),
      formats: ALL_FORMATS,
    });

    const target = new BufferTarget();
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target,
    });

    const conversion = await Conversion.init({
      input,
      output,
      composable: true,
      tracks: 'primary',
      showWarnings: false,
      video: {
        codec: 'avc',
        quality: QUALITY_HIGH,
        hardwareAcceleration,
      },
      audio: { discard: true },
    });

    if (!conversion.isValid) {
      input.dispose();
      throw new Error(
        'Could not combine voiceover with this video codec in your browser. Download the MP3/WAV voiceover above or try Safe Mode.',
      );
    }

    const audioSource = new AudioBufferSource({
      codec: selectedAudioCodec,
      bitrate: 192_000,
    });
    output.addAudioTrack(audioSource);

    const onAbort = () => {
      void conversion.cancel();
      void output.cancel();
    };
    params.signal?.addEventListener('abort', onAbort, { once: true });

    conversion.onProgress = (ratio) => {
      params.onProgress(Math.min(98, Math.max(24, Math.round(24 + ratio * 74))));
    };

    try {
      await output.start();
      await Promise.all([
        conversion.execute(),
        (async () => {
          await audioSource.add(mixedAudio);
          audioSource.close();
        })(),
      ]);
      await output.finalize();
    } catch (err) {
      if (err instanceof ConversionCanceledError || params.signal?.aborted) {
        throw new DOMException('Export cancelled by user.', 'AbortError');
      }
      throw err;
    } finally {
      params.signal?.removeEventListener('abort', onAbort);
      input.dispose();
    }

    if (!target.buffer) {
      throw new Error('Voiceover video export produced no output bytes.');
    }

    params.onProgress(100);
    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    const base = params.videoFile.name.replace(/\.[^.]+$/, '') || 'video';
    return {
      blob,
      filename: `${base}-voiceover.mp4`,
      sizeBytes: blob.size,
      usedSafeMode: hardwareAcceleration === 'prefer-software',
    };
  };

  if (params.safeMode) {
    params.onStatus?.('Adding voiceover to MP4 in Safe Mode...');
    return runMux('prefer-software');
  }

  params.onStatus?.('Adding voiceover to MP4 locally...');
  try {
    return await runMux('no-preference');
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    params.onStatus?.('Switching automatically to Safe Mode for MP4 voiceover mix...');
    return runMux('prefer-software');
  }
}
