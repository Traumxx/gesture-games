// Emscripten routes the normal CPU startup notice to stderr.
const reportError=console.error.bind(console)
console.error=(...args)=>args.length===1&&args[0]==='INFO: Created TensorFlow Lite XNNPACK delegate for CPU.'?console.info(...args):reportError(...args)
import { FilesetResolver, HandLandmarker } from '../assets/mediapipe/vision_bundle.mjs';
import { CONFIG } from './config.js';

let detector;
const canvas = new OffscreenCanvas(1, 1);
const context = canvas.getContext('2d');

self.onmessage = async ({ data }) => {
  const { bitmap, frameTime } = data;
  try {
    if (data.type === 'init') {
      const { idealWidth, idealHeight, idealFps, ...options } = CONFIG.camera;
      const wasm = new URL('../assets/mediapipe/wasm', import.meta.url).href;
      detector = await HandLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(wasm, true), {
        baseOptions: { modelAssetPath: new URL('../assets/hand_landmarker.task', import.meta.url).href },
        runningMode: 'VIDEO',
        ...options,
      });
      self.postMessage({ type: 'ready' });
      return;
    }
    const { width, height } = bitmap;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.setTransform(-1, 0, 0, 1, width, 0);
    context.drawImage(bitmap, 0, 0, width, height);
    const start = performance.now();
    const { landmarks } = detector.detectForVideo(canvas, frameTime);
    self.postMessage({ type: 'frame', landmarks, frameTime, camera: { width, height },
      inferenceMs: performance.now() - start, bitmap }, [bitmap]);
  } catch (error) {
    bitmap?.close();
    self.postMessage({ type: 'error', message: error.message || String(error) });
  }
};
