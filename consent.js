// Consentement aux cookies (mesure d'audience Google et publications Instagram).
// A charger dans <head>, avant les scripts de mesure : rien ne démarre sans accord.
(function () {
  var KEY = 'lcs-consent-v1';
  var MAX_AGE = 182 * 24 * 60 * 60 * 1000; // choix conservé 6 mois

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  // Google Consent Mode v2 : tout refusé par défaut
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied'
  });

  function read() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && Date.now() - saved.date < MAX_AGE) return saved.choice;
    } catch (e) {}
    return null;
  }

  function write(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({ choice: choice, date: Date.now() })); } catch (e) {}
  }

  function grant() {
    window.consentGranted = true;
    gtag('consent', 'update', { analytics_storage: 'granted' });
  }

  function removeAnalyticsCookies() {
    var host = location.hostname;
    var domains = ['', host, '.' + host.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name.indexOf('_ga') !== 0) return;
      domains.forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  var choice = read();
  if (choice === 'granted') grant();

  function hideNotes() {
    document.querySelectorAll('.ig-consent-note').forEach(function (n) { n.hidden = true; });
  }

  var banner;
  function close() {
    if (banner) banner.remove();
    banner = null;
  }

  function accept() {
    write('granted');
    close();
    if (window.consentGranted) return;
    grant();
    hideNotes();
    if (window.loadGTM) window.loadGTM();
    if (window.loadGA) window.loadGA();
    document.dispatchEvent(new Event('consent-granted'));
  }

  function refuse() {
    var wasGranted = window.consentGranted;
    write('denied');
    close();
    if (!wasGranted) return;
    window.consentGranted = false;
    gtag('consent', 'update', { analytics_storage: 'denied' });
    removeAnalyticsCookies();
    location.reload(); // décharge les scripts déjà actifs
  }

  function show() {
    if (banner) return;
    banner = document.createElement('div');
    banner.className = 'consent-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Choix des cookies');
    banner.innerHTML =
      '<p>Avec votre accord, j\'utilise Google Analytics pour mesurer l\'audience et j\'affiche mes publications Instagram. ' +
      '<a href="/confidentialite.html">En savoir plus</a></p>' +
      '<div><button type="button" data-choice="refuse">Refuser</button>' +
      '<button type="button" data-choice="accept">Accepter</button></div>';
    banner.querySelector('[data-choice="accept"]').addEventListener('click', accept);
    banner.querySelector('[data-choice="refuse"]').addEventListener('click', refuse);
    document.body.appendChild(banner);
  }

  var style = document.createElement('style');
  style.textContent =
    '.consent-banner{position:fixed;left:12px;right:12px;bottom:12px;z-index:900;max-width:760px;margin:0 auto;' +
    'display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center;padding:16px 20px;background:#fff;color:#111;' +
    'border:1px solid rgba(0,0,0,.14);border-radius:18px;box-shadow:0 12px 40px rgba(0,0,0,.18)}' +
    '.consent-banner p{flex:1 1 280px;margin:0;font-size:.9rem;line-height:1.5}' +
    '.consent-banner a{color:#b04539;font-weight:700}' +
    '.consent-banner div{display:flex;gap:10px;flex:1 0 auto;justify-content:flex-end}' +
    '.consent-banner button{flex:1;min-width:110px;min-height:44px;border:1px solid #111;border-radius:999px;' +
    'background:#111;color:#fff;font:inherit;font-size:.95rem;font-weight:700;cursor:pointer}' +
    '.consent-link,.ig-consent-note button{background:none;border:0;padding:0;font:inherit;color:inherit;' +
    'text-decoration:underline;cursor:pointer}' +
    '.ig-consent-note{text-align:center;font-size:.95rem}' +
    '.ig-consent-note[hidden]{display:none}';
  document.head.appendChild(style);

  document.addEventListener('DOMContentLoaded', function () {
    if (window.consentGranted) hideNotes();
    document.querySelectorAll('[data-consent-open]').forEach(function (b) {
      b.addEventListener('click', show);
    });

    // Lien permanent pour changer d'avis, dans le pied de page
    var lines = document.querySelectorAll('footer p');
    var line = lines[lines.length - 1];
    if (line) {
      var link = document.createElement('button');
      link.type = 'button';
      link.className = 'consent-link';
      link.textContent = 'Gérer les cookies';
      link.addEventListener('click', show);
      line.append(' | ', link);
    }

    if (!choice) show();
  });
})();
