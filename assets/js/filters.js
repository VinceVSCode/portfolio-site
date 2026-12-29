// Client-side project filter (FR-2, track filter from FR-11). Without
// JavaScript the filter bar stays hidden and every project is listed.
// The filter bar and project list come from src/projects.njk. There are two
// filters:
//   Interests   one button at a time (the project categories, or All).
//   Technology  a search box with a two-pane menu: groups on the left, their
//               technologies on the right. Every chosen technology becomes a
//               chip below the box, and a project must have all of them.
// A card is shown when it matches both filters.
// Each card's data-track attribute holds its category, and data-terms is a
// "|"-separated list of its technologies built by projectTerms in macros.njk,
// e.g. "Python|scikit-learn".
const bar = document.getElementById("project-filters");
const list = document.getElementById("project-list");

if (bar && list) {
  const interestButtons = [...bar.querySelectorAll(".filter-button")];
  const cards = [...list.querySelectorAll(".card")];
  const status = document.getElementById("filter-status");
  const chosen = { interest: "", tags: new Set() };
  let onChange = () => {}; // set by the technology picker below

  // Shows only the cards that match the chosen interest and every chosen
  // technology, updates the buttons, and updates the status text, which is
  // announced to screen readers (role="status").
  const apply = () => {
    let shown = 0;
    for (const card of cards) {
      const terms = (card.dataset.terms || "").split("|");
      const match =
        (chosen.interest === "" || card.dataset.track === chosen.interest) &&
        [...chosen.tags].every((tag) => terms.includes(tag));
      card.hidden = !match;
      if (match) shown++;
    }
    for (const button of interestButtons) {
      button.setAttribute("aria-pressed", String(chosen.interest === button.dataset.term));
    }
    if (status) {
      status.textContent = shown
        ? `Showing ${shown} of ${cards.length} projects.`
        : "No project has all of these. Remove a technology to see more.";
    }
    onChange();
  };

  for (const button of interestButtons) {
    button.addEventListener("click", () => {
      chosen.interest = button.dataset.term;
      apply();
    });
  }

  // Technology search box and two-pane menu. The options are in the HTML; this
  // code shows and hides them, tracks the chosen ones, and draws the chips.
  const picker = document.getElementById("tag-picker");
  if (picker) {
    const input = picker.querySelector(".picker-input");
    const toggle = picker.querySelector(".picker-toggle");
    const pop = picker.querySelector(".picker-pop");
    const empty = picker.querySelector(".picker-empty");
    const navButtons = [...picker.querySelectorAll(".picker-nav-item")];
    const options = [...picker.querySelectorAll(".picker-option")];
    const chips = document.getElementById("tag-chips");
    const groupOf = Object.fromEntries(options.map((o) => [o.dataset.tag, o.dataset.group]));
    let pane = "All"; // the group shown in the menu
    let shownOptions = []; // options visible right now, in order
    let active = -1; // index into shownOptions that the arrow keys are on
    let open = false;

    const setActive = (index) => {
      active = index;
      shownOptions.forEach((option, i) => option.classList.toggle("is-active", i === index));
      if (index >= 0) {
        input.setAttribute("aria-activedescendant", shownOptions[index].id);
        shownOptions[index].scrollIntoView({ block: "nearest" });
      } else {
        input.removeAttribute("aria-activedescendant");
      }
    };

    const setOpen = (value) => {
      open = value;
      pop.hidden = !value;
      input.setAttribute("aria-expanded", String(value));
      picker.classList.toggle("is-open", value);
      if (!value) setActive(-1);
    };

    // Typing searches every group; with an empty box the left pane picks the group.
    const refreshMenu = () => {
      const query = input.value.trim().toLowerCase();
      shownOptions = [];
      for (const option of options) {
        const selected = chosen.tags.has(option.dataset.tag);
        const show = query
          ? option.dataset.tag.toLowerCase().includes(query)
          : pane === "All" || option.dataset.group === pane;
        option.hidden = !show;
        option.setAttribute("aria-selected", String(selected));
        option.firstElementChild.textContent = selected ? "\u2713" : "";
        if (show) shownOptions.push(option);
      }
      empty.hidden = shownOptions.length > 0;
      for (const button of navButtons) {
        button.setAttribute("aria-pressed", String(!query && button.dataset.pane === pane));
      }
      if (active >= shownOptions.length) setActive(shownOptions.length - 1);
    };

    const drawChips = () => {
      chips.replaceChildren();
      for (const tag of chosen.tags) {
        const item = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "chip";
        button.dataset.group = groupOf[tag] || "";
        button.setAttribute("aria-label", `Remove ${tag}`);
        const name = document.createElement("span");
        name.textContent = tag;
        const cross = document.createElement("span");
        cross.className = "chip-x";
        cross.setAttribute("aria-hidden", "true");
        cross.textContent = "\u00d7";
        button.append(name, cross);
        button.addEventListener("click", () => {
          chosen.tags.delete(tag);
          input.focus();
          apply();
        });
        item.append(button);
        chips.append(item);
      }
    };

    onChange = () => {
      drawChips();
      if (open) refreshMenu();
    };

    // Adds the technology, or removes it if it was already chosen. The menu stays open.
    const choose = (tag) => {
      if (chosen.tags.has(tag)) chosen.tags.delete(tag);
      else chosen.tags.add(tag);
      input.value = "";
      apply();
    };

    const showMenu = () => {
      refreshMenu();
      setOpen(true);
    };

    for (const option of options) {
      option.addEventListener("mousedown", (event) => event.preventDefault()); // keep focus in the box
      option.addEventListener("click", () => choose(option.dataset.tag));
    }
    for (const button of navButtons) {
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () => {
        pane = button.dataset.pane;
        input.value = "";
        refreshMenu();
        picker.querySelector(".picker-scroll").scrollTop = 0;
      });
    }
    input.addEventListener("focus", showMenu);
    input.addEventListener("click", () => {
      if (!open) showMenu();
    });
    input.addEventListener("input", () => {
      showMenu();
      setActive(shownOptions.length ? 0 : -1);
    });
    toggle.addEventListener("mousedown", (event) => event.preventDefault());
    toggle.addEventListener("click", () => {
      if (open) {
        setOpen(false);
      } else {
        input.focus();
        showMenu();
      }
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (!open) showMenu();
        if (!shownOptions.length) return;
        const step = event.key === "ArrowDown" ? 1 : -1;
        const next = active < 0
          ? (step === 1 ? 0 : shownOptions.length - 1)
          : (active + step + shownOptions.length) % shownOptions.length;
        setActive(next);
      } else if (event.key === "Enter") {
        if (open && active >= 0) {
          event.preventDefault();
          choose(shownOptions[active].dataset.tag);
        }
      } else if (event.key === "Escape") {
        if (open) {
          event.preventDefault();
          setOpen(false);
        } else {
          input.value = "";
        }
      } else if (event.key === "Backspace" && input.value === "" && chosen.tags.size) {
        chosen.tags.delete([...chosen.tags].pop());
        apply();
      }
    });
    document.addEventListener("pointerdown", (event) => {
      if (!picker.contains(event.target)) setOpen(false);
    });
  }

  apply();

  // The bar is hidden in the HTML and only shown here, so visitors without
  // JavaScript never see controls that do nothing.
  bar.hidden = false;
}
