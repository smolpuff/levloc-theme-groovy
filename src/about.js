(() => {
  const section = document.querySelector("#process");
  const panel = section.querySelector("[data-panel]");
  const steps = [...panel.querySelectorAll("li")];
  const description = panel.querySelector("[data-intro] p");
  const visit = panel.querySelector("[data-visit]");
  const counter = panel.querySelector("[data-counter]");
  const bar = counter.querySelector(":scope > div > div");
  const arrows = counter.querySelector("[data-process-arrows]");
  const previous = arrows.querySelector('[data-carousel-arrow="previous"]');
  const next = arrows.querySelector('[data-carousel-arrow="next"]');
  const dotRow = panel.querySelector("[data-process-dots]");
  const dots = [...dotRow.querySelectorAll("[data-carousel-dot]")];
  const pin = matchMedia(
    "(min-width: 64rem) and (min-height: 680px) and (prefers-reduced-motion: no-preference), " +
    "(width < 40rem) and (prefers-reduced-motion: no-preference)"
  );
  const clamp = value => Math.max(0, Math.min(1, value));
  let active;

  function update() {
    const bounds = section.getBoundingClientRect();
    const height = panel.offsetHeight;
    const start = parseFloat(getComputedStyle(panel).top);
    const progress = clamp((start - bounds.top) / (bounds.height - height));
    const growth = clamp(progress * 6);
    panel.style.setProperty("--process-scale", 0.76 + 0.24 * growth);
    const position = clamp((progress * 6 - 1) / 4) * steps.length;
    const closing = progress >= 5 / 6;
    const card = clamp((growth - 0.55) / 0.2);
    panel.style.setProperty("--card-opacity", card);
    panel.toggleAttribute("data-card-visible", card >= 0.5);
    panel.style.setProperty("--process-details", clamp((growth - 0.75) * 4));

    const index = Math.min(steps.length - 1, Math.floor(position));
    dotRow.hidden = growth < 1 || closing;
    arrows.inert = dotRow.hidden;
    const state = closing ? steps.length : index;
    if (active === state) return;
    visit.setAttribute("aria-hidden", !closing);
    panel.toggleAttribute("data-closing", closing);
    panel.querySelector("[data-process-copy]").setAttribute("aria-hidden", closing);
    active = state;
    next.setAttribute("aria-label", index === steps.length - 1 ? "Continue to your first visit" : "Next step");
    bar.style.transform = `scaleX(${(index + 1) / steps.length})`;
    steps.forEach((step, i) => step.setAttribute("aria-hidden", i !== index));
    dots.forEach((dot, i) => dot.setAttribute("aria-current", String(i === index)));
    counter.firstElementChild.textContent = "0" + (index + 1) + " / 0" + steps.length;
  }

  function goToStep(index) {
    const bounds = section.getBoundingClientRect();
    const start = parseFloat(getComputedStyle(panel).top);
    // Land in the middle of the step, between the opening and closing sixths.
    const progress = index === steps.length ? 11 / 12 : (1 + 4 * (index + 0.5) / steps.length) / 6;
    const top = window.scrollY + bounds.top - start + progress * (bounds.height - panel.offsetHeight);
    window.scrollTo({top, behavior: "instant"});
    update();
  }

  dots.forEach((dot, index) => dot.addEventListener("click", () => goToStep(index)));
  previous.addEventListener("click", () => goToStep((active + steps.length - 1) % steps.length));
  next.addEventListener("click", () => goToStep(active + 1));

  function setup() {
    section.toggleAttribute("data-pinned", pin.matches);
    description.hidden = !pin.matches;
    counter.hidden = !pin.matches;
    dotRow.hidden = true;
    if (pin.matches) {
      window.addEventListener("scroll", update, {passive: true});
      window.addEventListener("resize", update);
      update();
    } else {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      steps.forEach(step => step.removeAttribute("aria-hidden"));
      panel.removeAttribute("data-closing");
      panel.querySelector("[data-process-copy]").removeAttribute("aria-hidden");
      visit.removeAttribute("aria-hidden");
      active = undefined;
    }
  }
  pin.addEventListener("change", setup);
  setup();
})();
