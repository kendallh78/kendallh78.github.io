import { mapCenter, mapDots, overviewFrame } from "./so-where/launch-art.js";

const canvas = document.querySelector("#so-where-animation");
const ctx = canvas.getContext("2d");
const tile = canvas.parentElement;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const lime = "#d4f876";
const rippleDuration = 1.25;
const ripples = [];
let frame = null;
let lastPointer = null;

function ease(value) {
  const progress = Math.max(0, Math.min(1, value));
  return progress * progress * (3 - 2 * progress);
}

function circle(x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
}

function draw(now) {
  const { width, height } = canvas;
  const { x, y, scale } = overviewFrame(width, height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#0c2923";
  ctx.fillRect(0, 0, width, height);
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-mapCenter.x, -mapCenter.y);

  const waves = ripples.map((ripple) => {
    const age = (now - ripple.start) / 1000;
    return { ...ripple, age, fade: 1 - ease((age - .9) / (rippleDuration - .9)) };
  });
  for (const [dotX, dotY] of mapDots) {
    let glow = 0;
    for (const { x, y, age, fade } of waves) {
      const distance = Math.hypot(dotX - x, dotY - y);
      glow = Math.max(glow, fade * Math.exp(-50 * (age - distance / 630) ** 2 - distance / 420));
    }
    ctx.globalAlpha = .28 + .66 * glow;
    ctx.fillStyle = glow > .45 ? lime : "#8bc3a0";
    circle(dotX, dotY, 3.6 + 2 * glow);
    ctx.fill();
  }

  for (const { x, y, age } of waves) {
    const progress = ease(age / rippleDuration);
    ctx.strokeStyle = lime;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = .65 * (1 - progress);
    circle(x, y, 9 + 66 * progress);
    ctx.stroke();
  }
}

function tick(now) {
  while (ripples.length && now - ripples[0].start >= rippleDuration * 1000) ripples.shift();
  draw(now);
  frame = ripples.length ? requestAnimationFrame(tick) : null;
}

function rippleAtPointer(event) {
  if (event.pointerType !== "mouse" || motion.matches || canvas.hidden) return;
  const now = performance.now();
  const { clientX, clientY } = event;
  if (lastPointer && (now - lastPointer.time < 95 ||
    Math.hypot(clientX - lastPointer.x, clientY - lastPointer.y) < 18)) return;

  const bounds = canvas.getBoundingClientRect();
  const { x, y, scale } = overviewFrame(canvas.width, canvas.height);
  if (!scale) return;
  ripples.push({
    x: mapCenter.x + ((clientX - bounds.left) * canvas.width / bounds.width - x) / scale,
    y: mapCenter.y + ((clientY - bounds.top) * canvas.height / bounds.height - y) / scale,
    start: now,
  });
  if (ripples.length > 6) ripples.shift();
  lastPointer = { x: clientX, y: clientY, time: now };
  if (frame === null) frame = requestAnimationFrame(tick);
}

function clearRipples() {
  cancelAnimationFrame(frame);
  frame = null;
  lastPointer = null;
  ripples.length = 0;
  draw(performance.now());
}

if (ctx) {
  new ResizeObserver(() => {
    const density = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(tile.clientWidth * density);
    canvas.height = Math.round(tile.clientHeight * density);
    if (!canvas.width || !canvas.height) return;
    draw(performance.now());
    canvas.hidden = false;
  }).observe(tile);
  tile.addEventListener("pointerenter", rippleAtPointer);
  tile.addEventListener("pointermove", rippleAtPointer);
  tile.addEventListener("pointerleave", clearRipples);
  tile.addEventListener("pointercancel", clearRipples);
  window.addEventListener("blur", clearRipples);
  motion.addEventListener("change", clearRipples);
}
