import ortLoaderUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import ortWasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { OCR_CLASS_COUNT, OCR_TILE_SIZE } from './makrukOcr';

const MODEL_URL = '/models/makruk-ocr-square.onnx';

type OrtModule = typeof import('onnxruntime-web/wasm');
type OrtSession = import('onnxruntime-web/wasm').InferenceSession;

let ortPromise: Promise<OrtModule> | null = null;
let sessionPromise: Promise<OrtSession> | null = null;
let preloadPromise: Promise<void> | null = null;

async function loadOrt(): Promise<OrtModule> {
  if (!ortPromise) {
    ortPromise = import('onnxruntime-web/wasm')
      .then(ort => {
        ort.env.wasm.wasmPaths = { wasm: ortWasmUrl, mjs: ortLoaderUrl };
        ort.env.wasm.numThreads = 1;
        return ort;
      })
      .catch(error => {
        ortPromise = null;
        throw error;
      });
  }
  return ortPromise;
}

async function getSession(): Promise<OrtSession> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const ort = await loadOrt();
      return ort.InferenceSession.create(MODEL_URL, { executionProviders: ['wasm'] });
    })().catch(error => {
      sessionPromise = null;
      throw error;
    });
  }
  return sessionPromise;
}

async function runTileBatch(tiles: Float32Array): Promise<number[][]> {
  const [ort, session] = await Promise.all([loadOrt(), getSession()]);
  const input = new ort.Tensor('float32', tiles, [64, 3, OCR_TILE_SIZE, OCR_TILE_SIZE]);
  const output = await session.run({ input });
  const logits = output.logits?.data;
  if (!logits || logits.length !== 64 * OCR_CLASS_COUNT) {
    throw new Error('Unexpected OCR model output');
  }
  return Array.from({ length: 64 }, (_, index) => (
    Array.from({ length: OCR_CLASS_COUNT }, (__, cls) => Number(logits[index * OCR_CLASS_COUNT + cls]))
  ));
}

/** Runs the 15-class square classifier on the [64, 3, OCR_TILE_SIZE, OCR_TILE_SIZE] tile batch and returns raw logits per square. */
export async function classifyOcrTiles(tiles: Float32Array): Promise<number[][]> {
  return runTileBatch(tiles);
}

/**
 * Downloads the ONNX model and compiles the WASM kernels ahead of the first
 * recognition so that pressing Recognize only has to run inference.
 */
export function preloadOcrModel(): Promise<void> {
  if (!preloadPromise) {
    preloadPromise = (async () => {
      const [ort] = await Promise.all([loadOrt(), getSession()]);
      const warmup = new ort.Tensor(
        'float32',
        new Float32Array(64 * 3 * OCR_TILE_SIZE * OCR_TILE_SIZE),
        [64, 3, OCR_TILE_SIZE, OCR_TILE_SIZE],
      );
      await (await getSession()).run({ input: warmup });
    })().catch(error => {
      preloadPromise = null;
      throw error;
    });
  }
  return preloadPromise;
}
