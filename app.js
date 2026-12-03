const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;' }[c]));
const tel = s => String(s || '').replace(/[^\d+]/g, '');
const cleanPath = location.pathname.replace(/\/+$/, '').replace(/\.html$/, '');
const pathParts = cleanPath.replace(/^\/+/, '').split('/');
const isBlogPost = pathParts[0] === 'blog' && !!pathParts[1];
const blogSlug = isBlogPost ? pathParts[1] : null;
const page = cleanPath.split('/').pop() || 'index';
const routes = { index: 'home', about: 'about', products: 'products', manufacturing: 'manufacturing', b2b: 'b2b', 'why-synnera': 'why', 'hotel-mattresses': 'hotel', gallery: 'gallery', contact: 'contact', blog: 'blog' };
const activePage = isBlogPost || page === 'blog' ? 'blog' : routes[page] || 'home';

async function loadSite() {
  const response = await fetch('/content/site.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Unable to load site content');
  return response.json();
}

async function loadBlogPosts() {
  const response = await fetch('/content/blog/posts.json', { cache: 'no-store' });
  if (!response.ok) return [];
  const data = await response.json();
  return Array.isArray(data) ? data : (data.posts || []);
}

function formatDate(dateStr) {
  try {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch { return dateStr; }
}

const nav = current => `
<header class="nav"><div class="container nav-inner">
  <a class="brand-link" href="/" aria-label="Synnera home"><img class="logo" src="/assets/synnera-logo.svg" alt="Synnera Mattress LLP logo"></a>
  <button class="menu" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="site-navigation"><span></span><span></span><span></span></button>
  <nav class="nav-links" id="site-navigation" aria-label="Primary navigation">
    <a class="${current === 'home' ? 'active' : ''}" href="/">Home</a>
    <a class="${current === 'about' ? 'active' : ''}" href="/about">About</a>
    <a class="${current === 'products' ? 'active' : ''}" href="/products">Products</a>
    <a class="${current === 'hotel' ? 'active' : ''}" href="/hotel-mattresses">Hotel Mattresses</a>
    <a class="${current === 'manufacturing' ? 'active' : ''}" href="/manufacturing">Manufacturing</a>
    <a class="${current === 'gallery' ? 'active' : ''}" href="/gallery">Gallery</a>
    <a class="${current === 'b2b' ? 'active' : ''}" href="/b2b">B2B</a>
    <a class="${current === 'why' ? 'active' : ''}" href="/why-synnera">Why Synnera</a>
    <a class="${current === 'blog' ? 'active' : ''}" href="/blog">Blog</a>
    <a class="nav-cta ${current === 'contact' ? 'active' : ''}" href="/contact">Contact</a>
  </nav>
</div></header>`;

const SOCIAL_ICONS = {
  maps: '/assets/uploads/map.png',
  youtube: '/assets/uploads/youtube.png',
  instagram: '/assets/uploads/instagram.png',
  facebook: '/assets/uploads/communication.png',
  whatsapp: '/assets/uploads/whatsapp.png',
  x: '/assets/uploads/x.svg',
  website: '/assets/uploads/world-wide-web.png'
};

// Accept common alternative names typed in the CMS
const SOCIAL_ALIASES = { twitter: 'x', fb: 'facebook', google: 'maps', gbp: 'maps', map: 'maps', insta: 'instagram', web: 'website', globe: 'website' };

function footer(d) {
  const socialLinks = (d.footer.socialLinks || []).map(link => {
    const key = String(link.icon || '').trim().toLowerCase();
    const src = SOCIAL_ICONS[SOCIAL_ALIASES[key] || key];
    const inner = src
      ? `<img src="${src}" width="32" height="32" alt="" loading="lazy">`
      : `<span class="social-text">${esc(link.name)}</span>`;
    return `<a href="${esc(link.url)}" aria-label="${esc(link.name)}" rel="noopener noreferrer" target="_blank" title="${esc(link.name)}">${inner}</a>`;
  }).join('');

  const b = d.brand;
  const phoneDigits = String(b.phone || '').replace(/[^\d]/g, '');
  const telHref = phoneDigits ? '+' + (phoneDigits.startsWith('91') ? phoneDigits : '91' + phoneDigits) : '';
  const hours = b.hours || 'Mon–Tue, Thu–Sun 9 am – 6 pm (Wednesday closed)';

  return `<footer><div class="container">
    <div class="footer-grid">
      <div class="footer-col footer-about">
        <strong class="footer-brand">${esc(b.legalName || b.name)}</strong>
        <p>${esc(d.footer.note)}</p>
        <p>Pocket spring, memory foam, orthopedic, latex and hotel mattresses. OEM and private label manufacturing from Rajkot, Gujarat.</p>
      </div>
      <nav class="footer-col" aria-label="Products and services">
        <h3>Products</h3>
        <a href="/products">All Mattresses</a>
        <a href="/hotel-mattresses">Hotel Mattresses</a>
        <a href="/b2b">OEM &amp; Private Label</a>
        <a href="/manufacturing">Manufacturing</a>
      </nav>
      <nav class="footer-col" aria-label="Company">
        <h3>Company</h3>
        <a href="/about">About Synnera</a>
        <a href="/why-synnera">Why Synnera</a>
        <a href="/gallery">Gallery</a>
        <a href="/blog">Blog</a>
        <a href="/contact">Contact</a>
      </nav>
      <address class="footer-col footer-contact">
        <h3>Visit or call us</h3>
        <span>${esc(b.address)}</span>
        ${telHref ? `<a href="tel:${telHref}">${esc('+91 ' + phoneDigits.replace(/^91/, ''))}</a>` : ''}
        ${b.email ? `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}
        <span>${esc(hours)}</span>
      </address>
    </div>
    <div class="footer-bottom"><div>${esc(d.footer.copyright)}</div>${socialLinks ? `<div class="footer-socials">${socialLinks}</div>` : ''}</div>
  </div></footer>${floatingContact(d)}`;
}

/* #24 floating WhatsApp + Call buttons (shown on every page) */
function floatingContact(d) {
  const digits = String(d.brand.phone || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  const full = digits.startsWith('91') ? digits : '91' + digits;
  const msg = encodeURIComponent('Hello Synnera Mattress LLP, I would like to enquire about your mattresses. Please share details and pricing.');
  return `<div class="float-contact" aria-label="Quick contact">
    <a class="float-btn float-call" href="tel:+${full}" aria-label="Call Synnera"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="#fff" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z"/></svg></a>
    <a class="float-btn float-whatsapp" href="https://wa.me/${full}?text=${msg}" aria-label="Chat on WhatsApp" rel="noopener noreferrer" target="_blank"><img src="/assets/uploads/whatsapp.png" width="34" height="34" alt="" loading="lazy"></a>
  </div>`;
}

function heading(eyebrow, title, body = '') {
  return `<div class="section-head"><div class="eyebrow">${esc(eyebrow)}</div><h2>${esc(title)}</h2>${body ? `<p>${esc(body)}</p>` : ''}</div>`;
}

function pageIntro(eyebrow, title, body) {
  // The page title is the one H1 on each inner page (it was an H2 before, so inner pages had no H1).
  return `<section class="page-intro"><div class="container"><div class="section-head"><div class="eyebrow">${esc(eyebrow)}</div><h1 class="page-title">${esc(title)}</h1>${body ? `<p>${esc(body)}</p>` : ''}</div></div></section>`;
}

// Inserts or replaces a JSON-LD block so structured data always matches the CMS content.
function setJsonLd(id, data) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('script');
    el.type = 'application/ld+json';
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
}

function faqSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: (items || []).map(item => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer }
    }))
  };
}

/* #11 Image speed: responsive srcset for Unsplash/CDN-style URLs (plain src for local uploads) */
function setParam(url, key, value) {
  const re = new RegExp('([?&])' + key + '=[^&]*');
  return re.test(url) ? url.replace(re, '$1' + key + '=' + value) : url + (url.indexOf('?') > -1 ? '&' : '?') + key + '=' + value;
}

function responsiveImg(url, alt, opts) {
  const o = opts || {};
  const widths = o.widths || [480, 800, 1200];
  const sizes = o.sizes || '100vw';
  const loading = o.priority ? '' : ' loading="lazy" decoding="async"';
  const priority = o.priority ? ' fetchpriority="high"' : '';
  const cls = o.className ? ` class="${o.className}"` : '';
  const isCdn = url && String(url).indexOf('https://images.unsplash.com/') === 0;
  if (!isCdn) return `<img${cls} src="${esc(url)}" alt="${esc(alt)}"${loading}${priority}>`;
  const make = w => setParam(setParam(setParam(url, 'w', w), 'q', 72), 'auto', 'format');
  const srcset = widths.map(w => `${make(w)} ${w}w`).join(', ');
  const src = make(widths[Math.floor(widths.length / 2)]);
  return `<img${cls} src="${esc(src)}" srcset="${esc(srcset)}" sizes="${esc(sizes)}" alt="${esc(alt)}"${loading}${priority}>`;
}

function whatsappLink(productName, phone) {
  const whatsappPhone = phone.replace(/[^\d]/g, '');
  const normalizedPhone = whatsappPhone.startsWith('91') ? whatsappPhone : '91' + whatsappPhone;
  const message = `Hello Synnera Mattress LLP, I am interested in your ${productName} for a bulk order. Please share the available specifications, suitable options, wholesale quotation, minimum order quantity and pricing details.`;
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${normalizedPhone}?text=${encodedMessage}`;
}

function renderHome(d) {
  return `<main><section class="hero"><div class="container hero-grid"><div><div class="eyebrow">${esc(d.home.eyebrow)}</div><h1>${esc(d.home.headline)}</h1><h2>${esc(d.home.subheadline)}</h2><p>${esc(d.home.body)}</p><div class="hero-cta"><a class="btn btn-primary" href="/products">${esc(d.home.ctaPrimary)}</a><a class="btn btn-secondary" href="/contact">${esc(d.home.ctaSecondary)}</a></div></div><div class="hero-visual">${responsiveImg(d.home.heroImage, d.home.heroImageAlt || (d.home.headline + ' – Synnera Mattress LLP'), { widths: [480, 800, 1100, 1500], sizes: '(min-width: 861px) 540px, 100vw', priority: true })}</div></div></section></main>`;
}

function renderAbout(d) {
  return `<main>${pageIntro(d.about.eyebrow, d.about.title, d.about.body)}<section class="about"><div class="container about-grid"><div class="about-photo">${responsiveImg(d.about.image, d.about.imageAlt || 'Synnera Mattress LLP – mattress manufacturing company in Rajkot, Gujarat', { widths: [480, 800, 1100], sizes: '(min-width: 861px) 540px, 100vw' })}</div><div>${d.about.stats ? `<div class="stats-grid">${d.about.stats.map(stat => `<div class="stat"><div class="stat-value">${esc(stat.value)}</div><div class="stat-label">${esc(stat.label)}</div></div>`).join('')}</div>` : ''}</div></div></section></main>`;
}

function renderProducts(d) {
  const productCards = d.products.map(p => `<article class="product-card"><div class="product-image">${responsiveImg(p.image, p.imageAlt || ('Synnera ' + p.title.charAt(0).toLowerCase() + p.title.slice(1) + ' – mattress manufacturer in Rajkot, Gujarat'), { widths: [400, 640, 900], sizes: '(min-width: 1000px) 360px, (min-width: 640px) 50vw, 100vw' })}</div><div class="product-info"><span class="product-category">${esc(p.category)}</span><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><ul class="product-features">${(p.features || []).map(feature => `<li>${esc(feature.feature || feature)}</li>`).join('')}</ul></div><div class="product-action"><a class="btn btn-primary" href="${whatsappLink(p.title, d.brand.phone)}" rel="noopener noreferrer" target="_blank">Enquire now</a></div></article>`).join('');
  return `<main>${pageIntro(d.productsIntro.eyebrow, d.productsIntro.title, d.productsIntro.body)}<section class="products"><div class="container"><div class="product-grid">${productCards}</div></div></section></main>`;
}

function renderManufacturing(d) {
  return `<main>${pageIntro(d.manufacturing.eyebrow, d.manufacturing.title, d.manufacturing.body)}<section class="manufacturing"><div class="container manufacturing-grid"><div>${heading(d.manufacturing.eyebrow, d.manufacturing.title)}</div><div class="manufacturing-photo">${responsiveImg(d.manufacturing.image, d.manufacturing.imageAlt || 'Mattress manufacturing process at Synnera, Rajkot, Gujarat', { widths: [480, 800, 1100], sizes: '(min-width: 861px) 540px, 100vw' })}</div></div><div class="container"><div class="steps-grid">${(d.manufacturing.steps || []).map(step => `<div class="step"><div class="step-number">${esc(step.number)}</div><h3>${esc(step.title)}</h3><p>${esc(step.text)}</p></div>`).join('')}</div></div></section></main>`;
}

function renderB2b(d) {
  return `<main>${pageIntro(d.capabilities.eyebrow, d.capabilities.title, d.capabilities.body)}<section class="capabilities"><div class="container cap-grid"><div>${heading(d.capabilities.eyebrow, d.capabilities.title)}</div><div><ul class="cap-list">${(d.capabilities.items || []).map(item => `<li>${esc(item.capability || item)}</li>`).join('')}</ul></div></div></section></main>`;
}

function renderHotel(d) {
  const hotelFaq = d.hotelFaq || { items: [] };
  const faqHtml = hotelFaq.items.length > 0 ? `<section class="faq"><div class="container"><div>${heading(hotelFaq.eyebrow, hotelFaq.title)}</div><div class="faq-grid">${hotelFaq.items.map((item) => `<article class="faq-item"><details><summary>${esc(item.question)}</summary><p>${esc(item.answer)}</p></details></article>`).join('')}</div></div></section>` : '';
  return `<main>${pageIntro(d.hotelIntro.eyebrow, d.hotelIntro.title, d.hotelIntro.body)}<section class="hotel-content"><div class="container"><div class="hotel-grid"><div><h2>Hotel & Hospitality Solutions</h2><p>${esc(d.hotelContent.description)}</p><ul class="cap-list">${(d.hotelContent.applications || []).map(item => `<li>${esc(item.application || item)}</li>`).join('')}</ul></div><div class="contact-box"><h3>${esc(d.hotelContent.enquireText || 'Need a custom hotel mattress solution?')}</h3><div class="contact-actions"><a class="btn btn-whatsapp" href="${whatsappLink('Hotel Mattress', d.brand.phone)}" rel="noopener noreferrer" target="_blank">WhatsApp us</a><a class="btn btn-primary" href="/contact">Get a quote</a></div></div></div></div></section>${faqHtml}</main>`;
}

const YT_ID = /^[\w-]{11}$/;

function renderGallery(d) {
  const g = d.gallery || {};
  const videos = (g.videos || []).filter(v => YT_ID.test(v.youtubeId || ''));
  const photos = (g.photos || []).filter(p => p.image);

  const videoCards = videos.map(v => `<article class="video-card">
      <div class="video-frame">
        <button class="video-facade" type="button" data-video-id="${esc(v.youtubeId)}" data-title="${esc(v.title)}" aria-label="Play video: ${esc(v.title)}">
          <img src="https://i.ytimg.com/vi/${esc(v.youtubeId)}/hqdefault.jpg" alt="${esc(v.title)} – video thumbnail" width="480" height="360" loading="lazy">
          <span class="video-play" aria-hidden="true"></span>
        </button>
      </div>
      <div class="video-info">
        <h3>${esc(v.title)}</h3>
        <p>${esc(v.description || '')}</p>
        <a class="video-link" href="https://www.youtube.com/watch?v=${esc(v.youtubeId)}" rel="noopener noreferrer" target="_blank">Watch on YouTube →</a>
      </div>
    </article>`).join('');

  const photoCards = photos.map((p, i) => `<figure class="photo-card">
      <button class="photo-open" type="button" data-index="${i}" aria-label="Open photo: ${esc(p.alt || p.caption || 'Synnera factory photo')}">
        ${responsiveImg(p.image, p.alt || p.caption || 'Synnera mattress factory in Rajkot, Gujarat', { widths: [320, 560, 800], sizes: '(min-width: 1000px) 270px, (min-width: 520px) 45vw, 100vw' })}
      </button>
      ${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}
    </figure>`).join('');

  return `<main>${pageIntro(g.eyebrow || 'Gallery', g.title || 'Synnera factory gallery', g.body)}
    ${videoCards ? `<section class="gallery-videos"><div class="container"><div class="section-head">${`<h2>${esc(g.videosTitle || 'Videos')}</h2>`}${g.videosIntro ? `<p>${esc(g.videosIntro)}</p>` : ''}</div><div class="video-grid">${videoCards}</div></div></section>` : ''}
    ${photoCards ? `<section class="gallery-photos"><div class="container"><div class="section-head"><h2>${esc(g.photosTitle || 'Factory photos')}</h2>${g.photosIntro ? `<p>${esc(g.photosIntro)}</p>` : ''}</div><div class="photo-grid">${photoCards}</div></div></section>` : ''}
    <section class="gallery-cta"><div class="container"><div class="contact-box"><h2>${esc(g.ctaTitle || 'Planning a bulk, hotel or private-label order?')}</h2><p>${esc(g.ctaBody || 'Talk to Synnera about specifications, quantities and delivery across India.')}</p><div class="contact-actions"><a class="btn btn-whatsapp" href="${whatsappLink('Mattress', d.brand.phone)}" rel="noopener noreferrer" target="_blank">WhatsApp us</a><a class="btn btn-primary" href="/contact">Contact Synnera</a><a class="btn btn-secondary" href="/manufacturing">See our manufacturing process</a></div></div></div></section>
  </main>`;
}

function gallerySchema(d) {
  const g = d.gallery || {};
  const org = { '@id': 'https://www.synnera.com/#organization' };
  const videos = (g.videos || []).filter(v => YT_ID.test(v.youtubeId || '')).map(v => ({
    '@type': 'VideoObject',
    name: v.title,
    description: v.description || v.title,
    thumbnailUrl: [`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`],
    uploadDate: v.uploadDate,
    embedUrl: `https://www.youtube.com/embed/${v.youtubeId}`,
    publisher: org
  }));
  const abs = u => (/^https?:/.test(u) ? u : 'https://www.synnera.com' + (u.startsWith('/') ? '' : '/') + u);
  const photos = (g.photos || []).filter(p => p.image).map(p => ({
    '@type': 'ImageObject',
    contentUrl: abs(p.image),
    name: p.alt || p.caption,
    caption: p.caption || p.alt,
    creditText: 'Synnera Mattress LLP',
    creator: org
  }));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', '@id': 'https://www.synnera.com/gallery#page', url: 'https://www.synnera.com/gallery', name: g.title, description: g.body, isPartOf: { '@id': 'https://www.synnera.com/#organization' } },
      ...videos,
      ...photos
    ]
  };
}

const SITE_ORIGIN = 'https://www.synnera.com';
const ORG_ID = SITE_ORIGIN + '/#organization';
const absUrl = u => (u && u.startsWith('/') ? SITE_ORIGIN + u : u);

function articleSchema(post) {
  const url = `${SITE_ORIGIN}/blog/${post.slug}`;
  const org = { '@type': 'Organization', '@id': ORG_ID, name: 'Synnera Mattress LLP', url: SITE_ORIGIN + '/' };
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.modified || post.date,
    inLanguage: 'en-IN',
    author: org,
    publisher: { ...org, logo: { '@type': 'ImageObject', url: SITE_ORIGIN + '/assets/synnera-logo.png', width: 1536, height: 380 } },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    image: [SITE_ORIGIN + '/assets/og-image.jpg']
  };
}

function productsSchema(d) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Synnera mattress range',
    itemListElement: d.products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Product',
        name: p.title,
        description: p.description,
        category: p.category,
        image: absUrl(p.image),
        brand: { '@type': 'Brand', name: 'Synnera' },
        manufacturer: { '@id': ORG_ID }
      }
    }))
  };
}

function setupGallery(d) {
  document.querySelectorAll('.video-facade').forEach(button => {
    button.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(button.dataset.videoId)}?autoplay=1&rel=0`;
      iframe.title = button.dataset.title;
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      button.replaceWith(iframe);
    });
  });

  const photos = ((d.gallery || {}).photos || []).filter(p => p.image);
  document.querySelectorAll('.photo-open').forEach(button => {
    button.addEventListener('click', () => {
      const p = photos[Number(button.dataset.index)];
      if (!p) return;
      const box = document.createElement('div');
      box.className = 'lightbox';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', p.alt || p.caption || 'Photo');
      box.innerHTML = `<button class="lightbox-close" type="button" aria-label="Close photo">×</button><figure><img src="${esc(p.image)}" alt="${esc(p.alt || p.caption || 'Synnera factory photo')}">${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}</figure>`;
      const close = () => { box.remove(); document.removeEventListener('keydown', onKey); button.focus(); };
      const onKey = e => { if (e.key === 'Escape') close(); };
      box.addEventListener('click', e => { if (e.target === box || e.target.closest('.lightbox-close')) close(); });
      document.addEventListener('keydown', onKey);
      document.body.appendChild(box);
      box.querySelector('.lightbox-close').focus();
    });
  });
}

function renderWhy(d) {
  return `<main>${pageIntro(d.why.eyebrow, d.why.title)}<section class="why"><div class="container"><div class="why-grid">${d.why.items.map((x, i) => `<article class="why-card"><div class="why-icon">${i + 1}</div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></article>`).join('')}</div></div></section></main>`;
}

function renderContact(d) {
  return `<main>${pageIntro(d.contact.eyebrow, d.contact.title, d.contact.body)}<section class="contact"><div class="container contact-grid"><div><div class="eyebrow">${esc(d.contact.eyebrow)}</div><h2>${esc(d.contact.formTitle)}</h2><form class="contact-form" name="contact" method="POST" action="/thank-you" data-netlify="true" netlify-honeypot="bot-field" data-success="${esc(d.contact.successMessage || 'Thank you. Your enquiry has been received.')}"><input type="hidden" name="form-name" value="contact"><p hidden><label>Do not fill this in: <input name="bot-field" tabindex="-1" autocomplete="off"></label></p><div class="form-group"><label for="name">Name</label><input id="name" type="text" name="name" autocomplete="name" required></div><div class="form-group"><label for="email">Email</label><input id="email" type="email" name="email" autocomplete="email" required></div><div class="form-group"><label for="phone">Phone / WhatsApp (optional)</label><input id="phone" type="tel" name="phone" autocomplete="tel"></div><div class="form-group"><label for="message">Message</label><textarea id="message" name="message" required></textarea></div><button class="btn btn-primary" type="submit">Send enquiry</button><p class="form-status" role="status" aria-live="polite"></p></form></div><div class="contact-card"><p><strong>Email:</strong> <a href="mailto:${esc(d.brand.email)}">${esc(d.brand.email)}</a></p><p><strong>Phone:</strong> <a href="tel:${esc(tel(d.brand.phone))}">${esc(d.brand.phone)}</a></p><p><strong>Address:</strong> ${esc(d.brand.address)}</p></div></div></section></main>`;
}

function renderFaq(d) {
  return `<section class="faq"><div class="container"><div>${heading(d.faq.eyebrow, d.faq.title)}</div><div class="faq-grid">${d.faq.items.map((item) => `<article class="faq-item"><details><summary>${esc(item.question)}</summary><p>${esc(item.answer)}</p></details></article>`).join('')}</div></div></section>`;
}

function renderBlogList(d, posts) {
  const cards = posts.map(post => `
    <article class="blog-card">
      <div class="blog-card-meta">
        <span class="blog-category">${esc(post.category || 'Mattress Guide')}</span>
        <span class="blog-date">${esc(formatDate(post.date))}</span>
        <span class="blog-read">${esc(post.readTime || '')}</span>
      </div>
      <h2 class="blog-card-title"><a href="/blog/${esc(post.slug)}">${esc(post.title)}</a></h2>
      <p class="blog-card-desc">${esc(post.description)}</p>
      <a class="blog-read-more" href="/blog/${esc(post.slug)}">Read article →</a>
    </article>
  `).join('');
  return `<main>
    ${pageIntro('Synnera Blog', 'Mattress Guides & Sleep Insights', 'Expert articles on orthopedic mattresses, back support, hotel bedding, materials and how to choose the right mattress in India.')}
    <section class="blog-list"><div class="container"><div class="blog-grid">${cards || '<p>No posts published yet.</p>'}</div></div></section>
  </main>`;
}

function renderBlogPost(d, post, allPosts) {
  if (!post) {
    return `<main><section class="page-intro"><div class="container"><div class="section-head"><h1>Article not found</h1><p><a href="/blog">Return to Blog</a></p></div></div></section></main>`;
  }
  return `<main>
    <article class="blog-post">
      <div class="container blog-post-container">
        <header class="blog-post-header">
          <div class="blog-post-meta">
            <a href="/blog" class="blog-back">← All articles</a>
            <span class="blog-category">${esc(post.category || 'Mattress Guide')}</span>
            <span class="blog-date">${esc(formatDate(post.date))}</span>
            <span class="blog-read">${esc(post.readTime || '')}</span>
          </div>
          <h1>${esc(post.title)}</h1>
          <p class="blog-post-desc">${esc(post.description)}</p>
        </header>
        <div class="blog-post-content">${post.content}</div>
        <footer class="blog-post-footer">
          <div class="blog-author">
            <strong>Written by ${esc(post.author || 'Synnera Mattress LLP')}</strong>
            <p>Synnera Mattress LLP is a mattress manufacturer based in Rajkot, Gujarat, India, specialising in orthopedic, pocket spring, memory foam and hotel mattresses.</p>
          </div>
          <div class="blog-related">
            <h2>Explore Synnera mattresses</h2>
            <ul>
              <li><a href="/products">Pocket spring, memory foam and orthopedic mattresses</a></li>
              <li><a href="/hotel-mattresses">Hotel and hospitality mattresses</a></li>
              <li><a href="/b2b">OEM and private label mattress manufacturing</a></li>
              <li><a href="/manufacturing">Our Rajkot mattress factory</a></li>
            </ul>
            ${(allPosts || []).filter(p => p.slug !== post.slug).length ? `<h2>More from the Synnera blog</h2><ul>${(allPosts || []).filter(p => p.slug !== post.slug).slice(0, 3).map(p => `<li><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></li>`).join('')}</ul>` : ''}
          </div>
          <div class="blog-cta-bottom">
            <a class="btn btn-whatsapp" href="${whatsappLink('Orthopedic Mattress', d.brand.phone)}" rel="noopener noreferrer" target="_blank">💬 Enquire on WhatsApp</a>
            <a class="btn btn-primary" href="/contact">Contact Us</a>
            <a class="btn btn-secondary" href="/blog">More Articles</a>
          </div>
        </footer>
      </div>
    </article>
  </main>`;
}

async function render(d) {
  document.documentElement.style.setProperty('--purple', d.brand.primaryColor || '#330066');
  document.documentElement.style.setProperty('--gold', d.brand.secondaryColor || '#F4A126');
  let content = '';

  if (isBlogPost || activePage === 'blog') {
    const posts = await loadBlogPosts();
    if (isBlogPost) {
      const post = posts.find(p => p.slug === blogSlug);
      content = renderBlogPost(d, post, posts);
      if (post) setJsonLd('ld-article', articleSchema(post));
    } else {
      content = renderBlogList(d, posts);
    }
  } else {
    const renderer = { home: renderHome, about: renderAbout, products: renderProducts, manufacturing: renderManufacturing, b2b: renderB2b, hotel: renderHotel, gallery: renderGallery, why: renderWhy, contact: renderContact };
    content = renderer[activePage] ? renderer[activePage](d) : renderHome(d);
  }

  const faqHtml = activePage === 'home' && d.faq ? renderFaq(d) : '';
  document.getElementById('app').innerHTML = nav(activePage) + content + faqHtml + footer(d);

  // Structured data generated from the same CMS content that is shown on the page.
  if (activePage === 'home' && d.faq && d.faq.items) setJsonLd('ld-faq', faqSchema(d.faq.items));
  if (activePage === 'hotel' && d.hotelFaq && d.hotelFaq.items && d.hotelFaq.items.length) setJsonLd('ld-faq', faqSchema(d.hotelFaq.items));
  if (activePage === 'gallery') { setJsonLd('ld-gallery', gallerySchema(d)); setupGallery(d); }
  if (activePage === 'products' && d.products && d.products.length) setJsonLd('ld-products', productsSchema(d));

  const contactForm = document.querySelector('.contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async event => {
      event.preventDefault();
      const status = contactForm.querySelector('.form-status');
      const button = contactForm.querySelector('button[type="submit"]');
      button.disabled = true;
      status.textContent = 'Sending...';
      try {
        const body = new URLSearchParams(new FormData(contactForm)).toString();
        const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        contactForm.reset();
        status.textContent = contactForm.dataset.success;
        status.style.color = '#1a7f37';
      } catch (err) {
        status.textContent = 'Sorry, we could not send your enquiry. Please call or WhatsApp us, or email us directly.';
        status.style.color = '#b42318';
      } finally {
        button.disabled = false;
      }
    });
  }

  const menu = document.querySelector('.menu');
  const links = document.querySelector('.nav-links');
  if (menu && links) {
    menu.addEventListener('click', () => {
      const open = links.classList.toggle('mobile-open');
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    links.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      links.classList.remove('mobile-open');
      menu.classList.remove('is-open');
      menu.setAttribute('aria-expanded', 'false');
    }));
  }

  document.querySelectorAll('.faq-question').forEach(button => {
    button.addEventListener('click', () => {
      const answerId = button.getAttribute('aria-controls');
      const answer = document.getElementById(answerId);
      const isExpanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!isExpanded));
      answer.hidden = isExpanded;
    });
  });
}

loadSite().then(render).catch(err => {
  document.getElementById('app').innerHTML = '<div class="error"><h1>Synnera</h1><p>The website content could not be loaded. Please check that <code>content/site.json</code> exists.</p></div>';
  console.error(err);
});
