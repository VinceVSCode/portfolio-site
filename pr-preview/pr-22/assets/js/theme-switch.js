// Theme switcher in the header. Clicking the button flips between dark and
// light. Hovering (or keyboard focus) opens a menu to pick a theme directly,
// and a page background style. Both choices are saved in localStorage;
// theme-init.js applies them on the next page.
const THEMES = {
  mint: "dark",
  magenta: "dark",
  amber: "dark",
  daylight: "light",
  blush: "light",
  sunrise: "light",
};
const BACKGROUNDS = ["plain", "glow", "grid", "dots", "aurora", "spotlight"];
const root = document.documentElement;
const wrapper = document.querySelector(".theme-switch");

if (wrapper) {
  const toggle = wrapper.querySelector(".theme-toggle");
  const label = wrapper.querySelector(".theme-toggle-label");
  const swatches = [...wrapper.querySelectorAll("[data-theme-choice]")];
  const tabs = [...wrapper.querySelectorAll("[data-theme-tab]")];
  const panels = [...wrapper.querySelectorAll("[data-theme-panel]")];
  const bgSwatches = [...wrapper.querySelectorAll("[data-bg-choice]")];

  const read = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Storage is blocked: the choice lasts until the page is closed.
    }
  };

  // The dark theme the toggle returns to (the last one the visitor used).
  let lastDark = THEMES[read("theme-dark")] === "dark" ? read("theme-dark") : "mint";

  const current = () => (root.dataset.theme in THEMES ? root.dataset.theme : "daylight");

  // Shows the Dark or the Day tab of the menu. Browsing a tab does not change the theme.
  function showTab(mode) {
    for (const tab of tabs) {
      const selected = tab.dataset.themeTab === mode;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    for (const panel of panels) panel.hidden = panel.dataset.themePanel !== mode;
  }

  function show(theme) {
    root.dataset.theme = theme;
    if (THEMES[theme] === "dark") lastDark = theme;
    const goingTo = THEMES[theme] === "dark" ? "light" : "dark";
    label.textContent = `Switch to ${goingTo} mode`;
    showTab(THEMES[theme]);
    for (const swatch of swatches) {
      swatch.setAttribute("aria-pressed", String(swatch.dataset.themeChoice === theme));
    }
  }

  function choose(theme) {
    show(theme);
    write("theme", theme);
    if (THEMES[theme] === "dark") write("theme-dark", theme);
  }

  // Page background style. theme-init.js applied the saved one before the page painted.
  function showBackground(name) {
    root.dataset.bg = name;
    for (const swatch of bgSwatches) {
      swatch.setAttribute("aria-pressed", String(swatch.dataset.bgChoice === name));
    }
  }

  for (const swatch of bgSwatches) {
    swatch.addEventListener("click", () => {
      showBackground(swatch.dataset.bgChoice);
      write("background", swatch.dataset.bgChoice);
    });
  }

  toggle.addEventListener("click", (event) => {
    choose(THEMES[current()] === "dark" ? "daylight" : lastDark);
    // Touch screens have no hover: a tap also opens the menu.
    if (event.pointerType === "touch" || matchMedia("(hover: none)").matches) {
      wrapper.classList.toggle("is-open");
    }
  });

  for (const tab of tabs) {
    tab.addEventListener("click", () => showTab(tab.dataset.themeTab));
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const other = tabs.find((candidate) => candidate !== tab);
      showTab(other.dataset.themeTab);
      other.focus();
      event.preventDefault();
    });
  }

  for (const swatch of swatches) {
    swatch.addEventListener("click", () => choose(swatch.dataset.themeChoice));
  }

  document.addEventListener("click", (event) => {
    if (!wrapper.contains(event.target)) wrapper.classList.remove("is-open");
  });
  wrapper.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      wrapper.classList.remove("is-open");
      wrapper.classList.add("is-closed"); // hides the menu until the pointer leaves
      toggle.focus();
    }
  });
  wrapper.addEventListener("pointerleave", () => wrapper.classList.remove("is-closed"));

  show(current());
  showBackground(BACKGROUNDS.includes(root.dataset.bg) ? root.dataset.bg : "plain");
  wrapper.hidden = false;
}
