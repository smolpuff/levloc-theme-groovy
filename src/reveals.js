(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if ("IntersectionObserver" in window) {
    const booking = document.querySelector("[data-footer-booking]");
    if (booking) {
      const visibility = new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio >= .9) booking.setAttribute("data-in-view", "");
        else if (!entry.isIntersecting) booking.removeAttribute("data-in-view");
      }, {threshold: [0, .9]});
      visibility.observe(booking);
    }

    const items = [...document.querySelectorAll("[data-reveal]")];
    const shown = new WeakSet();
    // Interior pages also introduce the first viewport. The home hero has its own motion.
    const interior = document.querySelector("#home-hero") ? null : document.querySelector("main");

    function reveal(item) {
      item.removeAttribute("data-reveal-pending");
      shown.add(item);
      observer.unobserve(item);
    }

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) reveal(entry.target);
      }
    }, {rootMargin: "0px 0px -36px 0px", threshold: 0.08});

    function syncReveals() {
      observer.disconnect();
      for (const item of items) {
        if (reducedMotion.matches) {
          item.removeAttribute("data-reveal-pending");
        } else if (!shown.has(item) && item.getBoundingClientRect().top >= (interior?.contains(item) ? -1 : innerHeight)) {
          item.setAttribute("data-reveal-pending", "");
          observer.observe(item);
        } else {
          reveal(item);
        }
      }
    }

    document.addEventListener("focusin", ({target}) => {
      const item = target.closest("[data-reveal-pending]");
      if (item) reveal(item);
    });
    reducedMotion.addEventListener("change", syncReveals);
    syncReveals();
  }

})();

// Animate the complete bubble, never the height of the answer.
(() => {
  const rows = [...document.querySelectorAll("#questions details")];
  if (!rows.length) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const first = rows.find(row => row.open);
  let observer;

  function slideIn(row) {
    const bubble = row.querySelector("p");
    bubble.getAnimations().forEach(animation => animation.cancel());
    bubble.animate([
      {transform: "translateX(101%)"},
      {transform: "translateX(0)"}
    ], {duration: 590, easing: "cubic-bezier(.25,.55,.25,1)"});
  }

  function revealFirst() {
    if (!observer) return;
    observer.disconnect();
    observer = null;
    first.querySelector("p").style.removeProperty("visibility");
    if (!reduced.matches) slideIn(first);
  }

  // Observe the reserved answer space so the initial slide is in view.
  if (first && !reduced.matches && "IntersectionObserver" in window) {
    first.querySelector("p").style.visibility = "hidden";
    observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= .75) revealFirst();
    }, {threshold: .75});
    observer.observe(first.querySelector("div"));
    reduced.addEventListener("change", revealFirst, {once: true});
  }

  rows.forEach((row, index) => {
    row.querySelector("summary").addEventListener("click", event => {
      if (reduced.matches) return;
      event.preventDefault();
      if (row === first && observer) return revealFirst();

      const following = rows.slice(index + 1);
      const previous = following.map(item => item.getBoundingClientRect().top);
      row.open = !row.open;
      if (row.open) slideIn(row);

      // The layout updates immediately. Only later questions shift into place.
      following.forEach((item, i) => {
        item.getAnimations().forEach(animation => animation.cancel());
        const dy = previous[i] - item.getBoundingClientRect().top;
        item.animate([{transform: 'translateY(' + dy + 'px)'}, {transform: 'none'}],
          {duration: 230, easing: 'ease-out'});
      });
    });
  });
})();

// The artwork occupies the lower portion of its original SVG viewBox.
(() => {
  const mark = document.querySelector("[data-footer-wordmark]");
  if (!mark || !("IntersectionObserver" in window)) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const letters = [...mark.querySelectorAll("path")];
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .72) return;
    observer.disconnect();
    if (reduced.matches) return;
    letters.forEach((letter, index) => {
      letter.animate([
        {transform: "translateY(140px)", offset: 0},
        {transform: "translateY(-16px)", offset: .53},
        {transform: "translateY(6px)", offset: .74},
        {transform: "translateY(-2px)", offset: .89},
        {transform: "translateY(0)", offset: 1}
      ], {duration: 510, delay: index * 44, easing: "ease-out", fill: "backwards"});
    });
    mark.style.visibility = "";
  }, {threshold: .72});

  if (!reduced.matches) {
    mark.style.visibility = "hidden";
    observer.observe(mark);
    reduced.addEventListener("change", () => {
      observer.disconnect();
      mark.style.visibility = "";
      letters.forEach(letter => letter.getAnimations().forEach(animation => animation.cancel()));
    }, {once: true});
  }
})();
