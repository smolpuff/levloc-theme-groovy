(() => {
  const listing = document.querySelector("#stories");
  if (listing) {
    const search = document.querySelector('main input[type="search"]');
    const picker = document.querySelector("[data-category-filter]");
    const summary = picker.querySelector("summary");
    const label = picker.querySelector("[data-category-label]");
    const options = [...picker.querySelectorAll("button")];
    const clear = document.querySelector("[data-clear]");
    const empty = document.querySelector("[data-empty]");
    const normalize = value => value.toLowerCase().replace(/[’']/g, "");
    const stories = [...listing.querySelectorAll("[data-story]")].map(story => ({
      story, text: normalize(story.textContent + " " + story.dataset.search)
    }));
    const url = new URL(window.location.href);
    const initial = url.searchParams.get("category");
    let selected = options.find(option => option.value === initial) || options[0];
    search.value = url.searchParams.get("q") || "";

    function filter() {
      label.textContent = selected.querySelector("span").textContent;
      options.forEach(option => option.setAttribute("aria-pressed", option === selected));
      const words = normalize(search.value.trim()).split(/\s+/);
      let count = 0;
      for (const {story, text} of stories) {
        const match = (!selected.value || story.dataset.story === selected.value) && words.every(word => text.includes(word));
        story.hidden = !match;
        story.toggleAttribute("data-lead", match && count === 0);
        if (match) count++;
      }
      listing.toggleAttribute("data-pair", count === 2);
      empty.hidden = count !== 0;
      clear.hidden = !count || (!search.value && !selected.value);
      document.querySelector("[data-count]").textContent = count + (count === 1 ? " article" : " articles");
    }
    function update() {
      filter();
      for (const [key, value] of [["category", selected.value], ["q", search.value.trim()]]) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      window.history.replaceState(window.history.state, "", url.href);
    }
    function reset() {
      search.value = "";
      selected = options[0];
      update();
      search.focus();
    }
    function closeMenu() {
      picker.open = false;
      summary.focus({preventScroll: true});
    }
    options.forEach(option => option.addEventListener("click", () => {
      selected = option;
      update();
      closeMenu();
    }));
    picker.addEventListener("keydown", event => {
      if (event.key === "Escape") return closeMenu();
      if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      picker.open = true;
      const i = options.indexOf(event.target);
      const step = event.key === "ArrowDown" ? 1 : -1;
      let next = i < 0 ? options.indexOf(selected) : (i + step + options.length) % options.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = options.length - 1;
      options[next].focus();
    });
    function dismiss(event) {
      if (picker.open && !picker.contains(event.target)) picker.open = false;
    }
    document.addEventListener("click", dismiss);
    document.addEventListener("focusin", dismiss);
    search.addEventListener("input", update);
    empty.querySelector("button").addEventListener("click", reset);
    clear.addEventListener("click", reset);
    filter();
    return;
  }

  const nav = document.querySelector(".journal-nav");
  if (!nav) return;
  const links = [...nav.querySelectorAll("a")];
  const picker = nav.querySelector("[data-toc]");
  const summary = picker.querySelector("summary");
  const label = picker.querySelector("[data-toc-label]");
  const options = [...picker.querySelectorAll("button")];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  let current = -1;
  function trackSection() {
    const line = Math.max(165, innerHeight * .28);
    let index = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) index = i;
    });
    if (current === index) return;
    current = index;
    links.forEach((link, i) => {
      if (i === index) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    label.textContent = options[index].textContent;
    options.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  }
  options.forEach((button, i) => button.addEventListener("click", () => {
    picker.open = false;
    const target = sections[i];
    if (location.hash === links[i].hash) target.scrollIntoView();
    else location.hash = target.id;
    target.focus({preventScroll: true});
  }));
  picker.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      picker.open = false;
      summary.focus({preventScroll: true});
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      picker.open = true;
      const i = options.indexOf(event.target);
      const step = event.key === "ArrowDown" ? 1 : -1;
      options[i < 0 ? current : (i + step + options.length) % options.length].focus();
    }
  });
  function dismissToc(event) {
    if (picker.open && !picker.contains(event.target)) picker.open = false;
  }
  document.addEventListener("click", dismissToc);
  document.addEventListener("focusin", dismissToc);
  window.addEventListener("scroll", trackSection, {passive: true});
  window.addEventListener("resize", trackSection);
  window.addEventListener("pageshow", trackSection);
  trackSection();

  const url = location.href.split("#")[0];
  const title = document.querySelector("main h1").textContent.trim();
  const encoded = encodeURIComponent(url);
  const status = document.querySelector(".journal-share [role=status]");
  document.querySelector("[data-facebook]").href = "https://www.facebook.com/sharer/sharer.php?u=" + encoded;
  document.querySelector("[data-x]").href = "https://twitter.com/intent/tweet?url=" + encoded + "&text=" + encodeURIComponent(title);
  document.querySelector("[data-copy]").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = "Link copied";
    } catch {
      status.textContent = url;
    }
  });
  const share = document.querySelector("[data-share]");
  if (navigator.share) {
    share.hidden = false;
    share.addEventListener("click", async () => {
      try {
        await navigator.share({title, url});
      } catch (error) {
        if (error.name !== "AbortError") status.textContent = "Try copying the link instead.";
      }
    });
  }
})();
