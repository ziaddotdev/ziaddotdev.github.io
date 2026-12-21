/* Page behaviour, in one small file: reveals, the nav scroll spy, the
   accordion, and the fade before a same-origin navigation.

   Nothing here is needed for the page to read or work: reveals are gated on
   html.js, the accordion opens on first click, and the nav is plain anchors. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- reveals ---------- */
  var targets = [].slice.call(document.querySelectorAll('.reveal'));

  function showAll() {
    for (var i = 0; i < targets.length; i++) targets[i].classList.add('is-in');
  }

  /* Read positions once per frame rather than trusting an observer callback:
     a fast scroll or a jump can skip a frame, and content must never stay
     invisible because of it. */
  function revealPass() {
    if (reduce.matches) { showAll(); return; }
    var limit = window.innerHeight * 0.94;
    for (var i = 0; i < targets.length; i++) {
      var el = targets[i];
      if (el.classList.contains('is-in')) continue;
      var r = el.getBoundingClientRect();
      if (r.top < limit && r.bottom > 0) el.classList.add('is-in');
    }
  }

  if (reduce.matches) showAll();
  reduce.addEventListener('change', function () { if (reduce.matches) showAll(); });

  /* ---------- nav: stuck state and scroll spy ---------- */
  var nav = document.getElementById('site-nav');
  var links = nav ? [].slice.call(nav.querySelectorAll('.nav-link[data-target]')) : [];
  var sections = links.map(function (a) {
    return document.getElementById(a.getAttribute('data-target'));
  });
  var ticking = false;

  function sync() {
    ticking = false;
    revealPass();
    if (!nav) return;
    nav.classList.toggle('is-stuck', window.scrollY > 8);

    var active = -1;
    var line = window.scrollY + window.innerHeight * 0.35;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i] && sections[i].offsetTop <= line) active = i;
    }
    for (var n = 0; n < links.length; n++) {
      var on = n === active;
      links[n].classList.toggle('is-active', on);
      if (on) links[n].setAttribute('aria-current', 'location');
      else links[n].removeAttribute('aria-current');
    }
  }

  function request() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(sync);
  }

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  window.addEventListener('load', request);
  sync();

  /* ---------- accordion ---------- */
  var faqButtons = [].slice.call(document.querySelectorAll('.faq-btn'));
  faqButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.faq-item');
      if (!item) return;
      var open = item.classList.contains('is-open');
      var list = item.parentNode;
      [].slice.call(list.querySelectorAll('.faq-item')).forEach(function (other) {
        other.classList.remove('is-open');
        var b = other.querySelector('.faq-btn');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      if (!open) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---------- the fade must never outlive the navigation ---------- */
  /* Coming back to a page from the back/forward cache restores the DOM as it
     was left, class included. Without this, pressing Back returned to a page
     whose body was still at opacity 0: a blank site. */
  function clearLeaving() { root.classList.remove('leaving'); }
  window.addEventListener('pageshow', clearLeaving);
  window.addEventListener('pagehide', clearLeaving);

  /* ---------- fade out before a same-origin navigation ---------- */
  document.addEventListener('click', function (ev) {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    if (reduce.matches) return;
    var el = ev.target;
    while (el && el.tagName !== 'A') el = el.parentElement;
    if (!el) return;
    var href = el.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || el.target === '_blank' || el.hasAttribute('download')) return;
    if (el.host !== window.location.host) return;
    ev.preventDefault();
    root.classList.add('leaving');
    /* If the navigation never happens, the page must not stay faded out. */
    setTimeout(clearLeaving, 1500);
    setTimeout(function () { window.location.href = el.href; }, 140);
  }, false);
})();
