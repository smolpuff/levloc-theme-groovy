# Caez Studio theme

The editable site uses **Nunjucks HTML templates and JSON data**. Running **`npm run build`** creates **flat HTML files in `dist/`**, one per page, with the shared header, footer and page content already rendered.

For a static site or CMS integration, copy the entire `dist/` folder. The built pages run without Node.js, Nunjucks or the source JSON files. Keep `assets/` and `src/` alongside the HTML so styles, images, fonts and JavaScript load correctly.

## Build the flat files

Use Node.js 22.12 or newer and npm. From the project root, run

```sh
npm ci
npm run build
```

Open the built site locally with `npm run preview` at [127.0.0.1:4173](http://127.0.0.1:4173/).

Git ignores `dist/`, `node_modules/` and the compiled `assets/header.css`. After cloning, run the commands above to recreate the output. Each build overwrites generated files. If you plan to edit the flat HTML directly, copy the output to your integration project first.

## Edit the templates

Run `npm run dev` to start Vite and the Tailwind CSS watcher at [127.0.0.1:3000](http://127.0.0.1:3000/). Open pages directly, such as [About](http://127.0.0.1:3000/about.html) or [Choosing loc size](http://127.0.0.1:3000/choosing-loc-size.html). Page selection requires no query parameters.

Each root HTML file has a matching JSON file in `data/`. For example, editing `data/about.json` changes the team profiles and process steps. The layout lives in `about.html` and `includes/about/`. Rebuild to write the changes to `dist/about.html`.

| What to change | Where to edit |
| --- | --- |
| Page structure and section order | Root `*.html` files |
| Page metadata and structured content | `data/<page-name>.json` |
| Shared header, footer and booking dialog | `includes/header.html`, `includes/footer.html`, `includes/components/booking.html` |
| Navigation, service URLs, shared phone and email | `chrome` in `data/index.json` |
| Homepage copy and sections | `includes/home/` and `data/index.json` |
| Service listings and detail layouts | `includes/service-detail/` and the matching service JSON |
| Studio directory and individual studios | `includes/locations/`, `includes/location/`, `data/locations.json`, `data/location*.json` |
| Journal, articles and author profiles | `includes/blog/` and the matching page JSON |
| Tailwind and DaisyUI styles | `src/header.css` and utility classes in the templates |
| Browser interactions | `src/*.js` |
| Images, icons and fonts | `assets/` |

Some copy is written directly in the templates. If a string is absent from the page JSON, check the corresponding section in `includes/`.

## Integration notes

- **CMS integration** — Use the HTML in `dist/` as a reference for the rendered markup. Preserve IDs and `data-*` attributes when splitting pages into CMS components. The scripts use them for navigation, forms, carousels and scroll effects.
- **Forms** — The contact form displays a local confirmation. The booking dialog stops before creating an appointment. Connect both to live services before launch.
- **Locations** — ZIP lookup uses the external endpoint configured in `data/locations.json`. Search filters and contact form presets can use query parameters on their own pages.
- **Occasions** — Photoshoots, Celebrations and Group bookings currently reuse Weddings, Formal events and Graduations respectively. To give each one a dedicated page, add its HTML and matching JSON, then update its URL in `data/index.json`.
- **Build code** — `scripts/templates.mjs` loads the JSON and shared data. `scripts/build.mjs` renders the HTML and copies the assets and browser scripts. Add any new browser script to its copy list.
