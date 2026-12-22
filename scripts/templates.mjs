import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nunjucks from 'nunjucks';

export const root = fileURLToPath(new URL('../', import.meta.url));
const templates = new nunjucks.Environment(
  new nunjucks.FileSystemLoader(path.join(root, 'includes'), { noCache: true }),
  { autoescape: true, throwOnUndefined: true },
);

export function pageFiles() {
  return readdirSync(root).filter((name) => name.endsWith('.html'));
}

// Each HTML page owns data/<same-name>.json. Read fresh on every render for live editing.
export function pageData(filename) {
  if (path.basename(filename) !== filename || !filename.endsWith('.html')) {
    throw new Error(`Expected a root HTML page: ${filename}`);
  }
  return JSON.parse(readFileSync(path.join(root, 'data', filename.replace(/\.html$/, '.json')), 'utf8'));
}

function authorProfile(slug) {
  const {author, links} = pageData(slug + '.html');
  const member = pageData('about.html').professionals.members.find(person => person.name === author);
  if (!member) throw new Error('Missing studio profile for ' + slug);
  return {...member, links, url: './' + slug + '.html'};
}

function journalEntry(file, page) {
  const {article, meta} = page;
  const dateLabel = new Date(article.date).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  });
  return {...article, dateLabel, summary: meta.description, url: './' + file};
}

// Consolidate equal consecutive hours, including closures spanning the weekend.
function weeklyHours(days) {
  const groups = [];
  for (const { day, time } of days) {
    const previous = groups.at(-1);
    if (previous && previous.time === time) previous.last = day;
    else groups.push({ first: day, last: day, time });
  }
  if (groups.length > 1 && groups[0].time === groups.at(-1).time) {
    const first = groups.shift();
    groups.at(-1).last = first.last;
  }
  return groups.map(({ first, last, time }) => ({
    days: first === last ? first : first + '–' + last, time
  }));
}

export function renderPage(filename, source) {
  const page = pageData(filename);
  if (page.location) page.location.visit.schedule = weeklyHours(page.location.visit.hours);
  const isHome = filename === 'index.html';
  const locations = pageFiles().flatMap(file => {
    const { location, chrome } = pageData(file);
    return location ? [{ ...location, hours: chrome.hours, url: './' + file }] : [];
  }).sort((a, b) => a.name.localeCompare(b.name));
  const home = isHome ? page : pageData('index.html');
  // The demo keeps all labels and cycles through three detail layouts per menu.
  const navigation = home.chrome;
  for (const menu of [navigation.services, navigation.occasions]) {
    menu.forEach((item, index) => {
      item.url = './' + menu[index % 3].slug + '.html';
    });
  }
  const services = page.catalog ? navigation[page.catalog].map(item => ({
    ...pageData(page.catalog === 'services' ? item.slug + '.html' : path.basename(item.url)).service,
    ...item
  })) : [];
  const serviceUrls = Object.fromEntries(navigation.services.map(item => [item.slug, item.url]));
  const booking = {
    service: page.article?.service || [...navigation.services, ...navigation.occasions].find(item => filename === item.slug + '.html')?.slug || '',
    studio: page.location?.id || '',
    stylists: pageData('about.html').professionals.members
  };
  const authorSlug = page.article?.author || (page.view === 'author' && path.basename(filename, '.html'));
  const author = authorSlug && authorProfile(authorSlug);
  const posts = isHome || page.view === 'index' || page.view === 'author' ? pageFiles().flatMap(file => {
    const entry = pageData(file);
    if (page.view === 'author' && entry.article?.author !== authorSlug) return [];
    return entry.article ? [journalEntry(file, entry)] : [];
  }).sort((a, b) => b.date.localeCompare(a.date)) : [];
  const categories = [...new Set(posts.map(post => post.category))];
  const post = page.article && journalEntry(filename, page);
  return templates.renderString(source, { booking, posts, post, author, categories, page, isHome, services, locations, navigation, serviceUrls, footerCta: home.cta });
}
