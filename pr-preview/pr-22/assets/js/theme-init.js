// Runs in <head>, before the page is drawn, so the saved theme never flashes.
// Without a saved choice the visitor's own light/dark setting decides.
// Keep the theme and background names in step with theme-switch.js and not-found.js.
(function () {
  var theme = null;
  try {
    theme = localStorage.getItem("theme");
  } catch (e) {
    // Storage is blocked: fall back to the system setting.
  }
  if (!["mint", "magenta", "amber", "daylight", "blush", "sunrise"].includes(theme)) {
    theme = matchMedia("(prefers-color-scheme: dark)").matches ? "mint" : "daylight";
  }
  document.documentElement.dataset.theme = theme;

  // The page background style (see "Page background styles" in site.css).
  var background = null;
  try {
    background = localStorage.getItem("background");
  } catch (e) {
    // Storage is blocked: use the plain background.
  }
  if (["glow", "grid", "dots", "aurora", "spotlight"].indexOf(background) < 0) background = "plain";
  document.documentElement.dataset.bg = background;
})();
