import { mapCenter, mapDots, overviewFrame } from "./so-where/launch-art.js";

const canvas = document.querySelector("#so-where-animation");
const ctx = canvas.getContext("2d");
const tile = canvas.parentElement;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const lime = "#d4f876";
const markers = [[525, 316], [884, 357], [1560, 423]];
const duration = 3.6;

const dots = mapDots.map(([x, y]) => ({
  x, y,
  waves: markers.map(([markerX, markerY], index) => {
    const distance = Math.hypot(x - markerX, y - markerY);
    return { arrival: .42 + index * .24 + distance / 800, strength: Math.exp(-distance / 420) };
  }),
}));

function ease(value) {
  const progress = Math.max(0, Math.min(1, value));
  return progress * progress * (3 - 2 * progress);
}

function circle(x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
}

function draw(time) {
  const { width, height } = canvas;
  const { x, y, scale } = overviewFrame(width, height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#0c2923";
  ctx.fillRect(0, 0, width, height);
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-mapCenter.x, -mapCenter.y);

  for (const { x: dotX, y: dotY, waves } of dots) {
    let glow = 0;
    for (const { arrival, strength } of waves) {
      glow = Math.max(glow, Math.exp(-50 * (time - arrival) ** 2) * strength);
    }
    ctx.globalAlpha = .28 + .66 * glow;
    ctx.fillStyle = glow > .45 ? lime : "#8bc3a0";
    circle(dotX, dotY, 3.6 + 2 * glow);
    ctx.fill();
  }

  markers.forEach(([markerX, markerY], index) => {
    const age = time - .42 - index * .24;
    if (age < 0) return;
    ctx.fillStyle = lime;
    ctx.globalAlpha = .92 * ease(age * 6);
    circle(markerX, markerY, 6);
    ctx.fill();
    const ripple = ease(age / 1.1);
    ctx.strokeStyle = lime;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = .72 * (1 - ripple);
    circle(markerX, markerY, 9 + 36 * ripple);
    ctx.stroke();
  });
}

if (ctx) {
  let visible = false;
  let elapsed = 0;
  let frame;
  const resize = () => {
    const density = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(tile.clientWidth * density);
    canvas.height = Math.round(tile.clientHeight * density);
    if (!canvas.hidden) draw(elapsed);
  };
  function replay() {
    cancelAnimationFrame(frame);
    if (motion.matches || !visible) return;
    elapsed = 0;
    canvas.hidden = false;
    resize();
    const start = performance.now();
    function tick(now) {
      elapsed = Math.min(duration, (now - start) / 1000);
      draw(elapsed);
      if (elapsed < duration) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(tile);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .3;
    replay();
  }, { threshold: .3 }).observe(tile);
  motion.addEventListener("change", () => {
    canvas.hidden = motion.matches;
    replay();
  });
}
