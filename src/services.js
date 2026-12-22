(() => {
  const section = document.querySelector("#pre-services");
  if (section.hidden) return;

  const runway = section.querySelector("[data-services-runway]");
  const stage = runway.querySelector("[data-services-stage]");
  const intro = stage.querySelector("[data-services-intro]");
  const placeholder = intro.querySelector("[data-services-placeholder]");
  const featured = stage.querySelector("#featured-services");
  const jump = intro.querySelector("#services-jump");
  const motion = window.matchMedia(
    "(min-width: 64rem) and (min-height: 680px) and (prefers-reduced-motion: no-preference), " +
    "(22rem <= width < 40rem) and (min-height: 640px) and (orientation: portrait) and (prefers-reduced-motion: no-preference)"
  );
  const animateSlides = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const slideButtons = [...featured.querySelectorAll("[data-feature-select]")];
  const dotRow = stage.querySelector("[data-feature-dots]");
  const dots = [...dotRow.querySelectorAll("[data-feature-dot]")];
  const copy = featured.querySelector("[data-feature-copy]");
  const photo = featured.querySelector("[data-feature-image]");
  const title = featured.querySelector("[data-feature-title]");
  const description = featured.querySelector("[data-feature-description]");
  const price = featured.querySelector("[data-feature-price]");
  const next = featured.querySelector("[data-feature-next]");
  const studio = document.querySelector("#studio-intro");
  const count = featured.querySelector("[data-feature-count]");
  const progressBar = featured.querySelector("[data-feature-progress]");
  const introSegments = 1.65;
  const segmentsPerSlide = 1.8;
  const totalSegments = introSegments + segmentsPerSlide * slideButtons.length;
  let activeSlide = 0;
  let frame = 0;
  let outgoingCopy;
  let outgoingPhoto;

  runway.style.setProperty("--total-segments", totalSegments);

  function transitionCopy() {
    const {opacity, transform} = getComputedStyle(copy);
    const timing = {duration: 230, easing: "linear"};

    if (Number(opacity) > 0.05) {
      outgoingCopy?.remove();
      const snapshot = copy.cloneNode(true);
      snapshot.removeAttribute("data-feature-copy");
      snapshot.removeAttribute("aria-live");
      snapshot.setAttribute("data-feature-exit", "");
      snapshot.setAttribute("aria-hidden", "true");
      snapshot.inert = true;
      copy.after(snapshot);
      outgoingCopy = snapshot;
      snapshot.animate([
        {opacity, transform},
        {opacity: 0, transform: "translateX(calc(-1 * var(--copy-travel)))"}
      ], {...timing, fill: "forwards"}).onfinish = () => snapshot.remove();
    }

    copy.getAnimations().forEach((animation) => animation.cancel());
    copy.animate([
      {opacity: 0, transform: "translateX(var(--copy-travel))"},
      {opacity: 1, transform: "translateX(0)"}
    ], {...timing, fill: "backwards"});
  }

  function changePhoto(selected, animate) {
    if (!animate || (photo.complete && photo.naturalWidth)) {
      outgoingPhoto?.remove();
      outgoingPhoto = animate ? photo.cloneNode() : undefined;
      if (outgoingPhoto) {
        outgoingPhoto.removeAttribute("data-feature-image");
        outgoingPhoto.setAttribute("data-feature-photo-exit", "");
        photo.after(outgoingPhoto);
      }
    }

    const source = new URL(selected.dataset.photo ?? selected.querySelector("img").src, document.baseURI).href;
    photo.src = source;
    photo.style.objectPosition = selected.dataset.position ?? "";
    const snapshot = outgoingPhoto;
    if (!snapshot) return;

    snapshot.getAnimations().forEach((animation) => animation.cancel());
    photo.decode().then(() => {
      if (photo.src !== source || outgoingPhoto !== snapshot) return;
      snapshot.animate([{opacity: 1}, {opacity: 0}], {duration: 720, easing: "ease-in-out", fill: "forwards"}).onfinish = () => {
        snapshot.remove();
        if (outgoingPhoto === snapshot) outgoingPhoto = undefined;
      };
    }).catch(() => {
      // Keep the previous photo visible if the next one cannot be displayed.
    });
  }

  function showSlide(index) {
    if (index === activeSlide) return;
    const animate = animateSlides.matches && !featured.inert;
    if (animate) transitionCopy();
    activeSlide = index;
    next.setAttribute("aria-label", index === slideButtons.length - 1 ? "Continue to the studio" : "Next service");
    const selected = slideButtons[activeSlide];
    changePhoto(selected, animate);
    title.textContent = selected.dataset.title;
    title.href = selected.dataset.page;
    description.textContent = selected.dataset.description ?? "";
    description.hidden = !selected.dataset.description;
    price.textContent = selected.dataset.price ?? "";
    price.hidden = !selected.dataset.price;
    count.textContent = String(activeSlide + 1).padStart(2, "0") + " / " + String(slideButtons.length).padStart(2, "0");
    progressBar.style.width = ((activeSlide + 1) * 100 / slideButtons.length) + "%";
    slideButtons.forEach((button, position) => button.setAttribute("aria-pressed", String(position === activeSlide)));
    dots.forEach((button, position) => button.setAttribute("aria-current", String(position === activeSlide)));
  }

  function selectSlide(index) {
    const slide = (index + slideButtons.length) % slideButtons.length;
    if (motion.matches) scrollToSlide(slide);
    else showSlide(slide);
  }

  for (const controls of [slideButtons, dots]) {
    controls.forEach((button, index) => button.addEventListener("click", () => selectSlide(index)));
  }
  featured.querySelector("[data-feature-prev]").addEventListener("click", () => selectSlide(activeSlide - 1));
  next.addEventListener("click", () => {
    if (activeSlide < slideButtons.length - 1) return selectSlide(activeSlide + 1);
    studio.focus({preventScroll: true});
    studio.scrollIntoView();
  });

  const clamp = (value) => Math.max(0, Math.min(1, value));

  function measurePlaceholder() {
    if (!motion.matches) return;
    section.style.setProperty("--services-intro-height", intro.offsetHeight + "px");
    const origin = stage.getBoundingClientRect();
    const bounds = placeholder.getBoundingClientRect();
    runway.style.setProperty("--start-x", (bounds.x - origin.x) + "px");
    runway.style.setProperty("--start-y", (bounds.y - origin.y) + "px");
    runway.style.setProperty("--start-width", bounds.width + "px");
    runway.style.setProperty("--start-height", bounds.height + "px");
  }

  function scrollGeometry() {
    const travel = runway.offsetHeight - stage.offsetHeight;
    const segment = travel / totalSegments;
    return {
      offset: parseFloat(getComputedStyle(stage).top) - runway.getBoundingClientRect().top,
      introTravel: introSegments * segment,
      slideTravel: segmentsPerSlide * segment,
      travel
    };
  }

  function updateHandoff() {
    frame = 0;
    if (!motion.matches) return;
    const {offset, introTravel, slideTravel, travel} = scrollGeometry();
    const progress = clamp(offset / introTravel);
    const grow = clamp((progress - 0.22) / 0.58);
    const reveal = clamp((progress - 0.8) / 0.2);
    runway.style.setProperty("--grow", grow);
    runway.style.setProperty("--reveal", reveal);
    runway.toggleAttribute("data-services-fullscreen", grow === 1 && offset < travel);
    featured.inert = reveal < 0.92;
    dotRow.hidden = featured.inert;
    intro.inert = grow >= 0.32;

    const slide = Math.floor((offset - introTravel) / slideTravel);
    showSlide(Math.max(0, Math.min(slide, slideButtons.length - 1)));
  }

  function scheduleHandoff() {
    if (motion.matches && !frame) frame = window.requestAnimationFrame(updateHandoff);
  }

  function syncMotion() {
    runway.toggleAttribute("data-services-motion", motion.matches);
    if (motion.matches) {
      measurePlaceholder();
      updateHandoff();
    } else {
      runway.removeAttribute("data-services-fullscreen");
      intro.inert = false;
      featured.inert = false;
      dotRow.hidden = false;
    }
  }

  function scrollImmediately(target) {
    // Pinned slide selection must land on its exact scroll segment immediately.
    window.scrollTo({top: target, behavior: "instant"});
    updateHandoff();
  }

  function scrollToSlide(index) {
    const {offset, introTravel, slideTravel} = scrollGeometry();
    scrollImmediately(window.scrollY - offset + introTravel + (index + 0.15) * slideTravel);
  }

  function jumpToFeatured() {
    scrollToSlide(0);
    featured.querySelector("[data-feature-next]").focus({preventScroll: true});
  }

  function followServicesHash() {
    if (!motion.matches) return;
    if (window.location.hash === "#featured-services") window.requestAnimationFrame(jumpToFeatured);
    if (window.location.hash === "#pre-services") {
      window.requestAnimationFrame(() => scrollImmediately(window.scrollY - scrollGeometry().offset));
    }
  }

  jump.addEventListener("click", (event) => {
    if (!motion.matches) return;
    event.preventDefault();
    window.history.replaceState(null, "", "#featured-services");
    jumpToFeatured();
  });

  motion.addEventListener("change", syncMotion);
  window.addEventListener("scroll", scheduleHandoff, {passive: true});
  window.addEventListener("resize", () => {
    measurePlaceholder();
    scheduleHandoff();
  });
  window.addEventListener("pageshow", ({persisted}) => {
    if (!persisted) followServicesHash();
    scheduleHandoff();
  });
  window.addEventListener("hashchange", followServicesHash);
  new ResizeObserver(measurePlaceholder).observe(intro);
  syncMotion();
  followServicesHash();
})();
