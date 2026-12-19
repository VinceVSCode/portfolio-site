// Coloured smoke that trails the pointer. Soft puffs are drawn on a full-page
// canvas; each grows, drifts upwards and fades. The colours come from the
// --smoke-1/2/3 variables of the current theme. Skipped on touch screens and
// when the visitor asks for reduced motion.
//
// Smoothness: the trail follows an eased copy of the pointer, not the raw
// pointer events, and puffs are created inside the animation loop with birth
// times spread along the path, so the trail is continuous at any mouse speed.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
if (matchMedia("(hover: hover) and (pointer: fine)").matches && !reduced.matches) {
  const MAX_PUFFS = 70;
  const SPACING = 16; // pixels of travel between puffs (a quarter fewer than 12)
  const FOLLOW = 0.22; // how closely the smoke follows the pointer per frame (0 to 1)
  const canvas = document.createElement("canvas");
  canvas.className = "smoke-trail";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  let puffs = [];
  let colours = [];
  let lighter = true;
  let target = null; // where the pointer is
  let head = null; // the eased point the smoke is emitted from
  let carry = 0; // distance travelled since the last puff
  let running = false;
  let previousTime = 0;

  function readTheme() {
    const style = getComputedStyle(document.documentElement);
    colours = [1, 2, 3].map((n) => style.getPropertyValue(`--smoke-${n}`).trim());
    lighter = style.colorScheme.includes("dark"); // glow on dark, plain blend on light
  }
  readTheme();
  new MutationObserver(readTheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  addEventListener("resize", resize);

  const smoothstep = (t) => t * t * (3 - 2 * t);
  const easeOut = (t) => 1 - (1 - t) ** 3;

  function emit(x, y, born) {
    // Mostly the theme's main colour, sometimes the other two.
    const roll = Math.random();
    puffs.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 6,
      driftX: (Math.random() - 0.5) * 26, // total drift in pixels over the puff's life
      driftY: -14 - Math.random() * 22,
      radius: 12 + Math.random() * 6,
      spread: 26 + Math.random() * 18, // how much it grows
      life: 1100 + Math.random() * 600,
      born,
      peak: 0.15 + Math.random() * 0.07,
      colour: colours[roll < 0.6 ? 0 : roll < 0.85 ? 1 : 2],
    });
    if (puffs.length > MAX_PUFFS) puffs.shift();
  }

  function frame(now) {
    const delta = Math.min(now - previousTime, 50) || 16;
    previousTime = now;

    // Ease the head towards the pointer (frame-rate independent) and drop
    // puffs along the path it travelled, with birth times spread over this frame.
    if (target && head) {
      const follow = 1 - (1 - FOLLOW) ** (delta / 16.7);
      const fromX = head.x;
      const fromY = head.y;
      head.x += (target.x - head.x) * follow;
      head.y += (target.y - head.y) * follow;
      const distance = Math.hypot(head.x - fromX, head.y - fromY);
      let travelled = SPACING - carry;
      while (travelled <= distance) {
        const t = travelled / distance;
        emit(fromX + (head.x - fromX) * t, fromY + (head.y - fromY) * t, now - delta * (1 - t));
        travelled += SPACING;
      }
      carry = (carry + distance) % SPACING;
    }

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = lighter ? "lighter" : "source-over";
    puffs = puffs.filter((puff) => now - puff.born < puff.life);
    for (const puff of puffs) {
      const t = (now - puff.born) / puff.life;
      const motion = easeOut(t); // fast at first, then settling
      const radius = puff.radius + puff.spread * motion;
      const cx = puff.x + puff.driftX * motion;
      const cy = puff.y + puff.driftY * motion;
      // Fade in over the first 15% (no pop), then a long smooth fade out.
      const fade = t < 0.15 ? smoothstep(t / 0.15) : 1 - smoothstep((t - 0.15) / 0.85);
      const alpha = puff.peak * fade;
      if (alpha <= 0.002) continue;
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      gradient.addColorStop(0, `rgba(${puff.colour}, ${alpha})`);
      gradient.addColorStop(0.5, `rgba(${puff.colour}, ${alpha * 0.45})`);
      gradient.addColorStop(1, `rgba(${puff.colour}, 0)`);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    const settled = !target || !head || Math.hypot(target.x - head.x, target.y - head.y) < 0.5;
    if (puffs.length || !settled) {
      requestAnimationFrame(frame);
    } else {
      running = false;
      ctx.clearRect(0, 0, width, height);
    }
  }

  function start() {
    if (running) return;
    running = true;
    previousTime = performance.now();
    requestAnimationFrame(frame);
  }

  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      target = { x: event.clientX, y: event.clientY };
      if (!head) {
        head = { ...target };
        carry = 0;
      }
      start();
    },
    { passive: true },
  );
  // Leaving the window ends the trail; the next entry starts a fresh one.
  document.documentElement.addEventListener("pointerleave", () => {
    target = null;
    head = null;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) puffs = [];
  });
}
