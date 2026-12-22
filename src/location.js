(() => {
  const visit = document.querySelector("#visit");
  const stage = visit.querySelector("[data-map-stage]");
  const copy = visit.querySelector("[data-map-copy]");
  const motion = matchMedia("(min-width: 1024px) and (min-height: 740px) and (prefers-reduced-motion: no-preference)");
  let travel, insetX, insetY;

  function draw() {
    if (!visit.hasAttribute("data-pinned")) return;
    const progress = -visit.getBoundingClientRect().top / travel;
    const p = Math.min(1, Math.max(0, (progress - .05) / .8));
    const remaining = 1 - p * p * (3 - 2 * p);
    stage.style.setProperty("--clip-x", insetX * remaining + "px");
    stage.style.setProperty("--clip-y", insetY * remaining + "px");
    stage.style.setProperty("--curve", 32 * remaining + "px");
  }

  function measure() {
    visit.toggleAttribute("data-pinned", motion.matches);
    if (!motion.matches) return;
    const {width, height} = stage.getBoundingClientRect();
    if (copy.offsetHeight > height - 112) {
      visit.removeAttribute("data-pinned");
      return;
    }
    const bounds = copy.getBoundingClientRect();
    const padding = parseFloat(getComputedStyle(copy).paddingRight);
    insetX = width - bounds.right - padding;
    insetY = (height - bounds.height) / 2 - padding;
    visit.style.setProperty("--map-inset", insetY + "px");
    stage.style.setProperty("--center", (insetX + bounds.left) / 2 + "px");
    travel = visit.offsetHeight - height;
    draw();
  }
  addEventListener("scroll", draw, {passive: true});
  addEventListener("resize", measure);
  motion.addEventListener("change", measure);
  measure();
  document.fonts.ready.then(measure);
})();
