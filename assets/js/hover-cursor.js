// Hover ring: a 45px circle that appears over links, buttons and cards and
// follows the pointer with a little easing. Styled in site.css (.hover-cursor).
// It is skipped on touch screens.
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const ring = document.createElement("div");
  ring.className = "hover-cursor";
  ring.setAttribute("aria-hidden", "true");
  document.body.append(ring);

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const targets = "a[href], button, summary, [role='button'], label, input, select, .card";
  let x = 0;
  let y = 0;
  let ringX = 0;
  let ringY = 0;
  let frame = 0;

  const tick = () => {
    const ease = reduced.matches ? 1 : 0.2;
    ringX += (x - ringX) * ease;
    ringY += (y - ringY) * ease;
    ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
    frame = Math.abs(x - ringX) + Math.abs(y - ringY) > 0.1 ? requestAnimationFrame(tick) : 0;
  };

  document.addEventListener(
    "pointermove",
    (event) => {
      x = event.clientX;
      y = event.clientY;
      ring.classList.toggle("is-shown", Boolean(event.target.closest?.(targets)));
      if (!frame) frame = requestAnimationFrame(tick);
    },
    { passive: true },
  );
  document.documentElement.addEventListener("pointerleave", () => ring.classList.remove("is-shown"));
}
