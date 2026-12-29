// Moves the "spotlight" page background with the pointer: it sets --mx and --my
// on <html>, which the CSS in site.css reads. Does nothing for the other
// backgrounds, on touch screens, or when the visitor prefers reduced motion.
const root = document.documentElement;

if (matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let x = 0;
  let y = 0;
  let queued = false;

  const place = () => {
    queued = false;
    root.style.setProperty("--mx", `${x}px`);
    root.style.setProperty("--my", `${y}px`);
  };

  document.addEventListener("pointermove", (event) => {
    if (root.dataset.bg !== "spotlight") return;
    x = event.clientX;
    y = event.clientY;
    if (!queued) {
      queued = true;
      requestAnimationFrame(place);
    }
  });
}
