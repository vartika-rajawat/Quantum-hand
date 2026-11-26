// main.js
// Entry point: wires DOM elements to the hand-tracking and effects
// modules, owns the render loop, and handles the activate/cleanup flow.

import { checkBrowserSupport, loadHandLandmarker, startCamera, stopCamera, detectHands }
  from "./handtracking.js";
import { mirrorPoint, drawHandSkeleton, drawJoints, drawFingertipGlow,
  drawGlitchDots, drawPinchArc, drawInterHandRibbons, fadeCanvas }
  from "./effects.js";

const cam       = document.getElementById("cam");
const fx        = document.getElementById("fx");
const btn       = document.getElementById("activateBtn");
const startEl   = document.getElementById("start");
const statusEl  = document.getElementById("status");
const ctx       = fx.getContext("2d");

let landmarker   = null;
let cameraStream = null;
let loopRunning  = false;
let modelReady   = false;

function resizeCanvas() {
  fx.width  = window.innerWidth;
  fx.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

function setStatus(msg) {
  statusEl.textContent = msg;
}

// --- Model loading -----------------------------------------------------

async function initModel() {
  const support = checkBrowserSupport();
  if (!support.supported) {
    setStatus("unsupported browser: " + support.reason);
    btn.disabled = true;
    return;
  }

  try {
    setStatus("loading mediapipe…");
    landmarker = await loadHandLandmarker();
    modelReady = true;
    setStatus("ready — click to activate");
  } catch (err) {
    console.error("Model load failed:", err);
    setStatus("failed to load hand-tracking model. Try reloading the page.");
    btn.disabled = true;
  }
}

// --- Camera activation ---------------------------------------------------

async function handleActivate() {
  if (!modelReady) return;

  btn.disabled = true;
  setStatus("requesting camera…");

  try {
    cameraStream = await startCamera(cam);
    startEl.style.display = "none";
    startLoop();
  } catch (err) {
    btn.disabled = false;
    setStatus(cameraErrorMessage(err));
  }
}

function cameraErrorMessage(err) {
  switch (err.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return "camera permission denied — allow camera access and try again";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "no camera found on this device";
    case "NotReadableError":
      return "camera is unavailable (in use by another app?)";
    default:
      return "camera error: " + err.message;
  }
}

btn.addEventListener("click", handleActivate);

// --- Cleanup -------------------------------------------------------------

function releaseCamera() {
  stopCamera(cameraStream);
  cameraStream = null;
  loopRunning = false;
}

window.addEventListener("pagehide", releaseCamera);
window.addEventListener("beforeunload", releaseCamera);

// --- Render loop -----------------------------------------------------------

let t = 0;

function startLoop() {
  if (loopRunning) return;
  loopRunning = true;
  requestAnimationFrame(renderFrame);
}

function renderFrame() {
  if (!loopRunning) return;
  requestAnimationFrame(renderFrame);
  t += 0.016;

  if (cam.readyState < 2) return;

  const hands = detectHands(landmarker, cam);
  const W = fx.width, H = fx.height;

  fadeCanvas(ctx, W, H);

  const allTips = []; // fingertip positions across both hands, for ribbons

  for (let hi = 0; hi < hands.length; hi++) {
    const pts = hands[hi].map(p => mirrorPoint(p, W, H));
    const hue = hi === 0 ? 130 : 90;

    drawHandSkeleton(ctx, pts, hue);
    drawJoints(ctx, pts, hue);
    allTips.push(...drawFingertipGlow(ctx, pts, hue));
    drawGlitchDots(ctx, pts, hue);
    drawPinchArc(ctx, pts[4], pts[8], hue);
  }

  drawInterHandRibbons(ctx, allTips, t);
}

// --- Boot ------------------------------------------------------------------

initModel();
