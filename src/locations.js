// Filter existing HTML cards; ZIP codes resolve to origins, then every studio is tested against the radius.
(() => {
  const form = document.getElementById('locationSearch');
  const input = document.getElementById('locationQuery');
  const radii = form.elements.namedItem('radius');
  const results = document.getElementById('locationResults');
  const cards = [...results.querySelectorAll('[data-location-card]')];
  const count = document.getElementById('locationCount');
  const empty = document.getElementById('locationEmpty');
  const notice = document.getElementById('finderNotice');
  const locate = document.getElementById('locateStudios');
  const submit = document.getElementById('searchStudios');
  const locateLabelNode = locate.querySelector('[data-locate-label]');
  const locateLabel = locateLabelNode.textContent.trim();
  const radiusOptions = [...radii].map((option) => Number(option.value));
  const messages = JSON.parse(form.dataset.messages);
  const cache = new Map(Object.entries(JSON.parse(form.dataset.zipOrigins)));
  let origin = null,
    request = 0,
    controller;
  const message = (key, values = {}) => messages[key].replace(/\{(\w+)\}/g, (_, key) => values[key] ?? '');
  const normalize = (value) =>
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const zipCode = () => input.value.trim().match(/^(\d{5})(?:-\d{4})?$/)?.[1];
  const radians = (value) => (value * Math.PI) / 180;
  const validPoint = (point) =>
    point &&
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.latitude) <= 90 &&
    Math.abs(point.longitude) <= 180;
  function distance(card) {
    const point = { latitude: Number(card.dataset.latitude), longitude: Number(card.dataset.longitude) };
    if (!validPoint(point)) return Infinity;
    const a =
      Math.sin(radians(point.latitude - origin.latitude) / 2) ** 2 +
      Math.cos(radians(origin.latitude)) *
        Math.cos(radians(point.latitude)) *
        Math.sin(radians(point.longitude - origin.longitude) / 2) ** 2;
    return 2 * 3958.8 * Math.asin(Math.sqrt(Math.min(1, a)));
  }
  function radius() {
    const value = Number(radii.value);
    return Number.isFinite(value) && radiusOptions.includes(value) ? value : null;
  }
  function render() {
    const limit = radius();
    const query = input.value.trim();
    const terms = normalize(query).split(' ').filter(Boolean);
    const ordered = origin ? [...cards].sort((a, b) => distance(a) - distance(b)) : cards;
    let visible = 0;
    ordered.forEach((card) => {
      const miles = origin ? distance(card) : Infinity;
      const matches = origin
        ? limit !== null && miles <= limit
        : /^\d/.test(query)
          ? true
          : terms.every((term) => normalize(card.dataset.locationSearch).includes(term));
      card.hidden = !matches;
      if (matches) visible++;
      const label = card.querySelector('[data-location-distance]');
      label.hidden = !origin || !Number.isFinite(miles);
      label.textContent =
        origin && Number.isFinite(miles) ? message('distance', { distance: miles.toFixed(1) }) : '';
      results.append(card);
    });
    empty.hidden = visible !== 0;
    count.textContent = message(origin ? 'countRadius' : 'count', {
      count: visible,
      studios: messages[visible === 1 ? 'studio' : 'studios'],
      radius: limit ?? '',
    });
    if (origin)
      notice.textContent = message(origin.zip ? 'zipSuccess' : 'geoSuccess', {
        zip: origin.zip,
        radius: limit ?? '',
      });
    if (limit === null) notice.textContent = messages.radiusInvalid;
  }
  function cancel() {
    request++;
    controller?.abort();
    controller = null;
    submit.disabled = false;
    locate.disabled = false;
    locate.removeAttribute('aria-busy');
    locateLabelNode.textContent = locateLabel;
    form.removeAttribute('aria-busy');
  }
  function edit() {
    cancel();
    origin = null;
    const zip = zipCode();
    if (zip && cache.has(zip)) origin = { ...cache.get(zip), zip };
    render();
    if (!origin) notice.textContent = /^\d/.test(input.value.trim()) ? messages.zipPrompt : messages.initial;
  }
  async function search() {
    cancel();
    const zip = zipCode();
    origin = null;
    if (radius() === null) {
      render();
      return;
    }
    if (!zip) {
      render();
      notice.textContent = /^\d/.test(input.value.trim()) ? messages.invalidZip : messages.initial;
      return;
    }
    if (cache.has(zip)) {
      origin = { ...cache.get(zip), zip };
      render();
      return;
    }
    const token = request;
    const lookupController = new AbortController();
    controller = lookupController;
    const timeout = setTimeout(() => lookupController.abort(), 10000);
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    notice.textContent = message('loading', { zip });
    try {
      const response = await fetch(form.dataset.zipLookup + encodeURIComponent(zip), {
        signal: lookupController.signal,
        credentials: 'omit',
      });
      if (token !== request) return;
      if (response.status === 404) {
        render();
        notice.textContent = messages.notFound;
        return;
      }
      if (!response.ok) throw new Error('ZIP lookup failed');
      const data = await response.json();
      if (token !== request) return;
      const place = data.places?.[0];
      const point = { latitude: Number(place?.latitude), longitude: Number(place?.longitude) };
      if (
        !place ||
        !String(place.latitude ?? '').trim() ||
        !String(place.longitude ?? '').trim() ||
        !validPoint(point)
      )
        throw new Error('Invalid ZIP coordinates');
      cache.set(zip, point);
      origin = { ...point, zip };
      render();
    } catch {
      if (token === request) {
        render();
        notice.textContent = messages.lookupFailed;
      }
    } finally {
      clearTimeout(timeout);
      if (token === request) {
        submit.disabled = false;
        form.removeAttribute('aria-busy');
      }
    }
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    search();
  });
  input.addEventListener('input', edit);
  radii.forEach((radio) => radio.addEventListener('change', render));
  document.getElementById('clearLocationSearch').addEventListener('click', () => {
    cancel();
    input.value = '';
    origin = null;
    render();
    notice.textContent = messages.initial;
    input.focus();
  });
  locate.addEventListener('click', () => {
    cancel();
    if (radius() === null) {
      notice.textContent = messages.radiusInvalid;
      return;
    }
    if (!navigator.geolocation) {
      notice.textContent = messages.geoUnavailable;
      return;
    }
    const token = request;
    locate.disabled = true;
    locate.setAttribute('aria-busy', 'true');
    locateLabelNode.textContent = messages.geoLoading;
    notice.textContent = messages.geoWaiting;
    navigator.geolocation.getCurrentPosition(
      (result) => {
        if (token !== request) return;
        const point = { latitude: result.coords.latitude, longitude: result.coords.longitude };
        cancel();
        if (!validPoint(point)) {
          notice.textContent = messages.geoFailed;
          return;
        }
        input.value = '';
        origin = point;
        render();
      },
      (error) => {
        if (token !== request) return;
        cancel();
        notice.textContent = messages[error.code === 1 ? 'geoDenied' : 'geoFailed'];
      },
      { timeout: 10000, maximumAge: 300000 },
    );
  });
  const params = new URLSearchParams(window.location.search);
  input.value = params.get('q') || '';
  const requestedRadius = params.get('radius');
  if (radiusOptions.includes(Number(requestedRadius))) radii.value = requestedRadius;
  edit();
  if (zipCode() && !origin) search();
})();
