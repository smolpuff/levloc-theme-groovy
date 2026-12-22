(() => {
  const form = document.querySelector("#contactForm form");
  const ready = document.querySelector("#contactForm [data-ready]");
  const {guest, studio, topic, message} = form.elements;

  function showStudio() {
    for (const panel of document.querySelectorAll("[data-studio]")) {
      panel.hidden = panel.dataset.studio !== (studio.value || form.dataset.main);
    }
  }

  const params = new URLSearchParams(location.search);
  const requested = params.get("studio");
  if (params.get("topic") === "appointment") topic.value = "Appointment request";
  if ([...studio.options].some(option => option.value === requested)) studio.value = requested;
  studio.addEventListener("change", showStudio);
  showStudio();

  // Keep the original fields as the source for submission and URL presets.
  const pickers = [...form.querySelectorAll(".contact-picker")];
  for (const picker of pickers) {
    const select = picker.previousElementSibling;
    const summary = picker.querySelector("summary");
    const menu = picker.querySelector(".menu");
    function close() {
      picker.open = false;
      summary.focus({preventScroll: true});
    }
    const buttons = [...select.options].map(option => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = option.textContent;
      button.addEventListener("click", () => {
        select.value = option.value;
        select.dispatchEvent(new Event("change", {bubbles: true}));
        close();
      });
      item.append(button);
      menu.append(item);
      return button;
    });
    function sync() {
      summary.querySelector("span").textContent = select.options[select.selectedIndex]?.textContent || "";
      buttons.forEach((button, index) => button.setAttribute("aria-pressed", String(index === select.selectedIndex)));
    }
    select.addEventListener("change", sync);
    picker.addEventListener("keydown", event => {
      if (event.key === "Escape" && picker.open) close();
    });
    sync();
  }
  function dismissPickers(event) {
    for (const picker of pickers) {
      if (picker.open && !picker.contains(event.target)) picker.open = false;
    }
  }
  document.addEventListener("click", dismissPickers);
  document.addEventListener("focusin", dismissPickers);
  form.toggleAttribute("data-pickers", true);

  function edit(field) {
    ready.hidden = true;
    form.style.visibility = "";
    form.inert = false;
    field.focus({preventScroll: true});
  }

  ready.querySelector("button").addEventListener("click", () => {
    edit(guest);
    guest.scrollIntoView({block: "center"});
  });
  for (const link of document.querySelectorAll('a[href="#contactForm"]')) {
    link.addEventListener("click", () => {
      topic.value = link.dataset.topic || "Service question";
      topic.dispatchEvent(new Event("change"));
      edit(guest);
    });
  }

  for (const field of [guest, message]) {
    field.addEventListener("input", () => field.setCustomValidity(""));
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    for (const field of [guest, message]) {
      if (!field.value.trim()) field.setCustomValidity("Please fill in this field.");
    }
    if (!form.reportValidity()) return;
    form.reset();
    for (const field of [studio, topic]) field.dispatchEvent(new Event("change"));
    // Reserve the form's height while the confirmation replaces it.
    form.style.visibility = "hidden";
    form.inert = true;
    ready.hidden = false;
    ready.querySelector("h2").focus({preventScroll: true});
    ready.scrollIntoView({block: "center"});
  });
})();
