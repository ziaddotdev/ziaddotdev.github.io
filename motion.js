/* Reveals and the page-leave fade. No scroll listeners: the browser's
   IntersectionObserver does the work off the main thread, and the whole
   file is ~1KB so there is no library to download. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var targets = document.querySelectorAll('.reveal');

  function showAll() {
    for (var i = 0; i < targets.length; i++) targets[i].classList.add('is-in');
  }

  if (reduce.matches || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          entries[i].target.classList.add('is-in');
          io.unobserve(entries[i].target);
        }
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    for (var j = 0; j < targets.length; j++) io.observe(targets[j]);
    /* Safety net: if anything above the fold is still hidden after a
       moment, show it rather than leave the page looking empty. */
    setTimeout(function () {
      for (var k = 0; k < targets.length; k++) {
        var r = targets[k].getBoundingClientRect();
        if (!targets[k].classList.contains('is-in') && r.top < window.innerHeight) {
          targets[k].classList.add('is-in');
        }
      }
    }, 1200);
  }

  reduce.addEventListener('change', function () { if (reduce.matches) showAll(); });

  /* Same-origin navigation fades out first. Never for new tabs, downloads,
     in-page anchors, modified clicks, or anyone who asked for less motion. */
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
    setTimeout(function () { window.location.href = el.href; }, 140);
  }, false);
})();
