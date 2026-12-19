/* Remembers the language the visitor picked. The switch stores the choice
   before it navigates, so clicking it never bounces. The stored choice is
   only applied at a language root, never on a shared deep link, and ?lang=
   always wins. */
(function () {
  var KEY = 'lang';
  var stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) {}
  var path = location.pathname;
  var isAr = /^\/ar(\/|$)/.test(path);

  document.addEventListener('click', function (ev) {
    var el = ev.target;
    while (el && el.tagName !== 'A') el = el.parentElement;
    if (!el || !el.hasAttribute('data-lang')) return;
    try { localStorage.setItem(KEY, el.getAttribute('data-lang')); } catch (e) {}
  }, false);

  var isHome = /^\/(index\.html)?$/.test(path) || /^\/ar\/(index\.html)?$/.test(path);
  if (!isHome || !stored) return;
  if (/[?&]lang=/.test(location.search)) return;
  if (stored === 'ar' && !isAr) location.replace('/ar/' + location.hash);
  else if (stored === 'en' && isAr) location.replace('/' + location.hash);
})();
