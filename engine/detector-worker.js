// Emscripten routes the normal CPU startup notice to stderr.
const reportError=console.error.bind(console)
console.error=(...args)=>args.length===1&&args[0]==='INFO: Created TensorFlow Lite XNNPACK delegate for CPU.'?console.info(...args):reportError(...args)
import { FilesetResolver, HandLandmarker } from '../assets/mediapipe/vision_bundle.mjs';
import { CONFIG } from './config.js';

let detector, delegate, canvas, gl;

self.onmessage = async ({ data }) => {
  const { bitmap, frameTime, camera } = data;
  try {
    if (data.type === 'init') {
      const { idealWidth, idealHeight, idealFps, ...options } = CONFIG.camera;
      delegate = data.delegate;
      if (delegate === 'GPU') {
        canvas = new OffscreenCanvas(1, 1);
        gl = canvas.getContext('webgl2');
        if (!gl) throw new Error('No worker WebGL2');
      }
      const wasm = new URL('../assets/mediapipe/wasm', import.meta.url).href;
      detector = await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(wasm, true), {
        ...(canvas ? { canvas } : {}),
        baseOptions: { delegate, modelAssetPath: new URL('../assets/hand_landmarker.task', import.meta.url).href },
        runningMode: 'VIDEO',
        ...options,
      });
      self.postMessage({ type: 'ready' });
      return;
    }
    const { width, height } = bitmap;
    const start = performance.now();
    const { landmarks } = detector.detectForVideo(bitmap, frameTime);
    const inferenceMs = performance.now() - start;
    if (gl?.isContextLost()) throw new Error('GPU context lost');
    for (const points of landmarks) for (const point of points) point.x = 1 - point.x;
    self.postMessage({ type: 'frame', landmarks, frameTime, camera, delegate, inferenceMs,
      detection: { width, height } });
  } catch (error) {
    self.postMessage({ type: 'error', message: error.message || String(error) });
  } finally {
    bitmap?.close();
  }
};
