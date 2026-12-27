import { CONFIG } from './config.js';

export const TIP_INDICES = [4, 8, 12, 16, 20];

export function dist(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + ((a.z ?? 0) - (b.z ?? 0)) ** 2);
}

export function distance2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function palm(landmarks) {
  return dist(landmarks[0], landmarks[9]) || CONFIG.geometry.epsilon;
}

export function flatDist(landmarks, a, b) {
  const palmLength = distance2D(landmarks[0], landmarks[9]) || CONFIG.geometry.epsilon;
  return distance2D(landmarks[a], landmarks[b]) / palmLength;
}

export function thumbRatio(landmarks) {
  return dist(landmarks[4], landmarks[17]) /
    (dist(landmarks[2], landmarks[17]) || CONFIG.geometry.epsilon);
}

export function fingersUp(landmarks) {
  const wrist = landmarks[0];
  const thumb = dist(landmarks[4], landmarks[17]) >
    dist(landmarks[2], landmarks[17]) * CONFIG.geometry.thumbOpenRatio;
  return [thumb, ...TIP_INDICES.slice(1).map(tip =>
    dist(landmarks[tip], wrist) > dist(landmarks[tip - 2], wrist))];
}

export function fingerOut(landmarks, tip) {
  return dist(landmarks[tip], landmarks[0]) >
    dist(landmarks[tip - 3], landmarks[0]) * CONFIG.geometry.fingerOutRatio;
}
