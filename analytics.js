/* Synnera analytics: Google Analytics 4 + optional Microsoft Clarity, with a cookie-consent notice.
 * - GA4 loads in Google "Consent Mode": no analytics cookies until the visitor clicks Accept.
 * - Clarity (heatmaps/recordings) only loads after Accept, and only if CLARITY_ID is filled in below.
 * - Tracks WhatsApp, call and email clicks, and contact-form enquiries (event: generate_lead).
 */
(function () {
  var GA_ID = 'G-2CCVWSLV86';
  var CLARITY_ID = 'zn97ekoh4o'; // Microsoft Clarity Project ID (loads only after a visitor accepts cookies)
  var KEY = 'synnera-consent';

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;

  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } }

  var saved = stored();
  gtag('consent', 'default', {
    analytics_storage: saved === 'granted' ? 'granted' : 'denied',
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    wait_for_update: 500
  });
  gtag('js', new Date());
  gtag('config', GA_ID);

  var ga = document.createElement('script');
  ga.async = true;
  ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(ga);

  function loadClarity() {
    if (!CLARITY_ID || window.clarity) return;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CLARITY_ID);
  }

  function grant() {
    gtag('consent', 'update', { analytics_storage: 'granted' });
    loadClarity();
  }

  function showBanner() {
    var bar = document.createElement('div');
    bar.className = 'consent-banner';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', 'Cookie notice');
    bar.innerHTML = '<p>We use cookies for analytics to understand how visitors use this website and improve it. You can accept or decline.</p>' +
      '<div class="consent-actions"><button type="button" class="btn btn-primary" data-consent="granted">Accept</button>' +
      '<button type="button" class="btn btn-secondary" data-consent="denied">Decline</button></div>';
    bar.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-consent]') : null;
      if (!b) return;
      var v = b.getAttribute('data-consent');
      store(v);
      if (v === 'granted') grant();
      bar.parentNode && bar.parentNode.removeChild(bar);
    });
    document.body.appendChild(bar);
  }

  if (saved === 'granted') loadClarity();
  if (!saved) {
    if (document.body) showBanner(); else document.addEventListener('DOMContentLoaded', showBanner);
  }

  // Click tracking (delegated, so it keeps working after the page re-renders)
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var where = location.pathname;
    if (href.indexOf('wa.me/') > -1) gtag('event', 'whatsapp_click', { page_path: where });
    else if (href.indexOf('tel:') === 0) gtag('event', 'call_click', { page_path: where });
    else if (href.indexOf('mailto:') === 0) gtag('event', 'email_click', { page_path: where });
  });
})();
