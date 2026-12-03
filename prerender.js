#!/usr/bin/env node
/**
 * Synnera prerender (build-time server-side rendering)
 * ----------------------------------------------------
 * Runs during the Netlify build (see netlify.toml). It executes the site's own
 * app.js against content/site.json and content/blog/posts.json, then writes the
 * finished HTML (header, H1, text, products, FAQ, footer, blog articles, JSON-LD)
 * straight into each page. Google, Bing and AI crawlers now receive real content
 * without having to run JavaScript.
 *
 * - No dependencies. Needs Node 18+ (Netlify default is fine).
 * - Source files in Git stay as small "shell" pages; only the deployed copy is filled in.
 * - Safe to run more than once (it replaces the previous output).
 * - Blog posts added in the CMS get their own blog/<slug>.html file automatically.
 *
 * Usage:   node prerender.js          (writes files in place)
 *          node prerender.js --dry    (only reports what it would do)
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const DRY = process.argv.includes('--dry');
const SITE = 'https://www.synnera.com';
// Pages that are not part of the site content (not prerendered, not in the sitemap)
const NON_PAGES = ['404.html', 'thank-you.html'];
const APP_SRC = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const escAttr = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Run app.js in a sandbox with a tiny fake browser and return { html, ld } */
async function renderRoute(urlPath) {
  let html = null;
  const ld = {}; // id -> element object created by setJsonLd
  const appEl = { set innerHTML(v) { html = v; }, get innerHTML() { return html || ''; } };

  const document = {
    documentElement: { style: { setProperty() {} } },
    head: { appendChild(el) { if (el && el.id) ld[el.id] = el; } },
    body: { appendChild() {} },
    getElementById(id) { return id === 'app' ? appEl : (ld[id] || null); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    createElement() { return {}; },
    addEventListener() {},
    removeEventListener() {}
  };

  const fetch = async url => {
    const file = path.join(ROOT, String(url).split('?')[0]);
    if (!fs.existsSync(file)) return { ok: false, json: async () => ({}) };
    const text = fs.readFileSync(file, 'utf8');
    return { ok: true, json: async () => JSON.parse(text) };
  };

  const sandbox = { document, location: { pathname: urlPath }, fetch, console, setTimeout, clearTimeout };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(APP_SRC, sandbox, { filename: 'app.js' });

  // app.js renders asynchronously; wait until it has written into #app (max ~5s)
  for (let i = 0; i < 500 && html === null; i++) await new Promise(r => setTimeout(r, 10));
  if (html === null) throw new Error('Timed out rendering ' + urlPath);
  if (html.includes('class="error"')) throw new Error('app.js could not load content for ' + urlPath);

  const ldOut = {};
  Object.keys(ld).forEach(id => { ldOut[id] = ld[id].textContent; });
  return { html, ld: ldOut };
}

/** Put rendered HTML into <div id="app"> and add/update JSON-LD scripts in <head> */
function inject(source, rendered) {
  const appRe = /<div id="app">[\s\S]*<\/div>(\s*)<script src="\/app\.js">/;
  if (!appRe.test(source)) return null;
  let out = source.replace(appRe, (m, ws) => '<div id="app">' + rendered.html + '</div>' + ws + '<script src="/app.js">');
  // Analytics (GA4 + cookie notice) on every page
  if (!out.includes('/analytics.js')) out = out.replace('<script src="/app.js"></script>', '<script src="/app.js"></script>\n  <script src="/analytics.js" defer></script>');

  // Preload the main (LCP) image so browsers start downloading it before app.js runs
  out = out.replace(/\s*<link rel="preload" as="image" id="lcp-preload"[^>]*>/, '');
  const lcp = rendered.html.match(/<img[^>]*fetchpriority="high"[^>]*>/);
  if (lcp) {
    const attr = n => ((lcp[0].match(new RegExp(' ' + n + '="([^"]*)"')) || [])[1]);
    const href = attr('src'), set = attr('srcset'), sz = attr('sizes');
    if (href) {
      const tag = '<link rel="preload" as="image" id="lcp-preload" href="' + href + '"' + (set ? ' imagesrcset="' + set + '"' : '') + (sz ? ' imagesizes="' + sz + '"' : '') + ' fetchpriority="high">';
      out = out.replace('</head>', () => '  ' + tag + '\n</head>');
    }
  }

  for (const [id, json] of Object.entries(rendered.ld)) {
    const tagRe = new RegExp('<script type="application/ld\\+json" id="' + id + '">[\\s\\S]*?</script>');
    const tag = '<script type="application/ld+json" id="' + id + '">' + json + '</script>';
    if (tagRe.test(out)) out = out.replace(tagRe, () => tag);
    else out = out.replace('</head>', () => '  ' + tag + '\n</head>');
  }
  return out;
}

/** Generic page shell: full <head> (title, description, canonical, social tags) + empty <div id="app"> */
function pageShell(o) {
  const title = escAttr(o.title);
  const desc = escAttr(o.description);
  const image = o.image || SITE + '/assets/og-image.jpg';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#330066">
  <title>${title}</title>
  <meta name="description" content="${desc}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${o.url}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${o.url}">
  <meta property="og:type" content="${o.type || 'website'}">
  <meta property="og:site_name" content="Synnera">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${desc}">
  <meta name="twitter:image" content="${image}">
  <link rel="icon" type="image/svg+xml" href="/assets/synnera-logo.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/styles.css">${o.extraHead || ''}
</head>
<body>
  <div id="app"></div>
  <script src="/app.js"></script>
</body>
</html>
`;
}

/** Page shell for a CMS blog post that has no blog/<slug>.html yet */
function blogShell(post, articleJson) {
  return pageShell({
    url: SITE + '/blog/' + post.slug,
    title: post.title + ' | Synnera',
    description: post.description,
    type: 'article',
    extraHead: '\n  <script type="application/ld+json" id="ld-article">' + (articleJson || '{}') + '</script>'
  });
}

// ---- Product pages (#16). slugify / EXTERNAL_PRODUCT_PAGES / productSlug must match app.js ----
const slugify = s => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const productSlug = pr => (pr.slug ? slugify(pr.slug) : slugify(pr.title));
const EXTERNAL_PRODUCT_PAGES = { 'hotel-mattresses': '/hotel-mattresses' };
const hasOwnPage = pr => !pr.pageUrl && !EXTERNAL_PRODUCT_PAGES[productSlug(pr)];

function trimDesc(s, max) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(' ')) + '…';
}

function productShell(pr) {
  const title = pr.metaTitle || (pr.title + ' in Rajkot, Gujarat | Synnera');
  const base = String(pr.description || '').trim();
  const desc = pr.metaDescription || trimDesc(base.length + 28 <= 155 ? base + ' Made in Rajkot by Synnera.' : base, 155);
  return pageShell({ url: SITE + '/products/' + productSlug(pr), title, description: desc });
}

function listHtmlFiles() {
  const files = [];
  fs.readdirSync(ROOT).forEach(f => {
    if (f.endsWith('.html') && !NON_PAGES.includes(f)) files.push(f);
  });
  const blogDir = path.join(ROOT, 'blog');
  if (fs.existsSync(blogDir)) fs.readdirSync(blogDir).forEach(f => { if (f.endsWith('.html')) files.push('blog/' + f); });
  const prodDir = path.join(ROOT, 'products');
  if (fs.existsSync(prodDir)) fs.readdirSync(prodDir).forEach(f => { if (f.endsWith('.html')) files.push('products/' + f); });
  return files;
}


/** Rebuild sitemap.xml from the real pages + blog posts (lastmod only where it is known) */
function writeSitemap(posts) {
  const dates = {};
  posts.forEach(p => { if (p.slug) dates['blog/' + p.slug + '.html'] = String(p.modified || p.date || '').slice(0, 10); });
  const rank = f => (f === 'index.html' ? 0 : f.startsWith('blog/') ? 3 : f === 'blog.html' ? 2.5 : f.startsWith('products/') ? 1.5 : 1);
  const pages = listHtmlFiles().sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const urls = pages.map(f => {
    const loc = f === 'index.html' ? SITE + '/' : SITE + '/' + f.replace(/\.html$/, '');
    const lm = /^\d{4}-\d{2}-\d{2}$/.test(dates[f] || '') ? '\n    <lastmod>' + dates[f] + '</lastmod>' : '';
    return '  <url>\n    <loc>' + loc + '</loc>' + lm + '\n  </url>';
  });
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n';
  if (!DRY) fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml);
  console.log((DRY ? '[dry] would write' : 'wrote') + ' sitemap.xml with ' + urls.length + ' URLs');
}

async function main() {
  const stats = { rendered: 0, created: 0, skipped: 0 };

  // 1) Create missing blog post pages (posts added via the CMS)
  let posts = [];
  try { const j = readJson('content/blog/posts.json'); posts = Array.isArray(j) ? j : (j.posts || []); } catch (e) { /* no blog */ }
  for (const post of posts) {
    if (!post.slug) continue;
    const rel = 'blog/' + post.slug + '.html';
    const full = path.join(ROOT, rel);
    if (fs.existsSync(full)) continue;
    const r = await renderRoute('/' + rel);
    if (!DRY) {
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, blogShell(post, r.ld['ld-article']));
    }
    console.log((DRY ? '[dry] would create ' : 'created   ') + rel);
    stats.created++;
  }

  // 1b) Create one page per product (from content/site.json) -> products/<slug>.html
  try {
    const site = readJson('content/site.json');
    const seen = new Set();
    for (const pr of (site.products || [])) {
      if (!pr.title || !hasOwnPage(pr)) continue;
      const slug = productSlug(pr);
      if (!slug || seen.has(slug)) { console.warn('skipped product (duplicate or empty slug): ' + pr.title); continue; }
      seen.add(slug);
      const rel = 'products/' + slug + '.html';
      const full = path.join(ROOT, rel);
      if (!DRY) { fs.mkdirSync(path.dirname(full), { recursive: true }); fs.writeFileSync(full, productShell(pr)); }
      console.log((DRY ? '[dry] would create ' : 'created   ') + rel);
      stats.created++;
    }
  } catch (e) { console.warn('Could not create product pages: ' + e.message); }

  // 2) Prerender every page
  for (const rel of listHtmlFiles()) {
    const full = path.join(ROOT, rel);
    const source = fs.readFileSync(full, 'utf8');
    if (!source.includes('<script src="/app.js">')) { stats.skipped++; continue; }
    const urlPath = rel === 'index.html' ? '/' : '/' + rel;
    const rendered = await renderRoute(urlPath);
    const out = inject(source, rendered);
    if (!out) { stats.skipped++; console.warn('skipped   ' + rel + ' (no <div id="app"> shell found)'); continue; }
    if (!DRY) fs.writeFileSync(full, out);
    const h1 = (rendered.html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
    console.log((DRY ? '[dry] ' : 'rendered  ') + rel.padEnd(52) + (h1 ? 'H1: ' + h1.replace(/<[^>]+>/g, '').slice(0, 60) : 'NO H1 FOUND'));
    stats.rendered++;
  }

  writeSitemap(posts);

  console.log(`\nPrerender done: ${stats.rendered} pages rendered, ${stats.created} new pages created (blog + products), ${stats.skipped} skipped.`);
}

main().catch(err => { console.error('Prerender failed:', err); process.exit(1); });
