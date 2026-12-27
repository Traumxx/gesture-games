import { HandLandmarker } from '../assets/mediapipe/vision_bundle.mjs';
import { CONFIG } from './config.js';

export const CONNECTIONS = HandLandmarker.HAND_CONNECTIONS;

export async function startCamera(video, onFrame, onError) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('請用 localhost 或 HTTPS 開啟除錯頁並允許鏡頭。');
  }
  const { idealWidth, idealHeight, idealFps } = CONFIG.camera;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: { ideal: 'user' },
      width: { ideal: idealWidth }, height: { ideal: idealHeight }, frameRate: { ideal: idealFps },
    },
  });
  let switching = false;
  const usingVideoCallback = typeof video.requestVideoFrameCallback === 'function';
  let worker;
  let pending = false;
  let requestId;
  let stopped = false;
  let lastMediaTime = -1;
  let timelineOffset = null;

  function stop() {
    if (stopped) return;
    stopped = true;
    if (requestId !== undefined) {
      if (usingVideoCallback) video.cancelVideoFrameCallback(requestId);
      else cancelAnimationFrame(requestId);
    }
    stream.getTracks().forEach(track => track.stop());
    video.srcObject = null;
    worker?.terminate();
  }

  function schedule() {
    if (stopped) return;
    requestId = usingVideoCallback ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(tick);
  }

  async function tick(now, metadata) {
    const mediaTime = metadata?.mediaTime ?? video.currentTime;
    schedule();
    if (switching || pending || mediaTime <= lastMediaTime || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    pending = true;
    lastMediaTime = mediaTime;
    // Anchor the camera's monotonic media timeline to the first frame's
    // capture time when available, or to the callback clock otherwise.
    timelineOffset ??= (metadata?.captureTime ?? now) - mediaTime * 1000;
    const frameTime = timelineOffset + mediaTime * 1000;
    try {
      const width = video.videoWidth, height = video.videoHeight;
      const ratio = Math.min(1, CONFIG.detectionShortSide / Math.min(width, height));
      const bitmap = await createImageBitmap(video, {
        resizeWidth: Math.round(width * ratio), resizeHeight: Math.round(height * ratio), resizeQuality: 'low'
      });
      if (stopped) bitmap.close();
      else if (switching) { bitmap.close(); pending = false; }
      else worker.postMessage({ type: 'frame', frameTime, bitmap, camera: { width, height } }, [bitmap]);
    } catch (error) {
      stop();
      onError(error);
    }
  }

  async function startWorker(delegate) {
    const current = worker = new Worker(new URL('./detector-worker.js', import.meta.url), { type: 'module' });
    let timer;
    try {
      await new Promise((resolve, reject) => {
        timer = setTimeout(() => reject(new Error('Detector timeout')), delegate === 'GPU' ? 18000 : 60000);
        current.onmessage = ({ data }) => data.type === 'ready' ? resolve() : reject(new Error(data.message));
        current.onerror = event => reject(new Error(event.message || 'Detector unavailable'));
        current.postMessage({ type: 'init', delegate });
      });
    } catch (error) {
      current.terminate();
      throw error;
    } finally {
      clearTimeout(timer);
    }
    const fail = async error => {
      if (stopped || switching || current !== worker) return;
      if (delegate === 'GPU') {
        switching = true;
        current.terminate();
        try {
          await startWorker('CPU');
          pending = false;
          switching = false;
          return;
        } catch (fallbackError) { error = fallbackError; }
      }
      stop();
      onError(error);
    };
    current.onerror = event => fail(new Error(event.message));
    current.onmessage = ({ data }) => {
      if (stopped || current !== worker) return;
      if (data.type === 'error') return fail(new Error(data.message));
      pending = false;
      onFrame(data, video);
    };
  }

  try {
    video.srcObject = stream;
    await video.play();
    try { await startWorker('GPU'); }
    catch { await startWorker('CPU'); }
    schedule();
    return stop;
  } catch (error) {
    stop();
    throw error;
  }
}
