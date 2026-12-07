/* TapeOut unofficial guide — core: language switch, nav, copy, intro, scroll reveal. No dependencies. */
(function () {
  var root = document.documentElement;
  var DICT = window.TO_I18N || { en: {} };
  var LANGS = { en: 'en', bn: 'bn', zh: 'zh-CN' };
  var current = 'en';

  function t(key, vars) {
    var s = (DICT[current] && DICT[current][key]) || (DICT.en && DICT.en[key]) || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  }

  function applyLang(lang) {
    if (!DICT[lang]) lang = 'en';
    current = lang;
    root.lang = LANGS[lang];
    root.setAttribute('data-lang', lang);
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    document.title = t('meta.title');
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', t('meta.desc'));
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang: lang } }));
  }

  function setLang(lang) {
    try { localStorage.setItem('tapeout-guide-lang', lang); } catch (e) {}
    applyLang(lang);
  }

  window.TO = { t: t, lang: function () { return current; } };

  var saved = 'en';
  try { saved = localStorage.getItem('tapeout-guide-lang') || 'en'; } catch (e) {}
  var qm = location.search.match(/[?&]lang=(en|bn|zh)\b/);
  if (qm) saved = qm[1];
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });
  applyLang(saved);

  /* mobile nav */
  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav-toggle');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.querySelectorAll('.nav-links a').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* copy official contract */
  var copyBtn = document.getElementById('copy-contract');
  var addr = document.getElementById('bem-address');
  if (copyBtn && addr) {
    copyBtn.addEventListener('click', async function () {
      var value = addr.textContent.trim();
      var label = 'copied';
      try { await navigator.clipboard.writeText(value); }
      catch (err) {
        var range = document.createRange();
        range.selectNodeContents(addr);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        label = 'copyfail';
      }
      copyBtn.dataset.copied = label === 'copied' ? 'true' : 'false';
      copyBtn.textContent = t(label);
      setTimeout(function () {
        copyBtn.dataset.copied = 'false';
        copyBtn.textContent = t('copy');
      }, 2000);
    });
  }

  /* scroll reveal */
  var revealStarted = false;
  var REVEAL_SEL = [
    '.hero > div', '.section-head', '.prose p', '.fact', '.cards .card', '.split .card', '.pg-tabs', '.pg-main',
    '.token-box', '.live-grid', '.step', '.t-item', '.checker', '.faq details', '.link-grid a', '.note'
  ].join(',');
  var revealEls = [];
  var useReveal = !root.classList.contains('static') && !root.classList.contains('reduce') && 'IntersectionObserver' in window;
  if (useReveal) {
    revealEls = Array.prototype.slice.call(document.querySelectorAll(REVEAL_SEL));
    revealEls.forEach(function (el) {
      el.classList.add('reveal');
      var sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty('--d', Math.min(sibs, 5) * 70 + 'ms');
    });
  }
  function startReveal() {
    if (revealStarted) return;
    revealStarted = true;
    if (!useReveal) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* intro */
  var intro = document.getElementById('intro');
  if (intro) {
    if (root.classList.contains('no-intro') || root.classList.contains('reduce')) {
      intro.remove();
      startReveal();
    } else {
      document.body.classList.add('intro-on');
      intro.setAttribute('aria-hidden', 'false');
      var ended = false;
      var timer = setTimeout(endIntro, 2500);
      function endIntro() {
        if (ended) return;
        ended = true;
        clearTimeout(timer);
        intro.classList.add('leaving');
        document.body.classList.remove('intro-on');
        startReveal();
        setTimeout(function () { if (intro.parentNode) intro.remove(); }, 800);
      }
      intro.addEventListener('click', endIntro);
      document.addEventListener('keydown', function (e) {
        if (!ended && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); endIntro(); }
      });
    }
  } else {
    startReveal();
  }
})();
