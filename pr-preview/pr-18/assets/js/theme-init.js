// Runs in <head>, before the page is drawn, so the saved theme never flashes.
// Without a saved choice the visitor's own light/dark setting decides.
// Keep the theme names in step with theme-switch.js and not-found.js.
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
})();
