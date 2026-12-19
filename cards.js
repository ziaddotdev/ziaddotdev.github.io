(function () {
  "use strict";

  var REPO = "ziad-developer-test/loaders-media-collector";
  var ICON = "https://raw.githubusercontent.com/ziad-developer-test/loaders-media-collector/main/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png";
  var SHOT = "https://raw.githubusercontent.com/ziad-developer-test/loaders-media-collector/main/docs/screenshot-home-engine.png";
  var SITE = "ziad-developer-test.github.io";
  var REQUIREMENTS = "Android 7.0+ \u00b7 arm64-v8a, x86_64";

  var C = {
    surface: "#F9F9F9",
    panel: "#EEF0EA",
    on: "#1A1C19",
    variant: "#424940",
    primary: "#386A20",
    outline: "#C2C9BD"
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function strip(s) {
    return String(s == null ? "" : s)
      .replace(/`([^`]*)`/g, "$1")
      .replace(/\*\*([^*]*)\*\*/g, "$1")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[*_>]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    try {
      return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }

  function fmtDateAr(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    try {
      return d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    } catch (e) {
      return "";
    }
  }

  function arabicSection(body) {
    var parts = String(body || "").split(/^\s*---\s*ar\s*---\s*$/im);
    if (parts.length < 2) return "";
    return strip(parts.slice(1).join("\n").split(/\n\s*[-*]\s+/)[0]);
  }

  function parseRelease(r) {
    var tag = r.tag_name || "";
    var version = tag.replace(/^v/i, "") || strip(r.name);
    var body = r.body || "";
    var sections = [];
    var cur = { title: "", lines: [] };
    body.split(/\r?\n/).forEach(function (line) {
      var h = line.match(/^#{2,4}\s+(.*)$/);
      if (h) {
        sections.push(cur);
        cur = { title: strip(h[1]), lines: [] };
      } else {
        cur.lines.push(line);
      }
    });
    sections.push(cur);

    function bullets(sec) {
      if (!sec) return [];
      return sec.lines
        .filter(function (l) { return /^\s*[-*]\s+/.test(l); })
        .map(function (l) { return strip(l.replace(/^\s*[-*]\s+/, "")); })
        .filter(Boolean);
    }

    var allBullets = sections.reduce(function (acc, s) { return acc.concat(bullets(s)); }, []);
    var whats = sections.filter(function (s) { return /what'?s (new|in)|highlights|changes/i.test(s.title); })[0];
    var fixes = sections.filter(function (s) { return /\bfix|bug|patch|repair/i.test(s.title); })[0];
    var intro = (sections[0] ? sections[0].lines.map(strip).filter(Boolean)[0] : "") || "";
    var dot = intro.indexOf(". ", 40);
    if (dot > 0) intro = intro.slice(0, dot + 1);
    var asset = (r.assets || []).filter(function (a) { return /\.apk$/i.test(a.name || ""); })[0];
    var size = asset && asset.size ? Math.round(asset.size / 1000000) + " MB" : "";

    return {
      version: version,
      date: fmtDate(r.published_at),
      notes: r.html_url || ("https://github.com/" + REPO + "/releases/tag/" + tag),
      summary: intro || allBullets[0] || "",
      arSummary: arabicSection(r.body),
      dateAr: fmtDateAr(r.published_at),
      whatsNew: bullets(whats).slice(0, 3),
      fixes: bullets(fixes).slice(0, 3),
      size: size
    };
  }

  function renderVersions(list) {
    var ol = document.getElementById("version-list");
    if (!ol || !list.length) return;
    ol.innerHTML = list
      .map(function (r) {
        return (
          '<li><div class="v-head"><span class="title-medium">' + esc(r.version) +
          '</span> <span class="body-medium v-date">' + esc(r.date) + "</span></div>" +
          '<p class="body-medium">' + esc(r.summary) + "</p>" +
          '<p class="body-medium v-links"><a class="with-icon" href="' + esc(r.notes) + '">' +
          '<span class="ms" aria-hidden="true">description</span>Release notes for ' + esc(r.version) +
          "</a></p></li>"
        );
      })
      .join("");
    ol.setAttribute("data-source", "api");
  }

  function renderVersionsAr(list) {
    var ol = document.getElementById("version-list");
    if (!ol || !list.length) return;
    ol.innerHTML = list
      .map(function (r) {
        return (
          '<li><div class="v-head"><span class="title-medium">' + esc(r.version) +
          '</span> <span class="body-medium v-date">' + esc(r.dateAr || r.date) + "</span></div>" +
          '<p class="body-medium">' + esc(r.arSummary) + "</p>" +
          '<p class="body-medium v-links"><a class="with-icon" href="' + esc(r.notes) + '">' +
          '<span class="ms" aria-hidden="true">description</span>ملاحظات إصدار ' + esc(r.version) +
          "</a></p></li>"
        );
      })
      .join("");
    ol.setAttribute("data-source", "api-ar");
  }

  function loadReleases() {
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 8000) : null;
    var opts = { headers: { Accept: "application/vnd.github+json" } };
    if (ctl) opts.signal = ctl.signal;
    return fetch("https://api.github.com/repos/" + REPO + "/releases?per_page=20", opts)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!Array.isArray(data)) throw new Error("unexpected response");
        var list = data
          .filter(function (r) { return !r.draft && r.tag_name; })
          .map(parseRelease)
          .filter(function (r) { return r.version; });
        if (!list.length) throw new Error("no releases");
        return list;
      })
      .then(function (list) {
        if (timer) clearTimeout(timer);
        return list;
      })
      .catch(function (err) {
        if (timer) clearTimeout(timer);
        throw err;
      });
  }

  function fallbackRelease() {
    var li = document.querySelector("#version-list li");
    var version = li && li.querySelector(".title-medium") ? li.querySelector(".title-medium").textContent.trim() : "1.0.0";
    var date = li && li.querySelector(".v-date") ? li.querySelector(".v-date").textContent.trim() : "";
    var notes = li && li.querySelector(".v-links a") ? li.querySelector(".v-links a").href : "";
    var summary = li && li.querySelector("p.body-medium") ? li.querySelector("p.body-medium").textContent.trim() : "";
    var facts = [].slice.call(document.querySelectorAll("ul.facts li")).map(function (x) { return x.textContent.trim(); });
    var specs = document.querySelector(".panel .specs") ? document.querySelector(".panel .specs").textContent : "";
    var m = specs.match(/(\d+)\s*MB/);
    return {
      version: version,
      date: date,
      notes: notes,
      summary: summary,
      whatsNew: facts.slice(0, 3),
      fixes: [],
      size: m ? m[1] + " MB" : ""
    };
  }

  /* ---------------- share cards ---------------- */

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function shorten(text, max) {
    var s = String(text == null ? "" : text).trim();
    if (s.length <= max) return s;
    var cut = s.slice(0, max);
    // prefer a clause boundary so the card reads as a phrase, not a chopped word
    var clause = Math.max(cut.lastIndexOf(", "), cut.lastIndexOf("; "));
    if (clause > 45) {
      cut = cut.slice(0, clause);
    } else {
      var sp = cut.lastIndexOf(" ");
      if (sp > 40) cut = cut.slice(0, sp);
    }
    return cut.replace(/[\s,.;:\u2013-]+$/, "") + "\u2026";
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    var words = String(text || "").split(/\s+/).filter(Boolean);
    var lines = [];
    var line = "";
    var overflow = false;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
        if (lines.length === maxLines) { overflow = true; break; }
      } else {
        line = test;
      }
    }
    if (lines.length < maxLines && line) lines.push(line);
    return { lines: lines, overflow: overflow };
  }

  function drawCard(spec, assets) {
    var W = 1200, H = 630, PAD = 72, PANEL = 380;
    var showShot = !!(spec.screenshot && assets.shot);
    var panelW = showShot ? PANEL : 0;
    var textMax = showShot ? 620 : 820;

    var cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    var ctx = cv.getContext("2d");

    ctx.fillStyle = C.surface;
    ctx.fillRect(0, 0, W, H);

    var px = W - panelW;
    if (showShot) {
      ctx.fillStyle = C.panel;
      ctx.fillRect(px, 0, PANEL, H);
      var iw = 340;
      var ih = Math.round((iw * assets.shot.height) / assets.shot.width);
      var ix = px + Math.round((PANEL - iw) / 2);
      ctx.save();
      roundRect(ctx, ix, 44, iw, H - 44, 32);
      ctx.clip();
      ctx.drawImage(assets.shot, ix, 44, iw, ih);
      ctx.restore();
    }

    // eyebrow
    ctx.fillStyle = C.primary;
    ctx.font = '500 20px "Roboto Flex", Roboto, system-ui, sans-serif';
    ctx.textBaseline = "alphabetic";
    var eyebrow = String(spec.eyebrow || "").toUpperCase();
    var ex = PAD;
    for (var i = 0; i < eyebrow.length; i++) {
      ctx.fillText(eyebrow[i], ex, 96);
      ex += ctx.measureText(eyebrow[i]).width + 2.6;
    }

    // icon
    var iconY = 140;
    if (assets.icon) {
      ctx.save();
      roundRect(ctx, PAD, iconY, 76, 76, 18);
      ctx.clip();
      ctx.drawImage(assets.icon, PAD, iconY, 76, 76);
      ctx.restore();
    }

    // wordmark
    ctx.fillStyle = C.on;
    ctx.font = '700 76px "Roboto Flex", Roboto, system-ui, sans-serif';
    ctx.fillText("LOADERS", PAD + (assets.icon ? 96 : 0), iconY + 62);

    var bodyTop = 320;
    if (spec.bullets && spec.bullets.length) {
      var bullets = spec.bullets.slice(0, 3);
      var area = 250;
      var chosen = null;
      var sizes = [26, 25, 24, 23, 22, 21, 20];
      for (var si = 0; si < sizes.length && !chosen; si++) {
        var size = sizes[si];
        ctx.font = '400 ' + size + 'px "Roboto Flex", Roboto, system-ui, sans-serif';
        var lineH = Math.round(size * 1.35);
        var gap = 16;
        var blocks = bullets.map(function (b) { return wrapLines(ctx, b, textMax, 3); });
        var fits = blocks.every(function (bl) { return !bl.overflow; });
        var height = blocks.reduce(function (h, bl) { return h + bl.lines.length * lineH + gap; }, 0) - gap;
        if (fits && height <= area) chosen = { size: size, lineH: lineH, gap: gap, blocks: blocks };
      }
      if (!chosen) {
        var size2 = 20;
        ctx.font = '400 ' + size2 + 'px "Roboto Flex", Roboto, system-ui, sans-serif';
        var lineH2 = Math.round(size2 * 1.35);
        var gap2 = 16;
        var blocks2 = bullets.map(function (b) {
          var text = b;
          var bl = wrapLines(ctx, text, textMax, 3);
          while (bl.overflow && text.length > 40) {
            text = shorten(text, text.length - 15);
            bl = wrapLines(ctx, text, textMax, 3);
          }
          return bl;
        });
        chosen = { size: size2, lineH: lineH2, gap: gap2, blocks: blocks2 };
      }

      ctx.font = '400 ' + chosen.size + 'px "Roboto Flex", Roboto, system-ui, sans-serif';
      var y = 300;
      chosen.blocks.forEach(function (bl) {
        ctx.fillStyle = C.primary;
        ctx.beginPath();
        ctx.arc(PAD + 5, y - 7, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.on;
        bl.lines.forEach(function (ln) {
          ctx.fillText(ln, PAD + 24, y);
          y += chosen.lineH;
        });
        y += chosen.gap;
      });
    } else {
      ctx.fillStyle = C.on;
      ctx.font = '700 64px "Roboto Flex", Roboto, system-ui, sans-serif';
      ctx.fillText("v" + spec.version, PAD, bodyTop + 10);
      ctx.fillStyle = C.variant;
      ctx.font = '400 28px "Roboto Flex", Roboto, system-ui, sans-serif';
      if (spec.date) ctx.fillText(spec.date, PAD, bodyTop + 62);
      ctx.font = '400 24px "Roboto Flex", Roboto, system-ui, sans-serif';
      if (spec.keyLine) ctx.fillText(spec.keyLine, PAD, bodyTop + 110);
      if (spec.summary) {
        ctx.fillStyle = C.variant;
        ctx.font = '400 22px "Roboto Flex", Roboto, system-ui, sans-serif';
        var sum = wrapLines(ctx, spec.summary, textMax, 3);
        var sy = bodyTop + 160;
        sum.lines.forEach(function (ln) {
          ctx.fillText(ln, PAD, sy);
          sy += 30;
        });
      }
    }

    // footer
    ctx.fillStyle = C.primary;
    ctx.font = '500 22px "Roboto Flex", Roboto, system-ui, sans-serif';
    ctx.fillText(SITE, PAD, H - 56);

    if (spec.total > 1) {
      ctx.fillStyle = C.variant;
      ctx.font = '500 20px "Roboto Flex", Roboto, system-ui, sans-serif';
      ctx.textAlign = "right";
      ctx.fillText(spec.index + " of " + spec.total, (showShot ? px : W - PAD) - (showShot ? 40 : 0), H - 56);
      ctx.textAlign = "left";
    }

    return cv;
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function toBlob(cv) {
    return new Promise(function (resolve, reject) {
      if (cv.toBlob) {
        cv.toBlob(function (b) { b ? resolve(b) : reject(new Error("blob")); }, "image/png");
      } else {
        reject(new Error("canvas"));
      }
    });
  }

  function buildSpecs(rel) {
    var keyLine = [rel.size, REQUIREMENTS].filter(Boolean).join(" \u00b7 ");
    var whats = (rel.whatsNew && rel.whatsNew.length) ? rel.whatsNew : ["This release has no separate change list. See the release notes."];
    var third = (rel.fixes && rel.fixes.length)
      ? { name: "fixes", label: "Card 3 of 3 \u00b7 fixes", eyebrow: "Fixes in " + rel.version, version: rel.version, bullets: rel.fixes.slice(0, 3), screenshot: false, index: 3, total: 3 }
      : {
          name: "install",
          label: "Card 3 of 3 \u00b7 requirements and install",
          eyebrow: "Requirements and install",
          version: rel.version,
          bullets: [
            ["v" + rel.version, rel.size, "Android 7.0+ (API 24)", "arm64-v8a, x86_64"].filter(Boolean).join(" \u00b7 "),
            "Download the APK on your phone and open the file.",
            "Allow installs from this source when Android asks."
          ],
          screenshot: false, index: 3, total: 3
        };
    return [
      { name: "version", label: "Card 1 of 3 \u00b7 the version", eyebrow: "Android app", version: rel.version, date: rel.date, keyLine: keyLine, summary: rel.summary, bullets: null, screenshot: false, index: 1, total: 3 },
      { name: "whatsnew", label: "Card 2 of 3 \u00b7 what's new", eyebrow: "What's new in " + rel.version, version: rel.version, bullets: whats, screenshot: false, index: 2, total: 3 },
      third
    ];
  }

  function fileBase(rel) {
    return "loaders-" + String(rel.version).replace(/[^0-9a-z.\-]/gi, "") + "-";
  }

  function showCards(rel, cards, single) {
    var grid = document.getElementById("share-grid");
    grid.innerHTML = "";
    cards.forEach(function (item) {
      var fig = document.createElement("figure");
      fig.className = "share-card";
      var img = document.createElement("img");
      img.src = URL.createObjectURL(item.blob);
      img.alt = item.label + " share card for LOADERS " + rel.version;
      img.loading = "lazy";
      var cap = document.createElement("figcaption");
      cap.className = "body-small caption";
      cap.textContent = item.label;
      var a = document.createElement("a");
      a.className = "btn-tonal share-save";
      a.href = img.src;
      a.download = item.filename;
      a.innerHTML = '<span class="ms" aria-hidden="true">download</span>Download PNG';
      fig.appendChild(img);
      fig.appendChild(cap);
      fig.appendChild(a);
      grid.appendChild(fig);
    });
    grid.hidden = false;
    setStatus(single ? "Card ready. Tap Download PNG to save it." : "Three cards ready. Download them in order, or post them as a set.");
  }

  function setStatus(text) {
    var el = document.getElementById("share-status");
    if (el) el.textContent = text;
  }

  var assetsCache = {};
  function getAssets(needShot) {
    var key = needShot ? "with-shot" : "no-shot";
    if (!assetsCache[key]) {
      assetsCache[key] = Promise.all([loadImage(ICON), needShot ? loadImage(SHOT) : Promise.resolve(null)]).then(function (res) {
        return { icon: res[0], shot: res[1] };
      });
    }
    return assetsCache[key];
  }

  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('700 76px "Roboto Flex"'),
      document.fonts.load('400 26px "Roboto Flex"'),
      document.fonts.load('500 20px "Roboto Flex"')
    ]).catch(function () {});
  }

  var state = { latest: null, ready: false };

  function enableShare() {
    var panel = document.getElementById("share-panel");
    if (panel) panel.hidden = false;
  }

  function specsNeedShot() {
    var specs = state.latest ? buildSpecs(state.latest) : [];
    return specs.some(function (sp) { return !!sp.screenshot; });
  }

  function runSet() {
    if (!state.latest) return;
    setStatus("Building the cards\u2026");
    var rel = state.latest;
    fontsReady()
      .then(function () { return getAssets(specsNeedShot()); })
      .then(function (assets) {
        var specs = buildSpecs(rel);
        var out = specs.map(function (s) {
          var cv = drawCard(s, assets);
          return toBlob(cv).then(function (blob) {
            return { blob: blob, label: s.label || s.eyebrow, filename: fileBase(rel) + s.name + ".png" };
          });
        });
        return Promise.all(out);
      })
      .then(function (cards) { showCards(rel, cards, false); })
      .catch(function () { setStatus("The cards could not be drawn in this browser."); });
  }

  function runSingle() {
    if (!state.latest) return;
    setStatus("Building the card\u2026");
    var rel = state.latest;
    fontsReady()
      .then(function () { return getAssets(false); })
      .then(function (assets) {
        var cv = drawCard({
          eyebrow: "Android app",
          version: rel.version,
          date: rel.date,
          keyLine: [rel.size, REQUIREMENTS].filter(Boolean).join(" \u00b7 "),
          summary: rel.summary,
          bullets: null,
          screenshot: false,
          index: 1,
          total: 1
        }, assets);
        return toBlob(cv).then(function (blob) {
          return [{ blob: blob, label: "Share card", filename: fileBase(rel) + "share.png" }];
        });
      })
      .then(function (cards) { showCards(rel, cards, true); })
      .catch(function () { setStatus("The card could not be drawn in this browser."); });
  }

  function initShare() {
    var single = document.getElementById("card-single");
    var set = document.getElementById("card-set");
    if (single) single.addEventListener("click", runSingle);
    if (set) set.addEventListener("click", runSet);
  }

  function start() {
    enableShare();
    initShare();
    var vl = document.getElementById("version-list");
    if (vl && vl.getAttribute("data-static") === "true") {
      // Arabic pages keep their translated markup unless a release carries an
      // Arabic section (--- ar ---) in its body on GitHub.
      loadReleases()
        .then(function (list) {
          var ar = list.filter(function (r) { return r.arSummary; });
          if (ar.length) {
            renderVersionsAr(ar);
            state.latest = ar[0];
          } else {
            state.latest = fallbackRelease();
          }
          state.ready = true;
        })
        .catch(function () {
          state.latest = fallbackRelease();
          state.ready = true;
        });
      return;
    }
    loadReleases()
      .then(function (list) {
        state.latest = list[0];
        state.ready = true;
        renderVersions(list);
      })
      .catch(function () {
        state.latest = fallbackRelease();
        state.ready = true;
        var ol = document.getElementById("version-list");
        if (ol) ol.setAttribute("data-source", "fallback");
      })
      .then(function () {});
  }

  // debug hook: lets a local test page draw the same cards at full size
  window.__loadersCards = {
    drawCard: drawCard,
    getAssets: getAssets,
    fontsReady: fontsReady,
    buildSpecs: buildSpecs,
    parseRelease: parseRelease,
    fallbackRelease: fallbackRelease,
    state: state
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
