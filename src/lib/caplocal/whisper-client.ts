import type { CaptionSegment, TranscriptionProgress } from '@/types/captions';
import { extractMono16kAudio } from "@/lib/caplocal/audio-extract";
import type {
  WhisperModelChoice,
  WhisperWorkerMessage,
  WhisperWorkerRequest,
} from '@/workers/whisper.worker';

export interface TranscribeController {
  promise: Promise<{ segments: CaptionSegment[]; backend: 'webgpu' | 'wasm' }>;
  cancel: () => void;
}

/**
 * Starts a fully browser-local transcription job:
 * 1) Extracts 16kHz mono PCM audio from the local video File.
 * 2) Runs Whisper inside a dedicated Web Worker (transferring the AudioBuffer zero-copy).
 * 3) Exposes `cancel()` to immediately terminate the worker on user cancel.
 */
export function startLocalTranscription(params: {
  file: File;
  durationSeconds: number;
  model: WhisperModelChoice;
  maxWordsPerLine: number;
  lowMemoryMode?: boolean;
  onProgress: (progress: TranscriptionProgress) => void;
}): TranscribeController {
  let worker: Worker | null = null;
  let cancelled = false;
  let rejectFn: ((reason?: unknown) => void) | null = null;

  const cancel = () => {
    cancelled = true;
    if (worker) {
      worker.terminate();
      worker = null;
    }
    if (rejectFn) {
      rejectFn(new DOMException('Transcription cancelled by user.', 'AbortError'));
      rejectFn = null;
    }
  };

  const promise = new Promise<{
    segments: CaptionSegment[];
    backend: 'webgpu' | 'wasm';
  }>((resolve, reject) => {
    rejectFn = reject;

    (async () => {
      try {
        params.onProgress({
          stage: 'extracting-audio',
          percent: 25,
          detail: 'Reading audio track locally on your device...',
        });

        const audioPcm = await extractMono16kAudio(params.file);
        if (cancelled) return;

        params.onProgress({
          stage: 'loading-model',
          percent: 5,
          detail: params.lowMemoryMode
            ? 'Preparing Phone-Safe speech model...'
            : 'Preparing browser speech model...',
        });

        worker = new Worker(
          new URL('../workers/whisper.worker.ts', import.meta.url),
          { type: 'module' },
        );

        worker.onmessage = (event: MessageEvent<WhisperWorkerMessage>) => {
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
              detail: 'Captions ready.',
              backend: msg.backend,
            });
            worker?.terminate();
            worker = null;
            rejectFn = null;
            resolve({ segments: msg.segments, backend: msg.backend });
          } else if (msg.type === 'error') {
            worker?.terminate();
            worker = null;
            rejectFn = null;
            reject(new Error(msg.message));
          }
        };

        worker.onerror = (event) => {
          worker?.terminate();
          worker = null;
          rejectFn = null;
          reject(
            new Error(
              event.message ||
                'Speech worker crashed. Close other tabs and retry with Tiny mode.',
            ),
          );
        };

        const request: WhisperWorkerRequest = {
          type: 'transcribe',
          audio: audioPcm,
          durationSeconds: params.durationSeconds,
          model: params.model,
          maxWordsPerLine: params.maxWordsPerLine,
          lowMemoryMode: params.lowMemoryMode,
        };

        // Zero-copy transfer of the PCM ArrayBuffer to the Web Worker
        worker.postMessage(request, [audioPcm.buffer]);
      } catch (err) {
        if (!cancelled) {
          rejectFn = null;
          reject(err);
        }
      }
    })();
  });

  return { promise, cancel };
}
