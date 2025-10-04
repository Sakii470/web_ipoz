// Mobile navigation toggle
const navToggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('.main-nav');
navToggle?.addEventListener('click', () => {
  const expanded = navToggle.getAttribute('aria-expanded') === 'true';
  navToggle.setAttribute('aria-expanded', String(!expanded));
  nav?.classList.toggle('open');
});

// Close nav on outside click or link click (mobile)
window.addEventListener('click', e => {
  if (window.innerWidth > 880) return;
  if (!nav?.contains(e.target) && e.target !== navToggle) {
    nav?.classList.remove('open');
    navToggle?.setAttribute('aria-expanded', 'false');
  }
  if (e.target instanceof HTMLElement && e.target.tagName === 'A') {
    nav?.classList.remove('open');
    navToggle?.setAttribute('aria-expanded', 'false');
  }
});

// Slider
const slides = document.querySelectorAll('.testimonial-slider .slide');
let currentSlide = 0;
function showSlide(index) {
  slides.forEach((s, i) => {
    s.classList.toggle('active', i === index);
  });
}
const prevBtn = document.querySelector('.slider-controls .prev');
const nextBtn = document.querySelector('.slider-controls .next');
prevBtn?.addEventListener('click', () => {
  currentSlide = (currentSlide - 1 + slides.length) % slides.length;
  showSlide(currentSlide);
});
nextBtn?.addEventListener('click', () => {
  currentSlide = (currentSlide + 1) % slides.length;
  showSlide(currentSlide);
});
let sliderInterval = setInterval(() => {
  currentSlide = (currentSlide + 1) % slides.length;
  showSlide(currentSlide);
}, 7000);
[prevBtn, nextBtn].forEach(btn => btn?.addEventListener('click', () => {
  clearInterval(sliderInterval);
  sliderInterval = setInterval(() => {
    currentSlide = (currentSlide + 1) % slides.length;
    showSlide(currentSlide);
  }, 7000);
}));

// Contact form validation + send via EmailJS (or fallback to mailto)
const form = document.querySelector('.contact-form');
const statusBox = document.querySelector('.form-status');
const submitBtn = form?.querySelector('button[type="submit"]');

form?.addEventListener('submit', e => {
  e.preventDefault();
  const name = /** @type {HTMLInputElement} */(document.getElementById('name'));
  const email = /** @type {HTMLInputElement} */(document.getElementById('email'));
  const message = /** @type {HTMLTextAreaElement} */(document.getElementById('message'));

  let valid = true;
  function setError(id, msg) {
    const el = document.getElementById('error-' + id);
    if (el) el.textContent = msg;
  }
  setError('name', ''); setError('email', ''); setError('message', '');

  if (!name.value.trim()) { setError('name', 'Podaj imię i nazwisko'); valid = false; }
  if (!email.value.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) { setError('email', 'Niepoprawny email'); valid = false; }
  if (message.value.trim().length < 10) { setError('message', 'Wpisz min. 10 znaków'); valid = false; }

  if (!valid) return;

  statusBox.textContent = 'Wysyłanie...';
  submitBtn?.setAttribute('disabled', 'true');

  // Ensure EmailJS is initialized if key present
  try {
    const key = document.body?.dataset?.emailjsKey;
    if (window.emailjs && typeof emailjs.init === 'function' && key) {
      emailjs.init(key);
    }
  } catch (initErr) {
    console.error('EmailJS init error:', initErr);
  }

  // Diagnostyka: czy SDK jest dostępny i czy send funkcjonuje
  const hasSDK = !!window.emailjs;
  const hasSend = hasSDK && typeof emailjs.send === 'function';
  const keyPresent = !!document.body?.dataset?.emailjsKey;

  if (hasSend) {
    // Mapujemy dane dokładnie tak, jak wymaga Twój szablon EmailJS:
    // {{name}} -> imię/nazwisko (name.value)
    // {{email}} -> adres email (email.value)
    // {{time}} -> znacznik czasu
    // {{message}} -> treść wiadomości
    const timeNow = new Date().toLocaleString();
    const templateParams = {
      name: name.value.trim(),        // maps to {{name}}
      email: email.value.trim(),      // maps to {{email}}
      time: timeNow,                  // maps to {{time}}
      message: message.value.trim()   // maps to {{message}}
    };

    emailjs.send('service_58az5if', 'template_76sfzni', templateParams)
      .then(() => {
        statusBox.textContent = 'Dziękuję! Wiadomość została wysłana.';
        form.reset();
      })
      .catch((err) => {
        console.error('EmailJS error:', err);
        if (err && err.status === 418) {
          statusBox.innerHTML = 'Błąd wysyłki: nieobsługiwana wersja SDK EmailJS. Zaktualizuj SDK. <a href="https://www.emailjs.com/docs/sdk/installation/" target="_blank" rel="noopener">Instrukcja</a>';
        } else {
          const msg = (err && err.text) ? err.text : 'Błąd wysyłki. Sprawdź konsolę.';
          statusBox.textContent = `Błąd wysyłki: ${msg}`;
        }
        // pokaż klikalny mailto jako alternatywę (z timestampem)
        const subject = encodeURIComponent('Wiadomość ze strony i-Poż od ' + name.value.trim());
        const body = encodeURIComponent(message.value.trim() + '\n\nKontakt: ' + email.value.trim() + '\n\nWysłano: ' + timeNow);
        const mailto = `mailto:metuszek370@gmail.com?subject=${subject}&body=${body}`;
        statusBox.innerHTML += ` <a href="${mailto}">Wyślij przez program pocztowy</a>`;
      })
      .finally(() => {
        submitBtn?.removeAttribute('disabled');
      });

  } else {
    // Fallback z diagnostyką
    let reason = 'Nieznany powód';
    if (!hasSDK) reason = 'SDK EmailJS nie załadowany (sprawdź sieć i URL SDK).';
    else if (!keyPresent) reason = 'Brak klucza EmailJS (data-emailjs-key) — brak inicjalizacji.';
    else reason = 'Funkcja emailjs.send nie jest dostępna (możliwy problem z wersją SDK).';

    console.warn('EmailJS send unavailable:', { hasSDK, keyPresent, hasSend });

    // include timestamp in fallback mailto body as well
    const timeNow = new Date().toLocaleString();
    const subject = encodeURIComponent('Wiadomość ze strony i-Poż od ' + name.value.trim());
    const body = encodeURIComponent(message.value.trim() + '\n\nKontakt: ' + email.value.trim() + '\n\nWysłano: ' + timeNow);
    const mailto = `mailto:metuszek370@gmail.com?subject=${subject}&body=${body}`;

    if (statusBox) {
      statusBox.innerHTML = `${reason} <a href="${mailto}">Kliknij tutaj, aby otworzyć program pocztowy</a>.`;
    }
    submitBtn?.removeAttribute('disabled');
  }
});

// Dynamic year
const yearSpan = document.getElementById('year');
if (yearSpan) yearSpan.textContent = new Date().getFullYear().toString();

// Scroll top button
const scrollBtn = document.querySelector('.scroll-top');
window.addEventListener('scroll', () => {
  if (window.scrollY > 600) scrollBtn?.classList.add('show'); else scrollBtn?.classList.remove('show');
});
scrollBtn?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
