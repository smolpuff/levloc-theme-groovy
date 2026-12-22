(() => {
  const sections = document.querySelector("#home-after-services");
  if (sections.hidden) return;

  const marquee = sections.querySelector(".brand-marquee");
  const track = marquee.querySelector(".brand-track");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const phone = window.matchMedia("(width < 40rem)");
  const extraTracks = [];
  let frame = 0;

  function syncBrandRows() {
    if (!phone.matches || reducedMotion.matches) {
      for (const row of extraTracks.splice(0)) row.remove();
      return;
    }
    if (extraTracks.length) return;
    for (let index = 1; index < 3; index++) {
      const row = track.cloneNode(true);
      if (index % 2) row.classList.add("brand-track-reverse");
      row.setAttribute("aria-hidden", "true");
      row.removeAttribute("data-reveal-pending");
      row.removeAttribute("data-reveal");
      for (const list of row.children) {
        list.append(...Array.from(list.children).slice(0, index * 2));
      }
      marquee.append(row);
      extraTracks.push(row);
    }
  }

  function moveBrands() {
    frame = 0;
    if (reducedMotion.matches) {
      marquee.style.removeProperty("--brand-shift");
      return;
    }
    const bounds = marquee.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (innerHeight - bounds.top) / (innerHeight + bounds.height)));
    const distance = Math.min(350, marquee.clientWidth * 0.33);
    marquee.style.setProperty("--brand-shift", (-progress * distance) + "px");
  }

  function scheduleBrands() {
    if (!frame) frame = window.requestAnimationFrame(moveBrands);
  }

  window.addEventListener("scroll", scheduleBrands, {passive: true});
  window.addEventListener("resize", scheduleBrands);
  phone.addEventListener("change", syncBrandRows);
  reducedMotion.addEventListener("change", syncBrandRows);
  reducedMotion.addEventListener("change", scheduleBrands);
  syncBrandRows();
  moveBrands();

  const reviews = sections.querySelector("#studio-review");
  const photos = reviews.querySelectorAll("[data-review-photo]");
  const copies = reviews.querySelectorAll("[data-review-copy]");
  const dots = reviews.querySelectorAll("[data-review-dot]");
  const toggle = reviews.querySelector("[data-review-toggle]");
  const stack = reviews.querySelector("[data-review-stack]");
  let active = 0;
  let paused = reducedMotion.matches;
  let visible = false;
  let timer;

  function select(index) {
    active = index;
    dots.forEach((dot, i) => {
      dot.setAttribute("aria-current", i === active);
      copies[i].setAttribute("aria-hidden", i !== active);
      photos[i].setAttribute("aria-hidden", i !== active);
    });
  }

  function schedule() {
    clearInterval(timer);
    const playing = visible && !document.hidden && !paused;
    stack.setAttribute("aria-live", playing ? "off" : "polite");
    toggle.setAttribute("aria-label", paused ? "Play reviews" : "Pause reviews");
    toggle.toggleAttribute("data-paused", paused);
    if (playing) timer = setInterval(() => select((active + 1) % dots.length), 5000);
  }

  dots.forEach((dot, i) => dot.addEventListener("click", () => {
    select(i);
    schedule();
  }));
  toggle.addEventListener("click", () => {
    paused = !paused;
    schedule();
  });
  reducedMotion.addEventListener("change", () => {
    paused = reducedMotion.matches;
    schedule();
  });
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.25;
    schedule();
  }, {threshold: 0.25}).observe(reviews);
})();
