function animateHomeLink(link) {
  const [left, right, base, roof, beam] = link.querySelectorAll("polygon");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let progress = 0;
  let frame;
  let hovered = false;

  function draw(t) {
    const smooth = (start, end) => {
      const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
      return x * x * (3 - 2 * x);
    };
    const k = smooth(0, .83);
    const h = smooth(.05, .94);
    const bar = smooth(.02, .78);
    const stem = smooth(.12, 1);

    const top = 10 + 15 * h;
    const bottom = 54 + 6 * h;
    left.setAttribute("points", [28 - 17 * h, top, 36 - 18 * h, top, 36 - 18 * h, bottom, 28 - 17 * h, bottom]);
    right.setAttribute("points", [56 - 10 * h, top, 64 - 11 * h, top, 64 - 11 * h, bottom, 56 - 10 * h, bottom]);

    const width = 14 + 2 * bar;
    const thickness = 4 - .5 * bar;
    base.setAttribute("transform", `translate(${46 - 14 * h} ${32 + 24.5 * bar})`);
    base.setAttribute("points", [-width, -thickness, width, -thickness, width, thickness, -width, thickness]);

    roof.setAttribute("transform", `translate(${8 + 24 * k} ${32 - 24 * smooth(0, .64)}) rotate(${90 * k})`);
    roof.setAttribute("points", [
      -5, 0, 19, -22 - 9 * k, 28 - 4 * k, -22 - 5 * k,
      5 - k, -.5 + .5 * k, 28 - 4 * k, 22 + 5 * k, 18 + k, 22 + 9 * k
    ]);

    // At rest the beam spans y=25–32, with its tips at the roof corners on y=27.
    const halfWidth = 4 - .5 * stem;
    const upperSpan = 22 + (31 * 17 / 19 - 22) * stem;
    const tipSpan = 22 + 9 * stem;
    const tipOffset = -halfWidth + 2 * stem;
    const lowerSpan = 22 + 5 * stem;
    beam.setAttribute("transform", `translate(${4 + 28 * stem} ${32 - 3.5 * stem}) rotate(${90 * stem})`);
    beam.setAttribute("points", [
      -halfWidth, -upperSpan, tipOffset, -tipSpan, halfWidth, -lowerSpan,
      halfWidth, lowerSpan, tipOffset, tipSpan, -halfWidth, upperSpan
    ]);
  }

  function update() {
    cancelAnimationFrame(frame);
    const from = progress;
    const to = hovered || link.matches(":focus-visible") ? 1 : 0;
    const duration = Math.abs(to - from) * (to ? 360 : 280);
    const start = performance.now();
    function tick() {
      const elapsed = performance.now() - start;
      const fraction = reducedMotion.matches || !duration ? 1 : Math.min(1, elapsed / duration);
      progress = from + (to - from) * fraction;
      draw(progress);
      if (fraction < 1) frame = requestAnimationFrame(tick);
    }
    tick();
  }

  link.addEventListener("pointerenter", event => {
    if (event.pointerType === "touch") return;
    hovered = true;
    update();
  });
  link.addEventListener("pointerleave", () => {
    hovered = false;
    update();
  });
  link.addEventListener("focus", update);
  link.addEventListener("blur", update);
}

animateHomeLink(document.querySelector(".home-link"));

const agentTile = document.querySelector("#worth-the-agent-project");
if (agentTile) {
  const cover = agentTile.querySelector("img");
  const still = cover.src;
  const motion = matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)");
  const reset = () => { cover.src = still; };

  agentTile.addEventListener("pointerenter", event => {
    if (event.pointerType !== "touch" && motion.matches) {
      cover.src = cover.dataset.animation;
    }
  });
  agentTile.addEventListener("pointerleave", reset);
  agentTile.addEventListener("pointercancel", reset);
  motion.addEventListener("change", reset);
}

const scores = document.querySelector(".study-scores");
if (scores) {
  const options = document.querySelector(".review-options");
  const rows = Array.from(scores.children);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function updateScores(outcome, animate) {
    // Capture the current positions, including any movement from a previous selection.
    const positions = new Map(rows.map(row => [row, {
      top: row.getBoundingClientRect().top,
      width: getComputedStyle(row.querySelector("span"), "::before").width
    }]));
    const rate = row => Number(row.dataset[outcome] ?? -1);
    rows.sort((a, b) => rate(b) - rate(a));
    for (const row of rows) {
      row.getAnimations().forEach(animation => animation.cancel());
      row.style.setProperty("--score", positions.get(row).width);
      scores.append(row);
    }

    // Measure the reordered rows before changing the fill so it can transition.
    const offsets = rows.map(row => positions.get(row).top - row.getBoundingClientRect().top);
    rows.forEach((row, index) => {
      const value = rate(row);
      row.style.setProperty("--score", Math.max(0, value) + "%");
      row.classList.toggle("unreported", value < 0);
      row.querySelector("dd").lastChild.textContent = value < 0 ? "N/A" : value + "%";
      const offset = offsets[index];
      if (!animate || reducedMotion.matches || !offset) return;
      row.animate(
        [{ transform: `translateY(${offset}px)` }, { transform: "translateY(0)" }],
        { duration: 480, easing: "cubic-bezier(.22, .8, .24, 1)" }
      );
    });
  }

  updateScores(options.querySelector(":checked").value, false);
  scores.classList.add("is-animated");
  options.addEventListener("change", event => updateScores(event.target.value, true));
}

for (const slider of document.querySelectorAll("input[data-comparison-label]")) {
  const comparison = document.getElementById(slider.getAttribute("aria-controls"));
  const control = slider.closest(".compare-control");

  if (!comparison || !control) continue;

  function updateComparison() {
    const percentage = Number(slider.value);
    comparison.style.setProperty("--split", percentage + "%");
    slider.setAttribute("aria-valuetext", percentage + "% " + slider.dataset.comparisonLabel);
  }

  slider.addEventListener("input", updateComparison);
  updateComparison();
  control.hidden = false;
}
