// effects.js
// Pure(ish) rendering helpers. These functions take a canvas context and
// already-transformed points and draw; they don't touch the video, the
// model, or DOM state outside the canvas.

// MediaPipe's 21-point hand topology (indices into the landmark array).
export const CONNECTIONS = [
    [0,1],[1,2],[2,3],[3,4],         // thumb
    [0,5],[5,6],[6,7],[7,8],         // index
    [5,9],[9,10],[10,11],[11,12],    // middle
    [9,13],[13,14],[14,15],[15,16],  // ring
    [13,17],[17,18],[18,19],[19,20], // pinky
    [0,17]                           // palm edge
  ];
  
  export const FINGERTIP_INDICES = [4, 8, 12, 16, 20];
  
  export function distance(a, b) {
    const dx = a.x - b.x, dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  
  /** Converts a normalized MediaPipe landmark (0-1) into mirrored canvas pixels. */
  export function mirrorPoint(p, width, height) {
    return {
      x: (1 - p.x) * width,
      y: p.y * height
    };
  }
  
  /** Fades the previous frame instead of clearing it, producing motion trails. */
  export function fadeCanvas(ctx, width, height) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
  }
  
  /** Draws the glowing skeleton (three passes per edge: outer glow, mid, core). */
  export function drawHandSkeleton(ctx, pts, hue) {
    ctx.lineCap = "round";
    for (const [a, b] of CONNECTIONS) {
      const pa = pts[a], pb = pts[b];
  
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.strokeStyle = `hsla(${hue},70%,40%,0.08)`;
      ctx.lineWidth = 18;
      ctx.stroke();
  
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.strokeStyle = `hsla(${hue},70%,45%,0.2)`;
      ctx.lineWidth = 6;
      ctx.stroke();
  
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.strokeStyle = `hsla(${hue},60%,55%,0.5)`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  
  /** Draws small dots at every landmark joint. */
  export function drawJoints(ctx, pts, hue) {
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${hue},60%,50%,0.5)`;
      ctx.fill();
    }
  }
  
  /** Draws a soft radial glow at each fingertip and returns their positions. */
  export function drawFingertipGlow(ctx, pts, hue) {
    const tips = [];
    for (const ti of FINGERTIP_INDICES) {
      const p = pts[ti];
      tips.push(p);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 32);
      g.addColorStop(0,   `hsla(${hue},60%,55%,0.45)`);
      g.addColorStop(0.5, `hsla(${hue},70%,40%,0.2)`);
      g.addColorStop(1,   `hsla(${hue},70%,30%,0)`);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 32, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    }
    return tips;
  }
  
  /** Scatters small glitchy pixels around the hand for a digital/noise feel. */
  export function drawGlitchDots(ctx, pts, hue, count = 14) {
    for (let d = 0; d < count; d++) {
      const anchor = pts[Math.floor(Math.random() * 21)];
      const angle  = Math.random() * Math.PI * 2;
      const radius = 8 + Math.random() * 70;
      const gx = Math.round(anchor.x + Math.cos(angle) * radius);
      const gy = Math.round(anchor.y + Math.sin(angle) * radius);
      const r  = Math.random();
      const sz = r < 0.15 ? 3 : r < 0.65 ? 2 : 1;
      const dh = hue + (Math.random() * 30 - 15);
      const dl = 40 + Math.random() * 25;
      const da = 0.3 + Math.random() * 0.4;
      ctx.fillStyle = `hsla(${dh},60%,${dl}%,${da})`;
      ctx.fillRect(gx, gy, sz, 3);
    }
  }
  
  /** If thumb tip and index tip are close enough, draws a jittery pinch arc. */
  export function drawPinchArc(ctx, p4, p8, hue, threshold = 50) {
    if (distance(p4, p8) >= threshold) return;
  
    ctx.beginPath();
    ctx.moveTo(p4.x, p4.y);
    const segs = 8;
    for (let s = 1; s <= segs; s++) {
      const frac = s / segs;
      const mx = p4.x + (p8.x - p4.x) * frac + (Math.random() * 20 - 10);
      const my = p4.y + (p8.y - p4.y) * frac + (Math.random() * 20 - 10);
      ctx.lineTo(mx, my);
    }
    ctx.strokeStyle = `hsla(${hue},60%,55%,0.5)`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  
  /**
   * Draws glitchy "ribbons" connecting fingertips across two hands
   * (pairs tip i from hand 0 with tip i from hand 1).
   * Expects allTips to hold 10 points (5 per hand) when two hands are present.
   */
  export function drawInterHandRibbons(ctx, allTips, t) {
    if (allTips.length < 10) return;
  
    for (let i = 0; i < 5; i++) {
      const ta = allTips[i];
      const tb = allTips[i + 5];
  
      const ribbonHue = 110 + Math.sin(t + i) * 30;
      ctx.beginPath();
      ctx.moveTo(ta.x, ta.y);
      ctx.lineTo(tb.x, tb.y);
      ctx.strokeStyle = `hsla(${ribbonHue},85%,55%,0.18)`;
      ctx.lineWidth = 8;
      ctx.stroke();
  
      const segs = 14;
      for (let s = 0; s < segs; s++) {
        if (Math.random() < 0.22) continue;
        const f0 = s / segs, f1 = (s + 1) / segs;
        const ax = ta.x + (tb.x - ta.x) * f0 + (Math.random() * 6 - 3);
        const ay = ta.y + (tb.y - ta.y) * f0 + (Math.random() * 6 - 3);
        const bx = ta.x + (tb.x - ta.x) * f1 + (Math.random() * 6 - 3);
        const by = ta.y + (tb.y - ta.y) * f1 + (Math.random() * 6 - 3);
        const sh = 110 + Math.random() * 30 - 10;
        const sl = 65 + Math.random() * 25;
        const sa = 0.75 + Math.random() * 0.25;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = `hsla(${sh},95%,${sl}%,${sa})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
  
      if (Math.random() < 0.25) {
        const ox = Math.random() * 6 - 3;
        const gh = 60 + Math.random() * 30;
        ctx.beginPath();
        ctx.moveTo(ta.x + ox, ta.y);
        ctx.lineTo(tb.x + ox, tb.y);
        ctx.strokeStyle = `hsla(${gh},95%,70%,0.55)`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }