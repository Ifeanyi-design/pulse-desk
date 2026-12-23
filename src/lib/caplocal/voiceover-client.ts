import type { KokoroVoiceId } from "@/lib/caplocal/voiceover-voices";
import type {
  VoiceoverWorkerMessage,
  VoiceoverWorkerRequest,
} from '@/workers/voiceover.worker';

export interface VoiceoverProgress {
  stage: 'idle' | 'loading-model' | 'generating' | 'done' | 'error';
  percent: number;
  detail: string;
  backend?: 'webgpu' | 'wasm';
}

export interface VoiceoverResult {
  wavBlob: Blob;
  durationSeconds: number;
  sampleRate: number;
  backend: 'webgpu' | 'wasm';
}

export interface VoiceoverController {
  promise: Promise<VoiceoverResult>;
  cancel: () => void;
}

/**
 * Keeps a single reusable Kokoro worker alive across generations in the same session
 * so the cached model stays warm in RAM, while still supporting instant termination on cancel.
 */
let sharedWorker: Worker | null = null;

export function startLocalVoiceover(params: {
  text: string;
  voice: KokoroVoiceId;
  speed: number;
  lowMemoryMode?: boolean;
  onProgress: (progress: VoiceoverProgress) => void;
}): VoiceoverController {
  let cancelled = false;
  let rejectFn: ((reason?: unknown) => void) | null = null;

  const cancel = () => {
    cancelled = true;
    if (sharedWorker) {
      sharedWorker.terminate();
      sharedWorker = null;
    }
    if (rejectFn) {
      rejectFn(new DOMException('Voiceover generation cancelled.', 'AbortError'));
      rejectFn = null;
    }
  };

  const promise = new Promise<VoiceoverResult>((resolve, reject) => {
    rejectFn = reject;

    try {
      params.onProgress({
        stage: 'loading-model',
        percent: 4,
        detail: params.lowMemoryMode
          ? 'Preparing Phone-Safe Kokoro AI voice engine...'
          : 'Preparing Kokoro-82M AI voice engine...',
      });

      if (!sharedWorker) {
        sharedWorker = new Worker(
          new URL('../workers/voiceover.worker.ts', import.meta.url),
          { type: 'module' },
        );
      }

      const activeWorker = sharedWorker;

      activeWorker.onmessage = (event: MessageEvent<VoiceoverWorkerMessage>) => {
        if (cancelled) return;
        const msg = event.data;
        if (msg.type === 'progress') {
          params.onProgress({
            stage: msg.stage,
            percent: msg.percent,
            detail: msg.detail,
            backend: msg.backend,
          });
        } else if (msg.type === 'complete') {
          params.onProgress({
            stage: 'done',
            percent: 100,
            detail: 'Voiceover ready.',
            backend: msg.backend,
          });
          rejectFn = null;
          resolve({
            wavBlob: new Blob([msg.wavBuffer], { type: 'audio/wav' }),
            durationSeconds: msg.durationSeconds,
            sampleRate: msg.sampleRate,
            backend: msg.backend,
          });
        } else if (msg.type === 'error') {
          rejectFn = null;
          reject(new Error(msg.message));
        }
      };

      activeWorker.onerror = (event) => {
        sharedWorker?.terminate();
        sharedWorker = null;
        if (!cancelled) {
          rejectFn = null;
          reject(
            new Error(
              event.message ||
                'Voiceover worker stopped unexpectedly. Close extra tabs and try a shorter script.',
            ),
          );
        }
      };

      const request: VoiceoverWorkerRequest = {
        type: 'synthesize',
        text: params.text,
        voice: params.voice,
        speed: params.speed,
        lowMemoryMode: params.lowMemoryMode,
      };
      activeWorker.postMessage(request);
    } catch (err) {
      rejectFn = null;
      reject(err);
    }
  });

  return { promise, cancel };
}
