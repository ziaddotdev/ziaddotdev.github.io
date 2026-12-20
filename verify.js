/* Verified-commit badge.
   Each .verify[data-repo] slot asks the GitHub API for that repo's latest
   commit. The badge shows the state GitHub reports, and clicking it reveals
   the commit and GitHub's verification verdict in place on the page: nothing
   links out, and nothing is drawn while the answer is unknown. */
(function () {
  "use strict";

  var API = "https://api.github.com/repos/";
  var CACHE = "verify.v2";
  var TTL = 6 * 60 * 60 * 1000;
  var slots = [].slice.call(document.querySelectorAll(".verify[data-repo]"));
  if (!slots.length || !window.fetch) return;

  var seq = 0;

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

  function verdict(rec) {
    if (rec.verified === true) {
      return {
        icon: "verified",
        ok: true,
        state: "Verified by GitHub",
        note: rec.reason === "valid"
          ? "Signed commit, and GitHub accepts the signature."
          : "GitHub accepts the signature on this commit."
      };
    }
    return {
      icon: "gpp_maybe",
      ok: false,
      state: "Not verified by GitHub",
      note: rec.reason === "unsigned"
        ? "The latest commit is not signed, so GitHub does not mark it verified."
        : "GitHub does not accept the signature on this commit (" + (rec.reason || "unknown") + ")."
    };
  }

  function line(cls, text) {
    var p = document.createElement("p");
    p.className = cls;
    if (text != null) p.textContent = text;
    return p;
  }

  function buildPanel(rec) {
    var v = verdict(rec);
    var panel = document.createElement("div");
    panel.className = "verify-panel" + (v.ok ? "" : " is-no");
    panel.id = "verify-panel-" + (++seq);
    panel.hidden = true;

    var head = line("vp-head");
    var icon = document.createElement("span");
    icon.className = "vp-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = '<svg class="ms ico" aria-hidden="true" focusable="false"><use href="#i-' + v.icon + '"/></svg>';
    var state = document.createElement("span");
    state.className = "vp-state";
    state.textContent = v.state;
    head.appendChild(icon);
    head.appendChild(state);
    panel.appendChild(head);

    var commit = line("vp-commit");
    var sha = document.createElement("span");
    sha.className = "vp-sha";
    sha.textContent = short(rec.sha);
    commit.appendChild(sha);
    var when = day(rec.date);
    if (when) {
      var d = document.createElement("span");
      d.className = "vp-date";
      d.textContent = " \u00b7 " + when;
      commit.appendChild(d);
    }
    panel.appendChild(commit);

    if (rec.message) panel.appendChild(line("vp-msg", rec.message));
    panel.appendChild(line("vp-note", v.note));
    return panel;
  }

  function mount(slot, rec) {
    if (slot.getAttribute("data-mounted")) return;
    slot.setAttribute("data-mounted", "1");

    var row = slot.closest(".title-row") || slot.parentNode;
    var panel = buildPanel(rec);
    row.parentNode.insertBefore(panel, row.nextSibling);

    var v = verdict(rec);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "verify-badge" + (v.ok ? "" : " is-no");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", panel.id);
    btn.setAttribute("aria-label", v.state + " \u2014 show the latest commit for " + rec.repo);
    btn.title = v.state + " \u2014 latest commit " + short(rec.sha);
    btn.innerHTML = '<svg class="ms ico" aria-hidden="true" focusable="false"><use href="#i-' + v.icon + '"/></svg>';
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    slot.appendChild(btn);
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
        message: String(c.commit.message || "").split("\n")[0].trim(),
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
      mount(slot, hit);
      return;
    }

    fetchLatest(repo).then(function (rec) {
      if (!rec) return;
      var all = read();
      all[repo] = rec;
      write(all);
      mount(slot, rec);
    }).catch(function () {
      /* A cached commit is still a true statement about that commit. */
      if (hit && hit.sha) mount(slot, hit);
    });
  });
})();
