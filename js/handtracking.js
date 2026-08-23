// handTracking.js
// Everything related to getting hand landmarks onto the screen:
// loading the MediaPipe model, opening/closing the webcam, and
// running per-frame detection safely.

import { HandLandmarker, FilesetResolver }
  from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const WASM_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";

/**
 * Quick feature check so we can fail with a clear message instead of a
 * cryptic stack trace on very old / unsupported browsers.
 */
export function checkBrowserSupport() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return { supported: false, reason: "This browser does not support camera access (getUserMedia)." };
  }
  if (typeof WebAssembly === "undefined") {
    return { supported: false, reason: "This browser does not support WebAssembly, required by MediaPipe." };
  }
  return { supported: true, reason: null };
}

/**
 * Loads the MediaPipe HandLandmarker model.
 * Throws a descriptive error on failure so callers can show it in the UI.
 */
export async function loadHandLandmarker() {
  const vision = await FilesetResolver.forVisionTasks(WASM_URL);
  const landmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: MODEL_URL,
      delegate: "GPU"
    },
    runningMode: "VIDEO",
    numHands: 2
  });
  return landmarker;
}

/**
 * Requests webcam access and attaches the stream to a <video> element.
 * Throws the original DOMException so the caller can branch on e.name
 * (e.g. "NotAllowedError", "NotFoundError").
 */
export async function startCamera(videoEl, constraints = {
  video: { width: 1280, height: 720, facingMode: "user" },
  audio: false
}) {
  const stream = await navigator.mediaDevices.getUserMedia(constraints);
  videoEl.srcObject = stream;
  await videoEl.play();
  return stream;
}

/** Stops every track on a MediaStream, releasing the camera. */
export function stopCamera(stream) {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

/**
 * Runs detection for the current video frame.
 * Returns an array of hands, each an array of 21 landmarks ({x,y,z}).
 * Returns an empty array (rather than throwing) on a transient detection
 * error, so the render loop can keep running.
 */
export function detectHands(landmarker, videoEl) {
  if (!landmarker || videoEl.readyState < 2) return [];
  try {
    const result = landmarker.detectForVideo(videoEl, performance.now());
    return result && result.landmarks ? result.landmarks : [];
  } catch (err) {
    console.error("Hand detection error:", err);
    return [];
  }
}