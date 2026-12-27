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
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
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
    if (pending || mediaTime <= lastMediaTime || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
    pending = true;
    lastMediaTime = mediaTime;
    // Anchor the camera's monotonic media timeline to the first frame's
    // capture time when available, or to the callback clock otherwise.
    timelineOffset ??= (metadata?.captureTime ?? now) - mediaTime * 1000;
    const frameTime = timelineOffset + mediaTime * 1000;
    try {
      const bitmap = await createImageBitmap(video);
      if (stopped) bitmap.close();
      else worker.postMessage({ type: 'frame', frameTime, bitmap }, [bitmap]);
    } catch (error) {
      stop();
      onError(error);
    }
  }

  try {
    video.srcObject = stream;
    await video.play();
    worker = new Worker(new URL('./detector-worker.js', import.meta.url), { type: 'module' });
    await new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => data.type === 'ready' ? resolve() : reject(new Error(data.message));
      worker.onerror = event => reject(new Error(event.message || '手部偵測初始化失敗'));
      worker.postMessage({ type: 'init' });
    });
    const fail = message => {
      stop();
      onError(new Error(message));
    };
    worker.onerror = event => fail(event.message || '手部偵測中斷');
    worker.onmessage = ({ data }) => {
      if (data.type === 'error') {
        fail(data.message);
        return;
      }
      const { bitmap, type, ...frame } = data;
      pending = false;
      if (stopped) { bitmap.close(); return; }
      try {
        const { width, height } = frame.camera;
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        context.setTransform(-1, 0, 0, 1, width, 0);
        context.drawImage(bitmap, 0, 0, width, height);
        onFrame(frame, canvas);
      } catch (error) {
        fail(error.message);
      } finally {
        bitmap.close();
      }
    };
    schedule();
    return stop;
  } catch (error) {
    stop();
    throw error;
  }
}
