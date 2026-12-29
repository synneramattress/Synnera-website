const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;' }[c]));
const tel = s => String(s || '').replace(/[^\d+]/g, '');
const cleanPath = location.pathname.replace(/\/+$/, '').replace(/\.html$/, '');
const pathParts = cleanPath.replace(/^\/+/, '').split('/');
const isBlogPost = pathParts[0] === 'blog' && !!pathParts[1];
const blogSlug = isBlogPost ? pathParts[1] : null;
const page = cleanPath.split('/').pop() || 'index';
const routes = { index: 'home', about: 'about', products: 'products', manufacturing: 'manufacturing', b2b: 'b2b', 'why-synnera': 'why', 'hotel-mattresses': 'hotel', gallery: 'gallery', contact: 'contact', blog: 'blog' };
const isProductPage = pathParts[0] === 'products' && !!pathParts[1];
const productSlugParam = isProductPage ? pathParts[1] : null;
const activePage = isBlogPost || page === 'blog' ? 'blog' : isProductPage ? 'products' : routes[page] || 'home';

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
        ${(d.products || []).filter(hasOwnPage).slice(0, 3).map(p => `<a href="${esc(productPath(p))}">${esc(p.title)}</a>`).join('')}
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

/* ---------- Product pages (#16) ---------- */
// NOTE: slugify / EXTERNAL_PRODUCT_PAGES / productSlug are duplicated in prerender.js. Keep them in sync.
const slugify = s => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const productSlug = p => (p.slug ? slugify(p.slug) : slugify(p.title));
const EXTERNAL_PRODUCT_PAGES = { 'hotel-mattresses': '/hotel-mattresses' };
const productPath = p => p.pageUrl || EXTERNAL_PRODUCT_PAGES[productSlug(p)] || '/products/' + productSlug(p);
const hasOwnPage = p => productPath(p).indexOf('/products/') === 0;
const productH1 = p => p.title + ' from Synnera, Rajkot, Gujarat';

const PRODUCT_CONTENT = {
  'pocket-spring-mattresses': {
    about: [
      'A pocket spring mattress uses individually wrapped steel coils that move independently of each other. Because each coil responds on its own, the mattress follows the shape of the body more closely and limits how far movement travels across the bed.',
      'Synnera builds pocket spring mattresses in Rajkot with layered comfort materials above the spring unit. Firmness, layer combination and size can be discussed based on your requirement.'
    ],
    suits: ['Couples who want less disturbance from a partner moving', 'Sleepers who like a responsive, supportive feel', 'Bedrooms and guest rooms at home', 'Buyers comparing spring and foam options'],
    faqs: [
      { question: 'What is a pocket spring mattress?', answer: 'A pocket spring mattress contains many individually wrapped coils. Each coil compresses on its own, which helps the mattress adapt to the body and reduces motion transfer.' },
      { question: 'How is a pocket spring mattress different from a foam mattress?', answer: 'A pocket spring mattress gets its support from a coil unit with comfort layers on top, while a foam mattress is built from foam layers. Spring mattresses typically feel more responsive and allow more airflow, while foam mattresses typically feel softer and contour more.' },
      { question: 'Can I order pocket spring mattresses in bulk or under my own brand?', answer: 'Yes. Synnera handles bulk, OEM and private label enquiries. Share your quantity, sizes and construction preference through the contact form or WhatsApp.' }
    ]
  },
  'memory-foam-mattresses': {
    about: [
      'Memory foam is a viscoelastic foam that softens with body heat and pressure, then slowly returns to its shape. This lets the mattress contour around the body, which many people find relieves pressure at the shoulders and hips.',
      'Synnera manufactures memory foam mattresses in Rajkot. Foam density, layer thickness and size can be discussed based on your comfort preference and use.'
    ],
    suits: ['Side sleepers who like contouring comfort', 'People disturbed by a partner moving at night', 'Those who prefer a soft, cushioned feel', 'Everyday home use'],
    faqs: [
      { question: 'Do memory foam mattresses sleep hot?', answer: 'Traditional memory foam can retain more heat than spring or latex constructions. Layer design and cover fabric affect how warm a mattress feels, so mention your climate and preferences when you enquire.' },
      { question: 'Is memory foam good for back support?', answer: 'Memory foam can relieve pressure, and the support you feel also depends on foam density and the base layers beneath it. If you prefer firmer support, ask about our orthopedic mattresses.' },
      { question: 'Can I order memory foam mattresses in bulk?', answer: 'Yes. Synnera welcomes bulk, hotel and OEM enquiries. Share your quantity and sizes through the contact form or WhatsApp.' }
    ]
  },
  'orthopedic-mattresses': {
    about: [
      'Orthopedic mattresses are built to keep the body in a balanced, supported position, usually with a firmer or medium-firm feel. They are popular with people who want a supportive surface for the back.',
      'Mattress firmness is personal, and research suggests medium-firm often works well for back comfort. A mattress is not a medical treatment, so if you have a medical condition, check with your doctor.'
    ],
    suits: ['People who prefer firmer, supportive sleep surfaces', 'Back sleepers', 'Buyers looking for a back-friendly feel', 'Households with different sleeping positions'],
    faqs: [
      { question: 'Is an orthopedic mattress the same as a hard mattress?', answer: 'Not necessarily. Orthopedic mattresses focus on supportive alignment, and many are medium-firm rather than very hard. The right firmness depends on your body weight, sleeping position and comfort preference.' },
      { question: 'Can an orthopedic mattress cure back pain?', answer: 'No mattress is a medical treatment. A supportive mattress can improve comfort for many people, but persistent back pain should be checked by a doctor.' },
      { question: 'Do you supply orthopedic mattresses in bulk?', answer: 'Yes. Synnera handles bulk and private label enquiries. Share your quantity and requirements through the contact form or WhatsApp.' }
    ]
  },
  'natural-latex-mattresses': {
    about: [
      'Latex mattresses use latex foam, which is springy and resilient. Compared with memory foam, latex typically responds faster and feels more buoyant, and its open structure allows more airflow.',
      'Synnera offers natural latex mattress options from Rajkot. Discuss latex content, thickness and firmness when you enquire so we can suggest a suitable construction.'
    ],
    suits: ['Sleepers who want a responsive, buoyant feel', 'People who sleep warm', 'Buyers looking for a durable, resilient material', 'Those who find memory foam too slow or too warm'],
    faqs: [
      { question: 'How is latex different from memory foam?', answer: 'Latex feels springier and responds quickly when you move, while memory foam contours slowly and feels more cushioned. Latex generally allows more airflow than dense memory foam.' },
      { question: 'Are latex mattresses suitable for hot weather?', answer: 'The open structure of latex allows more airflow than dense memory foam, which many people find more comfortable in warm climates such as Gujarat.' },
      { question: 'Can I order latex mattresses to a specific size or firmness?', answer: 'Share your size, thickness and firmness preference through the contact form or WhatsApp, and Synnera will confirm what is possible.' }
    ]
  },
  'luxury-foam-mattresses': {
    about: [
      'Luxury foam mattresses combine several foam layers to create a soft, plush top comfort with supportive layers underneath. They suit people who like a cushioned, premium feel.',
      'Synnera manufactures luxury foam mattresses in Rajkot for homes. Layer combination, thickness and size can be discussed based on your requirement.'
    ],
    suits: ['People who like a soft, plush feel', 'Master bedrooms and guest rooms at home', 'Buyers who want a premium comfort layer', 'Everyday residential use'],
    faqs: [
      { question: 'What is the difference between luxury foam and memory foam?', answer: 'Luxury foam mattresses use a stack of comfort foams for a soft, plush feel. Memory foam is one specific type of foam that contours slowly to the body. A mattress can use both, so tell us the feel you prefer.' },
      { question: 'Will a soft mattress support my back?', answer: 'Support depends on the layers under the soft top. If you prefer firmer support, ask about our orthopedic or pocket spring mattresses.' },
      { question: 'Can I order luxury foam mattresses in bulk?', answer: 'Yes. Synnera welcomes bulk and OEM enquiries. Share your quantity and sizes through the contact form or WhatsApp.' }
    ]
  },
  'sleep-accessories': {
    about: [
      'The right pillow, mattress protector and cover help a mattress stay comfortable and clean for longer. Synnera offers sleep accessories to complement its mattress range.',
      'Ask for accessories when you enquire about a mattress, so they can be included in the same quotation.'
    ],
    suits: ['Buyers who want to protect a new mattress', 'Customers who want matching pillows and covers', 'Hotels and guest houses ordering bedding together', 'Anyone upgrading their sleep setup'],
    faqs: [
      { question: 'Why use a mattress protector?', answer: 'A protector helps guard the mattress against spills, dust and everyday wear, and it is much easier to wash than the mattress itself.' },
      { question: 'Can I order accessories together with a mattress?', answer: 'Yes. Mention the pillows, covers or protectors you need when you enquire and Synnera will include them in the discussion.' }
    ]
  }
};

function productContent(p) {
  const base = PRODUCT_CONTENT[productSlug(p)] || {};
  const features = (p.features || []).map(f => f.feature || f);
  const about = p.details ? String(p.details).split(/\n\s*\n/).map(s => s.trim()).filter(Boolean) : (base.about || [p.description]);
  const faqs = (p.faqs && p.faqs.length) ? p.faqs : (base.faqs || [
    { question: 'Can I order ' + p.title.toLowerCase() + ' in bulk?', answer: 'Yes. Synnera welcomes bulk and OEM enquiries. Share your quantity and requirements through the contact form or WhatsApp.' }
  ]);
  return { about, suits: base.suits || features, faqs, features };
}

function productSchema(d, p) {
  const url = SITE_ORIGIN + productPath(p);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': url + '#product',
    url,
    name: p.title,
    description: p.description,
    category: p.category,
    image: absUrl(p.image),
    brand: { '@type': 'Brand', name: 'Synnera' },
    manufacturer: { '@id': ORG_ID }
  };
}

function productBreadcrumb(p) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN + '/' },
      { '@type': 'ListItem', position: 2, name: 'Products', item: SITE_ORIGIN + '/products' },
      { '@type': 'ListItem', position: 3, name: p.title, item: SITE_ORIGIN + productPath(p) }
    ]
  };
}

// Product media box: swipe, thumbnails, full screen with zoom (up to 10 photos + 3 videos)
function productMedia(p, alt) {
  const ok = x => typeof x === 'string' && /^(https:\/\/|\/?assets\/)/.test(x.trim());
  const photos = [p.image].concat((p.gallery || []).map(g => (g && g.image) || g)).filter(ok).slice(0, 10);
  const items = photos.map(src => ({ src })).concat([p.video1, p.video2, p.video3].filter(ok).map(src => ({ src, video: true })));
  const thumb = src => src.includes('ik.imagekit.io') && !src.includes('?') ? src + '?tr=w-150,h-150' : src;
  const slides = items.map((m, i) => `<div class="media-slide">${m.video ? `<video src="${esc(m.src)}" controls playsinline preload="metadata"></video>` : `<img src="${esc(m.src)}" alt="${esc(alt)}" data-zoom="${i}"${i ? ' loading="lazy"' : ''}>`}</div>`).join('');
  const thumbs = items.length > 1 ? `<div class="media-thumbs">${items.map((m, i) => `<button type="button" data-media="${i}" aria-label="${m.video ? 'Video' : 'Photo'} ${i + 1}"${i ? '' : ' class="active"'}>${m.video ? '▶' : `<img src="${esc(thumb(m.src))}" alt="" loading="lazy">`}</button>`).join('')}</div>` : '';
  return `<div class="product-media"><div class="media-stage">${slides}</div>${thumbs}</div>`;
}

function openViewer(box, start) {
  const items = [...box.querySelectorAll('.media-slide > *')].map(el => ({ src: el.getAttribute('src'), video: el.tagName === 'VIDEO' }));
  box.querySelectorAll('video').forEach(v => v.pause());
  const view = document.createElement('div');
  view.className = 'viewer';
  view.innerHTML = '<div class="viewer-stage"></div><button type="button" class="viewer-close" aria-label="Close">✕</button><button type="button" class="viewer-prev" aria-label="Previous">‹</button><button type="button" class="viewer-next" aria-label="Next">›</button><div class="viewer-count notranslate"></div>';
  document.body.appendChild(view);
  document.body.style.overflow = 'hidden';
  const stage = view.firstChild;
  let index = start, el, scale = 1, x = 0, y = 0, lastTap = 0, gap = 0, down = null, pinched = false;
  const points = new Map();
  const apply = () => {
    const maxX = stage.clientWidth * (scale - 1) / 2, maxY = stage.clientHeight * (scale - 1) / 2;
    x = Math.max(-maxX, Math.min(maxX, x)); y = Math.max(-maxY, Math.min(maxY, y));
    el.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
  };
  const show = i => {
    index = (i + items.length) % items.length;
    const m = items[index];
    el = document.createElement(m.video ? 'video' : 'img');
    el.src = m.src; el.draggable = false;
    if (m.video) { el.controls = true; el.playsInline = true; }
    stage.replaceChildren(el);
    scale = 1; x = 0; y = 0;
    view.querySelector('.viewer-count').textContent = `${index + 1} / ${items.length}`;
  };
  const distance = () => { const [a, b] = [...points.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  stage.onpointerdown = e => {
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (points.size === 1) { down = { x: e.clientX, y: e.clientY }; pinched = false; }
    if (points.size === 2) { gap = distance(); pinched = true; }
  };
  stage.onpointermove = e => {
    const old = points.get(e.pointerId);
    if (!old) return;
    points.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (items[index].video) return;
    if (points.size === 2) { const now = distance(); scale = Math.max(1, Math.min(4, scale * now / (gap || now))); gap = now; apply(); }
    else if (scale > 1) { x += e.clientX - old.x; y += e.clientY - old.y; apply(); }
  };
  stage.onpointerup = e => {
    points.delete(e.pointerId);
    if (points.size || pinched || !down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (scale === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return show(index + (dx < 0 ? 1 : -1));
    if (items[index].video || Math.hypot(dx, dy) > 10) return;
    if (Date.now() - lastTap < 300) { scale = scale > 1 ? 1 : 2.5; x = 0; y = 0; apply(); lastTap = 0; }
    else lastTap = Date.now();
  };
  stage.onpointercancel = e => points.delete(e.pointerId);
  const close = () => { view.remove(); document.body.style.overflow = ''; window.removeEventListener('popstate', close); };
  history.pushState({ viewer: true }, '');
  window.addEventListener('popstate', close);
  view.querySelector('.viewer-close').onclick = () => history.back();
  view.querySelector('.viewer-prev').onclick = () => show(index - 1);
  view.querySelector('.viewer-next').onclick = () => show(index + 1);
  show(start);
}

document.addEventListener('click', e => {
  const zoom = e.target.closest('[data-zoom]');
  if (zoom) return openViewer(zoom.closest('.product-media'), Number(zoom.dataset.zoom));
  const btn = e.target.closest('[data-media]');
  if (!btn) return;
  const stage = btn.closest('.product-media').querySelector('.media-stage');
  stage.scrollTo({ left: stage.clientWidth * Number(btn.dataset.media), behavior: 'smooth' });
});
document.addEventListener('scroll', e => {
  const stage = e.target;
  if (!stage.classList || !stage.classList.contains('media-stage')) return;
  const i = Math.round(stage.scrollLeft / stage.clientWidth);
  stage.parentNode.querySelectorAll('[data-media]').forEach((b, n) => b.classList.toggle('active', n === i));
  stage.querySelectorAll('video').forEach(v => { if (v.parentNode !== stage.children[i]) v.pause(); });
}, true);

function renderProductDetail(d, p) {
  if (!p) {
    return `<main><section class="page-intro"><div class="container"><div class="section-head"><h1 class="page-title">Product not found</h1><p><a href="/products">See all Synnera mattresses</a></p></div></div></section></main>`;
  }
  const c = productContent(p);
  const alt = p.imageAlt || ('Synnera ' + p.title.charAt(0).toLowerCase() + p.title.slice(1) + ' – mattress manufacturer in Rajkot, Gujarat');
  const specs = (p.specs && p.specs.length)
    ? `<h2>Specifications</h2><table class="spec-table"><tbody>${p.specs.map(s => `<tr><th scope="row">${esc(s.label)}</th><td>${esc(s.value)}</td></tr>`).join('')}</tbody></table>` : '';
  const others = d.products.filter(x => productSlug(x) !== productSlug(p));
  return `<main>${pageIntro(p.category + ' range', productH1(p), p.description)}
  <section class="product-detail"><div class="container product-detail-grid">
    ${productMedia(p, alt)}
    <div>
      <h2>Key features</h2>
      <ul class="product-features">${c.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      ${specs}
      <div class="product-action"><a class="btn btn-whatsapp" href="${whatsappLink(p.title, d.brand.phone)}" rel="noopener noreferrer" target="_blank">💬 Enquire on WhatsApp</a><a class="btn btn-primary" href="/contact">Request a quote</a></div>
    </div>
  </div></section>
  <section class="product-about"><div class="container">
    <h2>About ${esc(p.title.toLowerCase())}</h2>
    ${c.about.map(t => `<p>${esc(t)}</p>`).join('')}
    <h3>Best suited for</h3>
    <ul class="check-list">${c.suits.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
  </div></section>
  <section class="product-about"><div class="container">
    <h2>Bulk, hotel and private label orders</h2>
    <p>Synnera Mattress LLP manufactures in Rajkot, Gujarat and supplies customers across India. We discuss <a href="/b2b">bulk and OEM or private label orders</a> and <a href="/hotel-mattresses">hotel mattress requirements</a> based on your quantity, sizes and construction preference. You can also see how we work on our <a href="/manufacturing">manufacturing page</a>.</p>
  </div></section>
  <section class="faq"><div class="container"><div>${heading('Questions', 'Questions about ' + p.title.toLowerCase())}</div><div class="faq-grid">${c.faqs.map(item => `<article class="faq-item"><details><summary>${esc(item.question)}</summary><p>${esc(item.answer)}</p></details></article>`).join('')}</div></div></section>
  <section class="product-about"><div class="container">
    <h2>Explore more Synnera mattresses</h2>
    <ul class="check-list related-list">${others.map(x => `<li><a href="${esc(productPath(x))}">${esc(x.title)}</a></li>`).join('')}<li><a href="/products">See all products</a></li></ul>
  </div></section></main>`;
}

function renderProducts(d) {
  const productCards = d.products.map(p => `<article class="product-card"><div class="product-image">${responsiveImg(p.image, p.imageAlt || ('Synnera ' + p.title.charAt(0).toLowerCase() + p.title.slice(1) + ' – mattress manufacturer in Rajkot, Gujarat'), { widths: [400, 640, 900], sizes: '(min-width: 1000px) 360px, (min-width: 640px) 50vw, 100vw' })}</div><div class="product-info"><span class="product-category">${esc(p.category)}</span><h3><a href="${esc(productPath(p))}">${esc(p.title)}</a></h3><p>${esc(p.description)}</p><ul class="product-features">${(p.features || []).map(feature => `<li>${esc(feature.feature || feature)}</li>`).join('')}</ul></div><div class="product-action"><a class="btn btn-secondary" href="${esc(productPath(p))}">View details</a><a class="btn btn-primary" href="${whatsappLink(p.title, d.brand.phone)}" rel="noopener noreferrer" target="_blank">Enquire now</a></div></article>`).join('');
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
        url: SITE_ORIGIN + productPath(p),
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

  if (isProductPage) {
    const product = d.products.find(x => hasOwnPage(x) && productSlug(x) === productSlugParam);
    content = renderProductDetail(d, product);
    if (product) {
      setJsonLd('ld-product', productSchema(d, product));
      setJsonLd('ld-breadcrumb', productBreadcrumb(product));
      setJsonLd('ld-faq', faqSchema(productContent(product).faqs));
    }
  } else if (isBlogPost || activePage === 'blog') {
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
  if (activePage === 'products' && !isProductPage && d.products && d.products.length) setJsonLd('ld-products', productsSchema(d));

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
        if (window.gtag) window.gtag('event', 'generate_lead', { form_name: 'contact', page_path: location.pathname });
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

/* ---------- English / Gujarati switch. Translations: content/gujarati.json ---------- */
(() => {
  let lang = 'en';
  try { lang = localStorage.getItem('lang') || 'en'; } catch {}
  if (typeof window === 'undefined' || !document.body || !document.createTreeWalker) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'lang-switch notranslate';
  button.textContent = lang === 'gu' ? 'English' : 'ગુજરાતી';
  button.onclick = () => {
    try { localStorage.setItem('lang', lang === 'gu' ? 'en' : 'gu'); } catch {}
    // Clear Google's translation cookie so English comes back
    ['', '; domain=.' + location.hostname.replace(/^www\./, '')].forEach(d => { document.cookie = 'googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT' + d; });
    location.reload();
  };
  document.body.appendChild(button);
  if (lang !== 'gu') return;
  // Full-page Gujarati: our own wording first, Google Translate for everything else
  document.cookie = 'googtrans=/en/gu; path=/';
  const loadGoogle = () => {
    const holder = document.createElement('div');
    holder.id = 'google_translate_element';
    holder.hidden = true;
    document.body.appendChild(holder);
    window.googleTranslateElementInit = () => new google.translate.TranslateElement({ pageLanguage: 'en', includedLanguages: 'gu', autoDisplay: false }, holder.id);
    const script = document.createElement('script');
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    document.body.appendChild(script);
  };
  fetch('/content/gujarati.json').then(r => r.json()).catch(() => ({})).then(words => {
    const translate = () => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const key = node.nodeValue.trim();
        let value = node.nodeValue;
        if (words[key]) value = value.replace(key, words[key]);
        if (!value.includes('@') && !value.includes('www.')) value = value.replace(/Synnera/g, 'સિનેરા');
        if (value !== node.nodeValue) node.nodeValue = value;
      }
    };
    translate();
    new MutationObserver(translate).observe(document.body, { childList: true, subtree: true });
    loadGoogle();
  });
})();
