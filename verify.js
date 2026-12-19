/* Verified-commit badge.
   Each .verify[data-repo] slot asks the GitHub API for that repo's latest
   commit and shows a badge only when GitHub itself reports the commit as
   verified. The badge links to the commit, where GitHub shows the Verified
   state. Nothing is drawn when the commit is unsigned, the request fails, or
   the rate limit is hit, so the badge never claims more than GitHub does. */
(function () {
  "use strict";

  var API = "https://api.github.com/repos/";
  var CACHE = "verify.v1";
  var TTL = 6 * 60 * 60 * 1000;
  var slots = [].slice.call(document.querySelectorAll(".verify[data-repo]"));
  if (!slots.length || !window.fetch) return;

  function read() {
    try { return JSON.parse(window.localStorage.getItem(CACHE) || "{}") || {}; }
    catch (e) { return {}; }
  }

  function write(all) {
    try { window.localStorage.setItem(CACHE, JSON.stringify(all)); } catch (e) {}
  }

  function short(sha) { return String(sha || "").slice(0, 7); }

  function day(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    try {
      return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
    } catch (e) { return ""; }
  }

  function paint(slot, rec) {
    if (!rec || rec.verified !== true || !rec.sha || !rec.repo) return;
    var a = document.createElement("a");
    a.className = "verify-badge";
    a.href = "https://github.com/" + rec.repo + "/commit/" + rec.sha;
    a.target = "_blank";
    a.rel = "noopener";
    var label = "Verified commit " + short(rec.sha) +
      (rec.date ? " from " + day(rec.date) : "") + " in " + rec.repo;
    a.title = label;
    a.setAttribute("aria-label", label + " (opens the commit on GitHub)");
    a.innerHTML = '<span class="ms" aria-hidden="true">verified</span>';
    slot.appendChild(a);
    slot.classList.add("is-on");
  }

  function fetchLatest(repo) {
    return fetch(API + repo + "/commits?per_page=1", {
      headers: { Accept: "application/vnd.github+json" }
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (list) {
      var c = list && list[0];
      if (!c || !c.sha || !c.commit) return null;
      var v = c.commit.verification || {};
      return {
        repo: repo,
        sha: c.sha,
        verified: v.verified === true,
        reason: v.reason || "",
        date: (c.commit.committer && c.commit.committer.date) || "",
        ts: Date.now()
      };
    });
  }

  var cached = read();
  var now = Date.now();

  slots.forEach(function (slot) {
    var repo = slot.getAttribute("data-repo");
    var hit = cached[repo];

    if (hit && hit.sha && (now - (hit.ts || 0) < TTL)) {
      paint(slot, hit);
      return;
    }

    fetchLatest(repo).then(function (rec) {
      if (!rec) return;
      var all = read();
      all[repo] = rec;
      write(all);
      paint(slot, rec);
    }).catch(function () {
      /* A cached verified commit is still a true statement about that commit. */
      if (hit && hit.sha) paint(slot, hit);
    });
  });
})();
