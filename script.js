// Avis Google
async function loadReviews() {
  try {
    const res = await fetch('/api/reviews');
    if (!res.ok) return;
    const { reviews, rating, total } = await res.json();

    if (rating) {
      const stars = '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));
      document.getElementById('reviews-stars').textContent = stars;
      document.getElementById('reviews-score').textContent = rating.toFixed(1);
      document.getElementById('reviews-count').textContent = `(${total} avis)`;
      document.getElementById('reviews-rating').style.visibility = 'visible';
    }

    if (reviews && reviews.length) {
      const container = document.getElementById('reviews-container');
      container.innerHTML = reviews.map(r => `
        <blockquote>
          <div class="review-meta">
            <span class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
          </div>
          <p class="review-text">"${r.text}"</p>
          <span class="review-date">${r.relative_time_description}</span>
        </blockquote>
      `).join('');
    }

    const link = document.getElementById('reviews-link');
    if (link) link.style.display = 'inline-block';
  } catch (e) {}
}

if ('requestIdleCallback' in window) {
  requestIdleCallback(loadReviews, { timeout: 5000 });
} else {
  window.addEventListener('load', loadReviews);
}

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add('visible');
  });
}, { threshold: 0, rootMargin: '0px 0px -60px 0px' });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// Suivi GA4 / GTM des demandes de devis envoyées
function trackLead() {
  if (!window.consentGranted) return;
  const formType = location.pathname.includes('secretaire') ? 'secretariat' : 'ugc';
  if (typeof window.gtag === 'function') {
    gtag('event', 'generate_lead', { form_type: formType, page_path: location.pathname });
  }
  (window.dataLayer = window.dataLayer || []).push({ event: 'demande_devis', form_type: formType, page_path: location.pathname });
}

// Formulaire de contact
const form = document.getElementById("contact-form");
if (form) {
  const successMsg = document.getElementById("form-success");
  form.addEventListener("submit", async function(e) {
    e.preventDefault();
    const button = form.querySelector('[type="submit"]');
    const label = button.textContent;
    let errorMsg = form.querySelector(".form-error");
    if (!errorMsg) {
      errorMsg = document.createElement("p");
      errorMsg.className = "form-error";
      errorMsg.setAttribute("role", "alert");
      errorMsg.style.cssText = "margin:0;font-weight:600;color:#8a2f24";
      button.after(errorMsg);
    }
    errorMsg.textContent = "";
    successMsg.style.display = "none";
    button.disabled = true;
    button.textContent = "Envoi en cours…";
    try {
      const response = await fetch(form.action, {
        method: form.method,
        body: new FormData(form),
        headers: { "Accept": "application/json" }
      });
      if (!response.ok) throw new Error(response.status);
      form.reset();
      successMsg.style.display = "block";
      trackLead();
    } catch (error) {
      errorMsg.textContent = "Votre demande n'est pas partie. Vérifiez votre connexion puis réessayez, ou écrivez-moi à contact@lindsey-ugc.fr.";
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
}

// Embeds Instagram : chargés seulement quand la section approche du viewport,
// puis on ajoute un title accessible aux iframes générées par le script Instagram
const igGrid = document.querySelector('.instagram-embed-grid');
if (igGrid) {
  const titleIgIframes = () => {
    igGrid.querySelectorAll('iframe:not([title])').forEach((iframe, i) => {
      const post = iframe.closest('.instagram-media');
      const permalink = post ? post.getAttribute('data-instgrm-permalink') : null;
      const match = permalink && permalink.match(/\/reel\/([^/]+)/);
      iframe.title = match ? `Publication Instagram Lindsey : ${match[1]}` : `Publication Instagram Lindsey ${i + 1}`;
    });
  };
  new MutationObserver(titleIgIframes).observe(igGrid, { childList: true, subtree: true });

  const loadIgEmbed = () => {
    if (window._igEmbedLoaded) return;
    window._igEmbedLoaded = true;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.instagram.com/embed.js';
    document.body.appendChild(s);
  };
  const igObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        loadIgEmbed();
        igObserver.disconnect();
      }
    });
  }, { rootMargin: '200px' });
  // Instagram dépose des cookies : rien n'est chargé sans accord
  const startIg = () => igObserver.observe(igGrid);
  if (window.consentGranted) startIg();
  else document.addEventListener('consent-granted', startIg, { once: true });
}

// Vidéos du portfolio : chargées et lancées seulement quand elles
// approchent du viewport, mises en pause quand on les quitte, pour éviter
// de télécharger toutes les vidéos d'un coup au chargement de la page.
const lazyVideos = document.querySelectorAll('.video-grid video[data-src]');
if (lazyVideos.length) {
  const videoObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const video = entry.target;
      if (entry.isIntersecting) {
        if (!video.src) video.src = video.dataset.src;
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, { rootMargin: '200px' });
  lazyVideos.forEach(video => videoObserver.observe(video));
}

// Hamburger menu
const burger = document.querySelector('.burger');
const navHeader = document.querySelector('.nav');

if (burger) {
  burger.addEventListener('click', () => {
    const isOpen = navHeader.classList.toggle('nav-open');
    burger.setAttribute('aria-expanded', isOpen);
  });

  document.querySelectorAll('.nav nav a').forEach(link => {
    link.addEventListener('click', () => {
      navHeader.classList.remove('nav-open');
      burger.setAttribute('aria-expanded', 'false');
    });
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !burger || !navHeader.classList.contains('nav-open')) return;
  navHeader.classList.remove('nav-open');
  burger.setAttribute('aria-expanded', 'false');
  burger.focus();
});
