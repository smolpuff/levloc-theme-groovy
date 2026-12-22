const header = document.querySelector("#site-header");
const shell = header.querySelector("#navigation-shell");
const mobileToggle = header.querySelector("#menu-toggle");
const mobileBack = header.querySelector("#nav-back");
const megaToggles = [...header.querySelectorAll("[data-mega-toggle]")];
const desktop = window.matchMedia("(min-width: 64rem)");
let openToggle = null;
let closeTimer;
function panelFor(toggle) {
  return document.getElementById(toggle.getAttribute("aria-controls"));
}

function updateBranch(toggle, open) {
  const panel = panelFor(toggle);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.parentElement.toggleAttribute("data-active", open);
  panel.toggleAttribute("data-open", open);
  panel.inert = !open;
}

function setBranch(nextToggle) {
  clearTimeout(closeTimer);
  if (openToggle === nextToggle) return;
  if (openToggle) updateBranch(openToggle, false);
  openToggle = nextToggle;
  if (openToggle) updateBranch(openToggle, true);
  const drilldown = !desktop.matches && openToggle !== null;
  shell.toggleAttribute("data-drilldown", drilldown);
  mobileBack.hidden = !drilldown;
}

function setMobileMenu(open) {
  header.toggleAttribute("data-mobile-open", open);
  mobileToggle.setAttribute("aria-expanded", String(open));
  mobileToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  shell.inert = !desktop.matches && !open;
  if (!open) setBranch(null);
}

function returnToMenu() {
  const previous = openToggle;
  setBranch(null);
  previous?.focus();
}

mobileToggle.addEventListener("click", () => {
  setMobileMenu(!header.hasAttribute("data-mobile-open"));
});

mobileBack.addEventListener("click", returnToMenu);

for (const toggle of megaToggles) {
  toggle.addEventListener("pointerenter", (event) => {
    if (!desktop.matches || event.pointerType !== "mouse") return;
    if (openToggle && panelFor(openToggle).contains(document.activeElement)) toggle.focus();
    setBranch(toggle);
  });

  toggle.addEventListener("click", ({ detail, pointerType }) => {
    if (desktop.matches) {
      const keyboardOrTouch = detail === 0 || pointerType !== "mouse";
      setBranch(openToggle === toggle && keyboardOrTouch ? null : toggle);
      return;
    }

    setBranch(toggle);
    mobileBack.focus();
  });
}

for (const link of header.querySelectorAll("#primary-links > li > a, #header-booking > a")) {
  if (link.hash && link.pathname === location.pathname) {
    link.addEventListener("click", () => setMobileMenu(false));
  }
  link.addEventListener("pointerenter", (event) => {
    if (desktop.matches && event.pointerType === "mouse" && openToggle &&
        !panelFor(openToggle).contains(document.activeElement)) setBranch(null);
  });
}

header.addEventListener("pointerenter", () => clearTimeout(closeTimer));
header.addEventListener("pointerleave", (event) => {
  if (!desktop.matches || event.pointerType !== "mouse") return;
  closeTimer = setTimeout(() => {
    if (openToggle && !panelFor(openToggle).contains(document.activeElement)) setBranch(null);
  }, 120);
});

desktop.addEventListener("change", ({ matches }) => {
  const focused = document.activeElement;
  if (!matches && shell.contains(focused)) mobileToggle.focus();
  if (matches && (focused === mobileToggle || shell.hasAttribute("data-drilldown"))) {
    (openToggle ?? megaToggles[0]).focus();
  }
  setMobileMenu(false);
});

document.addEventListener("click", ({ target }) => {
  if (!header.contains(target)) setMobileMenu(false);
});

document.addEventListener("focusin", ({ target }) => {
  if (!header.contains(target)) {
    setMobileMenu(false);
  } else if (desktop.matches && openToggle && !openToggle.parentElement.contains(target)) {
    setBranch(null);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;

  if (openToggle && desktop.matches) {
    if (openToggle.parentElement.contains(document.activeElement)) openToggle.focus();
    setBranch(null);
  } else if (openToggle) {
    returnToMenu();
  } else if (header.hasAttribute("data-mobile-open")) {
    mobileToggle.focus();
    setMobileMenu(false);
  } else {
    return;
  }
  event.preventDefault();
});

setMobileMenu(false);

// Sample routes use the same page shell while the real site is being planned.
const sample = document.querySelector("#sample-page");
const preview = new URLSearchParams(location.search).get("preview");
const serviceLink = sample && [...document.querySelectorAll("[data-service-route]")]
  .find(link => link.dataset.serviceRoute === preview || link.getAttribute("href") === "./" + preview + ".html");
if (sample && preview === "occasions") location.replace("./occasions.html");
if (sample && preview === "bridal") location.replace("./weddings.html");
if (sample && preview === "journal") location.replace("./blog.html");
if (sample && preview === "hair-services") location.replace("./hair-services.html" + location.hash);
if (serviceLink) location.replace(serviceLink.href + location.hash);
if (sample && location.search === "?preview=locations") location.replace("./locations.html");
const sampleLink = sample && [...document.querySelectorAll('a[href^="?preview="], a[href^="./index.html?preview="]')]
  .find((link) => link.search === window.location.search);

if (sampleLink) {
  const label = sampleLink.querySelector("h3") ?? sampleLink;
  const title = label.textContent.trim().replace(/\s*↗$/, "");
  const panel = sampleLink.closest(".mega-panel");
  const photo = panel?.querySelector("[data-featured] img");
  const copy = sampleLink.querySelector("p")?.textContent;
  const summary = sample.querySelector(".sample-summary");

  sample.querySelector("h1").textContent = title;
  document.querySelector("#home-hero").hidden = true;
  document.querySelector("#pre-services").hidden = true;
  document.querySelector("#home-after-services").hidden = true;
  sample.hidden = false;
  document.title = title + " | Caez Studio";
  summary.textContent = copy ?? "";
  summary.hidden = !copy;
  if (panel) {
    const category = sample.querySelector(".sample-category");
    category.textContent = panel.dataset.category;
    category.hidden = title.toLowerCase().includes(panel.dataset.category.toLowerCase());

    const samplePhoto = sample.querySelector(".sample-photo img");
    samplePhoto.src = photo.getAttribute("src");
    samplePhoto.width = photo.width;
    samplePhoto.height = photo.height;
  }
}

// The booking preview ends after the first step and never submits guest data.
const bookingDialog = document.querySelector("#booking");
const bookingForm = bookingDialog.querySelector("form");
const bookingNote = bookingForm.querySelector("[role=status]");

const bookingPickers = [...bookingForm.querySelectorAll("[data-field]")];
function syncBookingLabel(picker) {
  const option = picker.querySelector("input:checked");
  picker.querySelector("[data-chosen]").textContent = option?.nextElementSibling.textContent || "Choose a service";
}
for (const picker of bookingPickers) {
  const summary = picker.querySelector("summary");
  function closePicker() {
    picker.open = false;
    summary.focus({preventScroll: true});
  }
  picker.addEventListener("change", () => syncBookingLabel(picker));
  picker.addEventListener("click", event => {
    if (event.target.matches("input")) {
      syncBookingLabel(picker);
      closePicker();
    }
  });
  picker.addEventListener("keydown", event => {
    if (picker.open && (event.key === "Escape" || (event.key === "Enter" && event.target.matches("input")))) {
      event.preventDefault();
      closePicker();
    }
  });
}
bookingDialog.addEventListener("click", event => {
  for (const picker of bookingPickers) {
    if (!picker.contains(event.target)) picker.open = false;
  }
});

function openBooking(trigger) {
  if (bookingDialog.open) return;
  if (header.hasAttribute("data-mobile-open")) {
    setMobileMenu(false);
    mobileToggle.focus({preventScroll: true});
  }
  bookingForm.reset();
  bookingNote.hidden = true;
  const featured = trigger?.closest("#featured-services")?.querySelector('[data-feature-select][aria-pressed="true"]');
  const service = featured?.dataset.bookingService || bookingForm.dataset.service;
  for (const option of bookingForm.querySelectorAll('[name="service"]')) {
    option.checked = option.value === service;
  }
  for (const picker of bookingPickers) {
    picker.open = false;
    syncBookingLabel(picker);
  }
  const studio = trigger?.dataset.bookingStudio || bookingForm.dataset.studio;
  for (const option of bookingForm.querySelectorAll('[name="studio"]')) {
    option.checked = option.value === studio;
  }
  bookingDialog.showModal();
}

document.querySelectorAll('a[href="#booking"]').forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    openBooking(link);
  });
});
bookingForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!bookingForm.querySelector('[name="service"]:checked')) {
    const picker = bookingForm.querySelector('[data-field="service"]');
    picker.open = true;
    picker.querySelector("input").focus();
    return;
  }
  bookingNote.hidden = false;
});
bookingForm.addEventListener("change", () => { bookingNote.hidden = true; });
bookingDialog.querySelector("[data-close]").addEventListener("click", () => bookingDialog.close());
bookingDialog.addEventListener("click", event => {
  if (event.target === bookingDialog) bookingDialog.close();
});
if (preview === "booking" || location.hash === "#booking") {
  const url = new URL(location.href);
  url.searchParams.delete("preview");
  if (url.hash === "#booking") url.hash = "";
  history.replaceState(history.state, "", url);
  openBooking();
}

const phoneHeader = window.matchMedia("(width < 40rem)");
let lastScroll = Math.max(0, window.scrollY);
let scrollAnchor = lastScroll;
let scrollDirection = 0;
let frameRequested = false;

function updateScrollHeader() {
  frameRequested = false;
  const scroll = Math.max(0, window.scrollY);
  if (phoneHeader.matches) {
    header.style.removeProperty("--header-offset");
    header.removeAttribute("data-revealed");
    header.toggleAttribute("data-compact", scroll > 8);
    scrollAnchor = lastScroll = scroll;
    scrollDirection = 0;
    return;
  }
  const direction = Math.sign(scroll - lastScroll);
  if (direction && direction !== scrollDirection) {
    scrollDirection = direction;
    scrollAnchor = lastScroll;
  }

  if (scroll === 0) {
    header.removeAttribute("data-revealed");
  } else if (Math.abs(scroll - scrollAnchor) >= 8) {
    header.toggleAttribute("data-revealed", scrollDirection < 0);
  }

  const revealed = header.hasAttribute("data-revealed");
  const height = header.offsetHeight;
  header.style.setProperty("--header-offset", (revealed ? 0 : -Math.min(scroll, height)) + "px");
  header.toggleAttribute("data-compact", scroll >= height || revealed);
  lastScroll = scroll;
}

function scheduleScrollHeader() {
  if (frameRequested) return;
  frameRequested = true;
  window.requestAnimationFrame(updateScrollHeader);
}

window.addEventListener("scroll", scheduleScrollHeader, { passive: true });
window.addEventListener("resize", scheduleScrollHeader);
window.addEventListener("pageshow", scheduleScrollHeader);
header.addEventListener("focusin", scheduleScrollHeader);
updateScrollHeader();

const footerSelect = document.querySelector("#footer-select");
if (footerSelect) {
  const menu = footerSelect.querySelector(".menu");
  const summary = footerSelect.querySelector("summary");
  for (const section of document.querySelectorAll("#footer-links > div")) {
    const links = section.querySelectorAll("a");
    if (!links.length) continue;
    const title = document.createElement("li");
    title.className = "menu-title text-sm text-clay";
    title.textContent = section.querySelector("h3").textContent.trim();
    menu.append(title);
    for (const link of links) {
      const item = document.createElement("li");
      const action = link.cloneNode(false);
      action.classList.remove("hover:underline");
      action.textContent = link.closest("h3") ? "All services" : link.textContent.trim();
      item.append(action);
      menu.append(item);
    }
  }
  menu.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link) return;
    footerSelect.open = false;
    if (link.getAttribute("href") === "#booking") {
      event.preventDefault();
      summary.focus({preventScroll: true});
      openBooking(summary);
    }
  });
  footerSelect.addEventListener("keydown", event => {
    if (event.key === "Escape" && footerSelect.open) {
      footerSelect.open = false;
      summary.focus({preventScroll: true});
    }
  });
  function dismissFooterMenu(event) {
    if (footerSelect.open && !footerSelect.contains(event.target)) footerSelect.open = false;
  }
  document.addEventListener("click", dismissFooterMenu);
  document.addEventListener("focusin", dismissFooterMenu);
  footerSelect.toggleAttribute("data-ready", true);
}
