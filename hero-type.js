/* Kinetic hero: the name assembles itself once, then stays still.
   The heading keeps its real accessible name; the split letters are
   decorative and hidden from assistive tech. Arabic is never split into
   letters (joining would break the word shapes) - it settles as whole
   words instead. With JS off nothing runs and the text is plain text. */
(function () {
  var h = document.querySelector('[data-kinetic]');
  if (!h) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return;

  var label = h.textContent.replace(/\s+/g, ' ').trim();
  if (!label) return;

  var arabic = /[\u0600-\u06FF]/.test(label);
  var units = arabic ? label.split(/(\s+)/) : label.split('');
  var line = document.createElement('span');
  line.className = 'kinetic-line';
  line.setAttribute('aria-hidden', 'true');

  /* Each unit starts from its own small offset, alternating direction so
     the arrival reads as one gesture rather than a wave. */
  var offsets = [[-10, -7], [9, -9], [-7, 9], [8, 7], [0, -10], [-11, 2], [10, 3], [0, 9]];
  var step = arabic ? 60 : 22;

  for (var i = 0; i < units.length; i++) {
    var u = units[i];
    if (!u) continue;
    if (/^\s+$/.test(u)) { line.appendChild(document.createTextNode(' ')); continue; }
    var s = document.createElement('span');
    s.className = 'k-ch';
    s.textContent = u;
    var o = offsets[i % offsets.length];
    s.style.setProperty('--kx', o[0] + 'px');
    s.style.setProperty('--ky', o[1] + 'px');
    s.style.setProperty('--kd', (i * step) + 'ms');
    line.appendChild(s);
  }

  h.setAttribute('aria-label', label);
  h.textContent = '';
  h.appendChild(line);
  h.classList.add('is-kinetic');

  /* When the settle ends, put the plain text back: the finished line is then
     byte-for-byte the static layout, not a row of inline-blocks. */
  var done = false;
  function restore() {
    if (done) return;
    done = true;
    h.textContent = label;
    h.removeAttribute('aria-label');
    h.classList.remove('is-kinetic');
  }
  var last = line.lastElementChild;
  if (last) last.addEventListener('animationend', restore);
  setTimeout(restore, (units.length * step) + 900);
})();
