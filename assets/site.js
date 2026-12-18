(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }

  /* theme: white by default; dark is the visitor's choice and is remembered */
  var toggle = $(".theme-toggle");
  function isDark() { return root.getAttribute("data-mode") === "dark"; }
  function labelToggle() { if (toggle) { toggle.setAttribute("aria-label", isDark() ? "Switch to light theme" : "Switch to dark theme"); } }
  if (toggle) {
    labelToggle();
    toggle.addEventListener("click", function () {
      var next = isDark() ? "light" : "dark";
      if (next === "dark") { root.setAttribute("data-mode", "dark"); } else { root.removeAttribute("data-mode"); }
      try { localStorage.setItem("is-theme", next); } catch (e) { /* storage unavailable */ }
      labelToggle();
    });
  }

  /* header: hairline and reading progress */
  var header = $("#site-header"), bar = $(".progress");
  function onScrollHeader() {
    if (!header) { return; }
    header.classList.toggle("is-stuck", window.scrollY > 8);
    if (bar) {
      var max = doc.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, window.scrollY / max) : 0).toFixed(4) + ")";
    }
  }
  onScrollHeader();
  window.addEventListener("scroll", onScrollHeader, { passive: true });

  /* mega menus */
  var navBtns = $$(".nav__btn");
  var openBtn = null, hoverTimer = null;
  function panelFor(btn) { return doc.getElementById(btn.getAttribute("aria-controls")); }
  function closeMega(returnFocus) {
    if (!openBtn) { return; }
    var p = panelFor(openBtn);
    openBtn.setAttribute("aria-expanded", "false");
    if (p) { p.classList.remove("is-open"); }
    if (returnFocus) { openBtn.focus(); }
    openBtn = null;
    header.classList.remove("is-open");
  }
  function openMega(btn) {
    if (openBtn === btn) { return; }
    closeMega(false);
    var p = panelFor(btn);
    if (!p) { return; }
    btn.setAttribute("aria-expanded", "true");
    p.classList.add("is-open");
    header.classList.add("is-open");
    openBtn = btn;
  }
  navBtns.forEach(function (btn) {
    var p = panelFor(btn);
    btn.addEventListener("click", function () { if (openBtn === btn) { closeMega(false); } else { openMega(btn); } });
    btn.addEventListener("keydown", function (e) {
      var first = p && $("a", p);
      if (e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey && openBtn === btn)) {
        if (!first) { return; }
        e.preventDefault(); openMega(btn); first.focus();
      }
    });
    if (p) {
      p.addEventListener("keydown", function (e) {
        if (e.key !== "Tab") { return; }
        var links = $$("a", p), i = links.indexOf(doc.activeElement);
        if (e.shiftKey && i === 0) { e.preventDefault(); btn.focus(); }
        else if (!e.shiftKey && i === links.length - 1) {
          var all = $$(".nav__link, .nav__btn, .header-tools a, .header-tools button"), next = all[all.indexOf(btn) + 1];
          if (next) { e.preventDefault(); closeMega(false); next.focus(); }
        }
      });
    }
    btn.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") { return; }
      clearTimeout(hoverTimer); hoverTimer = setTimeout(function () { openMega(btn); }, 90);
    });
    btn.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") { return; }
      clearTimeout(hoverTimer); hoverTimer = setTimeout(function () { closeMega(false); }, 220);
    });
    if (p) {
      p.addEventListener("pointerenter", function () { clearTimeout(hoverTimer); });
      p.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "mouse") { return; }
        clearTimeout(hoverTimer); hoverTimer = setTimeout(function () { closeMega(false); }, 220);
      });
    }
  });
  doc.addEventListener("click", function (e) { if (openBtn && header && !header.contains(e.target)) { closeMega(false); } });
  if (header) {
    header.addEventListener("focusout", function () {
      setTimeout(function () { if (openBtn && !header.contains(doc.activeElement)) { closeMega(false); } }, 0);
    });
  }

  /* mobile drawer with drill-down views */
  var drawer = $("#drawer"), menuBtn = $(".menu-btn");
  function showView(name, back) {
    $$(".dview", drawer).forEach(function (v) {
      var on = v.getAttribute("data-view") === name;
      v.classList.toggle("is-active", on);
      v.classList.toggle("is-left", !on && v.getAttribute("data-view") === "root" && name !== "root");
      if (on) {
        var target = back ? $('[data-to="' + back + '"]', v) : $("a, button", v);
        if (target) { setTimeout(function () { target.focus(); }, 60); }
      }
    });
  }
  function openDrawer() {
    drawer.classList.add("is-open");
    menuBtn.setAttribute("aria-expanded", "true");
    doc.body.style.overflow = "hidden";
    showView("root");
  }
  function closeDrawer() {
    if (!drawer.classList.contains("is-open")) { return; }
    drawer.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
    doc.body.style.overflow = "";
    menuBtn.focus();
  }
  if (drawer && menuBtn) {
    menuBtn.addEventListener("click", openDrawer);
    drawer.addEventListener("click", function (e) {
      var t = e.target.closest("[data-close], [data-to]");
      if (!t) { return; }
      if (t.hasAttribute("data-close")) { closeDrawer(); return; }
      var from = t.closest(".dview").getAttribute("data-view");
      showView(t.getAttribute("data-to"), t.classList.contains("back") ? from : null);
    });
    drawer.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") { return; }
      var items = $$("a[href], button", drawer).filter(function (el) {
        var v = el.closest(".dview"); return el.offsetParent !== null && (!v || v.classList.contains("is-active"));
      });
      if (!items.length) { return; }
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    window.matchMedia("(min-width: 70rem)").addEventListener("change", function (m) { if (m.matches) { closeDrawer(); } });
  }
  doc.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") { return; }
    if (drawer && drawer.classList.contains("is-open")) { closeDrawer(); } else { closeMega(true); }
  });

  /* audit trail rail: sections are checked off as they are read */
  var trail = $(".trail");
  if (trail) {
    var stops = $$("a", trail).map(function (a) { return { a: a, el: doc.getElementById(a.getAttribute("href").slice(1)) }; }).filter(function (s) { return s.el; });
    var fill = $(".trail__fill", trail), lastIdx = -1;
    var markTrail = function () {
      var mid = window.innerHeight * 0.45, idx = 0;
      stops.forEach(function (s, i) { if (s.el.getBoundingClientRect().top <= mid) { idx = i; } });
      if (window.innerHeight + window.scrollY >= doc.documentElement.scrollHeight - 4) { idx = stops.length - 1; }
      if (idx === lastIdx) { return; }
      lastIdx = idx;
      stops.forEach(function (s, i) {
        s.a.classList.toggle("is-done", i < idx);
        s.a.classList.toggle("is-current", i === idx);
        if (i === idx) { s.a.setAttribute("aria-current", "true"); } else { s.a.removeAttribute("aria-current"); }
      });
      if (fill) { fill.style.setProperty("--p", (idx / Math.max(1, stops.length - 1)).toFixed(3)); }
    };
    markTrail();
    window.addEventListener("scroll", markTrail, { passive: true });
    window.addEventListener("resize", markTrail);
  }

  /* number counters */
  function count(el) {
    var to = parseFloat(el.getAttribute("data-count"));
    if (reduce.matches || isNaN(to)) { return; }
    var start = null, dur = 1100;
    function step(ts) {
      if (start === null) { start = ts; }
      var p = Math.min(1, (ts - start) / dur), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(to * eased));
      if (p < 1) { requestAnimationFrame(step); }
    }
    el.textContent = "0";
    requestAnimationFrame(step);
  }

  /* reveals: only content that starts below the fold is held back */
  var reveals = $$(".reveal"), lives = $$("[data-live]"), counters = $$("[data-count]");
  if ("IntersectionObserver" in window) {
    var vh = window.innerHeight;
    if (!reduce.matches) {
      reveals.forEach(function (el) { if (el.getBoundingClientRect().top > vh * 0.92) { el.classList.add("pre"); } });
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) { return; }
        var el = en.target;
        if (el.classList.contains("pre")) {
          el.classList.add("entering"); el.classList.remove("pre");
          setTimeout(function () { el.classList.remove("entering"); }, 1400);
        }
        if (el.hasAttribute("data-live")) { el.classList.add("is-live"); }
        if (el.hasAttribute("data-count")) { count(el); }
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.concat(lives, counters).forEach(function (el) { io.observe(el); });
  }

  /* dashboards tilt gently toward the pointer */
  if (!reduce.matches && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    $$("[data-tilt]").forEach(function (el) {
      var box = el.parentNode;
      box.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = "rotateX(" + (-y * 5).toFixed(2) + "deg) rotateY(" + (x * 6).toFixed(2) + "deg) translateZ(0)";
      });
      box.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* ---------- shared helpers for the demo forms ---------- */
  function toast(msg) {
    var t = $(".toast");
    if (!t) { t = doc.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); doc.body.appendChild(t); }
    t.textContent = msg; t.classList.add("is-on");
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("is-on"); }, 3200);
  }
  $$("[data-toast]").forEach(function (b) { b.addEventListener("click", function () { toast(b.getAttribute("data-toast")); }); });
  $$("[data-print]").forEach(function (b) { b.addEventListener("click", function () { window.print(); }); });
  function shown(el) { return !el.disabled && !el.closest("[hidden]") && el.getClientRects().length > 0; }
  function setErr(c, msg) {
    var e = doc.getElementById(c.id + "-err");
    if (msg) { c.setAttribute("aria-invalid", "true"); } else { c.removeAttribute("aria-invalid"); }
    if (e) { e.textContent = msg; if (c.getAttribute("aria-describedby") !== e.id) { c.setAttribute("aria-describedby", e.id); } }
  }
  function validate(form) {
    var bad = [], seen = {};
    $$("[required]", form).forEach(function (c) {
      if (!shown(c)) { setErr(c, ""); return; }
      var ok = true, msg = "", v = (c.value || "").trim();
      if (c.type === "checkbox") { ok = c.checked; msg = c.getAttribute("data-msg") || "Tick this box to continue."; }
      else if (c.type === "radio") {
        if (seen[c.name]) { return; } seen[c.name] = 1;
        ok = !!form.querySelector('input[name="' + c.name + '"]:checked'); msg = "Choose one option.";
      }
      else if (!v) { ok = false; msg = c.getAttribute("data-msg") || (c.tagName === "SELECT" ? "Choose an option." : "Fill in this field."); }
      else if (c.type === "email" && !EMAIL.test(v)) { ok = false; msg = "Enter an email address, like name@organization.org."; }
      setErr(c, ok ? "" : msg);
      if (!ok) { bad.push(c); }
    });
    var chips = $$("[data-need-one]", form);
    chips.forEach(function (fs) {
      if (!shown(fs)) { return; }
      var e = $(".ferr", fs), any = $$("input:checked", fs).length > 0;
      if (e) { e.textContent = any ? "" : fs.getAttribute("data-need-one"); }
      if (!any) { bad.push($("input", fs)); }
    });
    if (bad.length) { bad[0].focus(); return false; }
    return true;
  }
  function echo(box, form) {
    $$("[data-echo]", box).forEach(function (el) {
      var f = form.elements[el.getAttribute("data-echo")];
      if (f && f.value && f.value.trim()) { el.textContent = f.value.trim(); }
    });
  }
  /* clear an error as soon as the visitor fixes the field */
  doc.addEventListener("input", function (e) { if (e.target.getAttribute && e.target.getAttribute("aria-invalid") === "true") { setErr(e.target, ""); } });
  doc.addEventListener("change", function (e) { if (e.target.getAttribute && e.target.getAttribute("aria-invalid") === "true") { setErr(e.target, ""); } });

  /* ---------- website API: forms, demo booking, webinars, and the free checks ----------
     Everything goes to the IntegrityShield website API (Google Apps Script, owned by marketing.ops@sureshield.ai).
     Secrets stay in the script's properties; this file only knows the public web app address and the reCAPTCHA site key. */
  var API_URL = "https://script.google.com/macros/s/AKfycbz8rC4hShIdEPv7Fr7Wi8zwRTmM-8fGBQbkDDeAHmm9r_EtSYXt50ZGo2hqJLHWoEzAWw/exec";
  var RC_KEY = "6LdjiRsuAAAAAIBdpgz_2bP_bBNXQpsu3HUNI_Sq";
  var WEB_CSV = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSOXZvgPuhf7kIVA870sTt7bUAfBIDlRsCLa3C8JUIiioIS4gzp9iYcIBJNroxpY1QvOa9o6IFA97CU/pub?gid=1048252422&single=true&output=csv";
  var PHONE = "1-800-604-1354", FREE_RUNS = 10;
  var T0 = typeof WeakMap === "function" ? new WeakMap() : null;
  doc.addEventListener("focusin", function (e) { var f = e.target && e.target.form; if (f && T0 && !T0.has(f)) { T0.set(f, Date.now()); } });
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function assign(o, p) { for (var k in p) { if (Object.prototype.hasOwnProperty.call(p, k)) { o[k] = p[k]; } } return o; }
  function utm() { var q = new URLSearchParams(location.search), o = []; ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) { if (q.get(k)) { o.push(k + "=" + q.get(k)); } }); return o.join("&"); }
  function api(body, params) {
    if (!API_URL || !window.fetch) { return Promise.resolve({ ok: false, status: 0, data: {} }); }
    var url = params ? API_URL + "?" + new URLSearchParams(params).toString() : API_URL;
    var init = body ? { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body), redirect: "follow" } : { redirect: "follow" };
    var ctl = typeof AbortController === "function" ? new AbortController() : null, timer = null;
    if (ctl) { init.signal = ctl.signal; timer = setTimeout(function () { ctl.abort(); }, body ? 30000 : 9000); }
    return fetch(url, init).then(function (r) {
      clearTimeout(timer);
      return r.json().catch(function () { return {}; }).then(function (d) { var st = r.ok ? (+d.status || 200) : r.status; return { ok: st >= 200 && st < 300, status: st, data: d || {} }; });
    }).catch(function () { clearTimeout(timer); return { ok: false, status: 0, data: {} }; });
  }
  function common(form) { return { page: location.pathname + location.hash, utm: utm(), ms: T0 && T0.has(form) ? Date.now() - T0.get(form) : 0, website: form.elements.ish_trap_x ? form.elements.ish_trap_x.value : "" }; }
  function fv(form, n) { var f = form.elements[n]; return f && !f.disabled && typeof f.value === "string" ? f.value.trim() : ""; }
  function nl(form) { var c = form.elements.newsletter; return !!(c && c.checked); }
  function failMsg(r) {
    if (r && r.status === 429) { return "We’ve had an unusual number of messages today. Please try again tomorrow, or call " + PHONE + "."; }
    if (r && r.status === 400) { return (r.data && r.data.message) || "Check your details and try again."; }
    return "We couldn’t send this just now. Please try again, or call " + PHONE + ".";
  }
  function busy(form, on, label) {
    var b = $('button[type="submit"]', form); if (!b) { return; }
    if (on) { b._t = b.textContent; b.textContent = label || "Sending…"; b.disabled = true; } else { if (b._t) { b.textContent = b._t; } b.disabled = false; }
  }
  var WEB = { next: null };
  function payload(form) {
    var kind = form.getAttribute("data-send"), c = common(form), base = { fn: "form", email: fv(form, "email"), newsletter: nl(form) };
    if (kind === "newsletter") { return assign(assign(base, { kind: "webinar-alert", newsletter: true, topic: "Newsletter sign-up" }), c); }
    if (kind === "contact") { return assign(assign(base, { kind: "contact", name: fv(form, "name"), org: fv(form, "org"), phone: fv(form, "phone"), topic: fv(form, "topic"), message: fv(form, "msg") }), c); }
    if (kind === "enterprise") {
      var sols = $$('input[name="sols"]:checked', form).map(function (x) { return x.value.toUpperCase(); });
      return assign(assign(base, { kind: "enterprise", name: fv(form, "name"), org: fv(form, "org"), phone: fv(form, "phone"), topic: "Enterprise inquiry" + (sols.length ? ": " + sols.join(", ") : ""), message: fv(form, "msg") }), c);
    }
    if (kind === "partner") {
      return assign(assign(base, { kind: "contact", name: fv(form, "name"), org: fv(form, "company"), topic: "Partner application: " + (fv(form, "type") || "not specified"),
        message: [fv(form, "about"), fv(form, "url") ? "Website: " + fv(form, "url") : ""].filter(Boolean).join("\n\n") }), c);
    }
    if (kind === "webinar-alert") { return assign(assign(base, { kind: "webinar-alert", industry: fv(form, "industry") }), c); }
    if (kind === "webinar") {
      var n = WEB.next;
      return assign(assign(base, { kind: "webinar", name: fv(form, "first"), org: fv(form, "org"), sessionStart: n ? n.start.toISOString() : "", topic: n ? n.topic : "Next IntegrityShield webinar (date to be announced)" }), c);
    }
    return null;
  }
  function send(form) { var p = payload(form); return p ? api(p) : Promise.resolve({ ok: true }); }

  /* footer newsletter */
  $$("form[data-form]").forEach(function (form) {
    var box = form.parentNode, err = $(".field-error", form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = form.elements.email, consent = form.elements.consent, msg = "";
      if (email && !EMAIL.test(email.value.trim())) { msg = "Enter a work email address, like name@organization.org."; email.setAttribute("aria-invalid", "true"); email.focus(); }
      else if (consent && !consent.checked) { msg = "Tick the box to agree before signing up."; if (email) { email.removeAttribute("aria-invalid"); } consent.focus(); }
      if (err) { err.textContent = msg; }
      if (msg || form._busy) { return; }
      form._busy = true; busy(form, true, "Signing up…");
      send(form).then(function (r) {
        form._busy = false; busy(form, false);
        if (!r.ok) { if (err) { err.textContent = failMsg(r); } return; }
        $$("[data-echo]", box).forEach(function (el) { var f = form.elements[el.getAttribute("data-echo")]; el.textContent = f ? f.value.trim() : ""; });
        box.classList.add("is-done");
      });
    });
  });

  /* forms that end in a success panel */
  $$("form[data-validate]").forEach(function (form) {
    form.setAttribute("novalidate", "");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form._busy || !validate(form)) { return; }
      var box = form.closest(".formbox") || form.parentNode, err = $(".send-err", box);
      if (err) { err.hidden = true; }
      var done = function () {
        echo(box, form);
        box.classList.add("is-done");
        var d = $(".done", box); if (d) { d.setAttribute("tabindex", "-1"); d.focus({ preventScroll: true }); d.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "center" }); }
      };
      if (!form.hasAttribute("data-send")) { done(); return; }
      form._busy = true; busy(form, true);
      send(form).then(function (r) {
        form._busy = false; busy(form, false);
        if (r.ok) { done(); } else if (err) { err.textContent = failMsg(r); err.hidden = false; err.focus && err.setAttribute("tabindex", "-1"); }
      });
    });
  });
  $$("[data-again]").forEach(function (b) {
    b.addEventListener("click", function () {
      var box = b.closest(".formbox"); if (!box) { return; }
      box.classList.remove("is-done");
      var f = $("form", box); if (f) { f.reset(); var first = $("input:not([type=hidden]):not([name=ish_trap_x]), select, textarea", f); if (first) { first.focus(); } }
    });
  });

  /* ---------- webinar schedule (published Google Sheet) ---------- */
  function csvRows(text) {
    var rows = [], row = [], cell = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else { q = false; } } else { cell += ch; } }
      else if (ch === '"') { q = true; }
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") { i++; } row.push(cell); rows.push(row); row = []; cell = ""; }
      else { cell += ch; }
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ""; }); });
  }
  function wDate(v) {
    v = (v || "").trim(); var m;
    if ((m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) { return [+m[1], +m[2] - 1, +m[3]]; }
    if ((m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) { return [+m[3], +m[1] - 1, +m[2]]; }
    var t = Date.parse(v); if (!isNaN(t)) { var d = new Date(t); return [d.getFullYear(), d.getMonth(), d.getDate()]; }
    return null;
  }
  function wTime(v) {
    v = (v || "").trim();
    var m = v.match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([ap])\.?m?\.?$/i) || v.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
    if (!m) { return null; }
    var h = +m[1], mi = +(m[2] || 0), ap = m[3] && m[3].toLowerCase();
    if (ap === "p" && h < 12) { h += 12; } if (ap === "a" && h === 12) { h = 0; }
    return h > 23 || mi > 59 ? null : [h, mi];
  }
  function webNext(text) {
    var rows = csvRows(text); if (rows.length < 2) { return null; }
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    var col = function (re) { for (var i = 0; i < head.length; i++) { if (re.test(head[i])) { return i; } } return -1; };
    var C = { show: col(/^show|publish|visible/), date: col(/^date/), time: col(/time/), dur: col(/duration|length|min/), topic: col(/topic|title/), desc: col(/desc|summary|about/) };
    var g = function (r, k) { return C[k] >= 0 ? (r[C[k]] || "").trim() : ""; };
    var now = Date.now();
    return rows.slice(1).map(function (r) {
      var d = wDate(g(r, "date")), t = wTime(g(r, "time")), dur = Math.max(15, Math.min(480, parseInt(g(r, "dur"), 10) || 60));
      if (!d || !t || !g(r, "topic")) { return null; }
      var start = etInstant(d[0], d[1], d[2], t[0], t[1]);
      return { show: C.show < 0 ? true : /^(yes|y|true|1|x|show)$/i.test(g(r, "show")), topic: g(r, "topic"), desc: g(r, "desc"), dur: dur, start: start, end: new Date(start.getTime() + dur * 60000) };
    }).filter(function (w) { return w && w.show && w.end.getTime() > now; }).sort(function (a, b) { return a.start - b.start; })[0] || null;
  }
  if ($("[data-web-date]") && window.fetch) {
    fetch(WEB_CSV).then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) {
      var n = t && webNext(t); if (!n) { return; }
      WEB.next = n;
      $$("[data-web-date]").forEach(function (el) { el.textContent = n.start.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }); });
      $$("[data-web-time]").forEach(function (el) { el.textContent = n.start.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", timeZoneName: "short" }); });
      $$("[data-web-format]").forEach(function (el) { el.textContent = n.dur + " minutes, online"; });
      $$("[data-web-topic]").forEach(function (el) { el.innerHTML = "<strong>" + esc(n.topic) + "</strong>" + (n.desc ? " " + esc(n.desc) : ""); el.hidden = false; });
      $$("#h-next").forEach(function (h) { h.textContent = "Next session: " + n.topic; });
    }).catch(function () { /* schedule unavailable: the page keeps its "being scheduled" copy */ });
  }

  /* ---------- reCAPTCHA for the free checks ---------- */
  var rcQueue = [], rcState = "idle";
  window.isRcReady = function () { rcState = "ready"; rcQueue.splice(0).forEach(function (fn) { fn(); }); };
  function rcLoad(cb) {
    if (rcState === "ready" && window.grecaptcha && grecaptcha.render) { cb(); return; }
    rcQueue.push(cb);
    if (rcState !== "idle") { return; }
    rcState = "loading";
    var s = doc.createElement("script");
    s.src = "https://www.google.com/recaptcha/api.js?onload=isRcReady&render=explicit"; s.async = true; s.defer = true;
    s.onerror = function () { rcState = "failed"; $$("[data-rc-msg]").forEach(function (m) { m.textContent = "The security check couldn’t load. Refresh the page to try again, or call " + PHONE + "."; }); };
    doc.head.appendChild(s);
  }
  function rcMount(form) {
    var wrap = $("[data-recaptcha]", form); if (!wrap || wrap._mounted) { return; }
    wrap._mounted = true;
    rcLoad(function () {
      try {
        form._rc = grecaptcha.render($("[data-rc-box]", wrap), { sitekey: RC_KEY, theme: isDark() ? "dark" : "light" });
        wrap.classList.add("is-ready");
      } catch (err) { var m = $("[data-rc-msg]", wrap); if (m) { m.textContent = "The security check couldn’t load. Refresh the page to try again."; } }
    });
  }
  function rcToken(form) { try { return form._rc != null ? grecaptcha.getResponse(form._rc) : ""; } catch (e) { return ""; } }
  function rcReset(form) { try { if (form._rc != null) { grecaptcha.reset(form._rc); } } catch (e) { /* ignore */ } }
  function visitor() {
    var v = "";
    try { v = localStorage.getItem("is-vid") || ""; } catch (e) { /* no storage */ }
    if (!/^[a-f0-9]{24}$/.test(v)) {
      var a = new Uint8Array(12); (window.crypto || window.msCrypto).getRandomValues(a);
      v = Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      try { localStorage.setItem("is-vid", v); } catch (e) { /* no storage */ }
    }
    return v;
  }
  function runsLeft(kind) { try { var n = localStorage.getItem("is-runs-" + kind); return n == null ? FREE_RUNS : Math.max(0, +n); } catch (e) { return FREE_RUNS; } }
  function setRuns(kind, n) { try { localStorage.setItem("is-runs-" + kind, String(n)); } catch (e) { /* no storage */ } }

  /* ---------- free checks: live where the website API supports them, sample data otherwise ---------- */
  var SOURCES = null;
  function loadSources() {
    if (!SOURCES) { SOURCES = api(null, { fn: "sources" }).then(function (r) { return r.ok && r.data && r.data.sources ? r.data.sources : null; }); }
    return SOURCES;
  }
  function dl(rows) { return "<dl>" + rows.filter(function (r) { return r[1]; }).map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl>"; }
  function leadBox(kind, ref) {
    return '<form class="lres__lead" data-lead="' + esc(kind) + '" data-ref="' + esc(ref || "") + '" novalidate><p><strong>Want this as a report?</strong> We’ll email it to you, and a specialist can walk you through what it means.</p>' +
      '<div class="fgrid"><div class="field"><label class="fl" for="ld-' + kind + '-name">Name</label><input id="ld-' + kind + '-name" name="name" autocomplete="name" required></div>' +
      '<div class="field"><label class="fl" for="ld-' + kind + '-email">Work email</label><input id="ld-' + kind + '-email" name="email" type="email" autocomplete="email" required></div>' +
      '<div class="field f--wide"><label class="fl" for="ld-' + kind + '-org">Organization</label><input id="ld-' + kind + '-org" name="org" autocomplete="organization"></div></div>' +
      '<div class="factions"><button class="btn btn--small" type="submit">Email me the report</button><span class="fnote" data-lead-msg role="status"></span></div></form>';
  }
  doc.addEventListener("submit", function (e) {
    var f = e.target.closest && e.target.closest("form[data-lead]"); if (!f) { return; }
    e.preventDefault();
    var msg = $("[data-lead-msg]", f), name = fv(f, "name"), email = fv(f, "email");
    if (!name || !EMAIL.test(email)) { msg.textContent = "Add your name and a work email."; return; }
    busy(f, true);
    api({ fn: "lead", kind: f.getAttribute("data-lead"), name: name, email: email, org: fv(f, "org"), ref: f.getAttribute("data-ref") || location.href, website: "" }).then(function (r) {
      busy(f, false);
      if (r.ok) { f.innerHTML = '<p role="status"><strong>Thanks, ' + esc(name.split(" ")[0]) + '.</strong> We’ll send the report to ' + esc(email) + " shortly.</p>"; }
      else { msg.textContent = failMsg(r); }
    });
  });
  function renderSanctions(d, who) {
    var m = d.matches || [];
    if (!m.length) { return '<div class="lres"><p class="lres__sum"><span class="st">No matches</span>No record for ' + esc(who) + " on the sanctions and exclusion lists we searched.</p>" + '<p class="lres__note">Checked ' + new Date(d.checkedAt || Date.now()).toLocaleString() + ". A clean result is true for today. IntegrityShield rechecks every record every night.</p></div>"; }
    return '<div class="lres"><p class="lres__sum"><span class="st st--flag">' + d.count + " possible match" + (d.count === 1 ? "" : "es") + "</span>Review the details before you act. A name match is not a confirmed identity.</p>" +
      m.map(function (x) {
        return '<div class="lres__card"><h4>' + esc(x.name || who) + (x.match != null ? ' <span class="st st--plain">' + Math.round(x.match) + "% match</span>" : "") + (x.expired ? ' <span class="st st--plain">Expired</span>' : "") + "</h4>" +
          dl([["List", x.source], ["Agency", x.agency], ["Program", x.program], ["Type", x.type], ["Detail", x.detail], ["Action", x.action], ["Date", x.date], ["Ends", x.expires], ["Location", x.place], ["Also known as", x.dba]]) + "</div>";
      }).join("") + "</div>";
  }
  function renderLicenses(d, who) {
    var L = d.licenses || [];
    var src = esc(d.authority || "the licensing board") + (d.state ? ", " + esc(d.state) : "");
    if (!L.length) { return '<div class="lres"><p class="lres__sum"><span class="st st--plain">Not found</span>No license for ' + esc(who) + " at " + src + ".</p><p class=\"lres__note\">Check the spelling or try the license number. Some boards list people under their full legal name.</p></div>"; }
    return '<div class="lres"><p class="lres__sum"><span class="st">' + d.count + " license" + (d.count === 1 ? "" : "s") + " found</span>at " + src + "</p>" +
      L.map(function (x) {
        var bad = x.discipline || x.complaint;
        var tag = bad ? '<span class="st st--bad">' + (x.discipline ? "Disciplinary action on record" : "Complaint on record") + "</span>" : '<span class="st">' + esc(x.status || "On record") + "</span>";
        var conduct = (x.conduct || []).map(function (c) { return [c.type || "Board action", [c.action, c.date, c.caseNumber].filter(Boolean).join(" · ")]; });
        return '<div class="lres__card"><h4>' + esc(x.name || who) + " " + tag + "</h4>" +
          dl([["Profession", x.profession], ["License", x.license], ["Status", x.status], ["Issued", x.issued], ["Expires", x.expires], ["Board data as of", x.dataAsOf]].concat(conduct)) + "</div>";
      }).join("") + (d.report ? '<p class="lres__more"><a class="linkbtn" href="' + esc(d.report) + '" target="_blank" rel="noopener">Open the board’s record (PDF)</a></p>' : "") + "</div>";
  }
  function licFields(form, src) {
    var box = $("[data-lic-extra]", form), skip = { firstName: 1, lastName: 1, middleName: 1, licenseNumber: 1, searchType: 1 };
    if (!box) { return; }
    var extra = (src && src.fields || []).filter(function (f) { return !skip[f.f]; });
    box.innerHTML = extra.map(function (f, i) {
      var id = "lx-" + i, req = f.required ? " required" : "", star = f.required ? ' <i aria-hidden="true">*</i>' : ' <em>(optional)</em>';
      var ctl = f.type === "select"
        ? '<select id="' + id + '" name="' + esc(f.f) + '"' + req + (f.dependsOn ? ' data-depends="' + esc(f.dependsOn) + '"' : "") + "><option value=\"\">Choose…</option>" + (f.options || []).map(function (o) { return "<option>" + esc(o) + "</option>"; }).join("") + "</select>"
        : '<input id="' + id + '" name="' + esc(f.f) + '" autocomplete="off"' + req + ">";
      return '<div class="field"><label class="fl" for="' + id + '">' + esc(f.label) + star + "</label>" + ctl + '<p class="ferr" id="' + id + '-err" aria-live="polite"></p></div>';
    }).join("");
    box.hidden = !extra.length;
    form._src = src;
    $$("select[data-depends]", box).forEach(function (sel) {
      var def = extra.filter(function (f) { return f.f === sel.name; })[0], parent = form.elements[sel.getAttribute("data-depends")];
      if (!def || !def.optionsBy || !parent) { return; }
      var fill = function () { var list = def.optionsBy[parent.value] || []; sel.innerHTML = '<option value="">Choose…</option>' + list.map(function (o) { return "<option>" + esc(o) + "</option>"; }).join(""); sel.disabled = !list.length; };
      parent.addEventListener("change", fill); fill();
    });
  }
  $$("form[data-check]").forEach(function (form) {
    form.setAttribute("novalidate", "");
    var kind = form.getAttribute("data-check"), live = form.getAttribute("data-live"), card = form.closest(".fcard"), result = card && $(".result", card);
    var left = $("[data-left]", card), body = result && $(".result__body", result), tag = result && $(".result__tag", result), sample = body ? body.innerHTML : "", sampleTag = tag ? tag.innerHTML : "";
    var showLeft = function () { if (left) { var n = runsLeft(kind); left.textContent = n ? n + " of " + FREE_RUNS + " free assessments left." : "You’ve used your free assessments. Book a demo to screen every record."; } };
    function syncType() {
      var t = form.querySelector('input[name="type"]:checked');
      if (!t) { return; }
      $$("[data-when]", form).forEach(function (g) { var on = g.getAttribute("data-when") === t.value; g.hidden = !on; $$("input, select", g).forEach(function (c) { c.disabled = !on; }); });
    }
    $$('input[name="type"]', form).forEach(function (r) { r.addEventListener("change", syncType); });
    syncType();
    if (live) {
      showLeft();
      if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); rcMount(form); } }, { rootMargin: "400px" }); io.observe(form); } else { rcMount(form); }
      form.addEventListener("focusin", function () { rcMount(form); });
    }
    if (kind === "license") {
      var st = form.elements.state, bd = form.elements.board, data = {};
      try { data = JSON.parse(($("#boards") || {}).textContent || "{}"); } catch (err) { data = {}; }
      var liveSrc = null;
      var fillBoards = function () {
        if (liveSrc) {
          var list = liveSrc.filter(function (s) { return s.stateName === st.value; });
          bd.innerHTML = '<option value="">' + (list.length ? "Select a licensing board" : "Choose a state first") + "</option>" + list.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.authority) + "</option>"; }).join("");
          bd.disabled = !list.length; licFields(form, null); return;
        }
        var l2 = data[st.value] || [];
        bd.innerHTML = '<option value="">' + (l2.length ? "Select a licensing board" : "Choose a state first") + "</option>" + l2.map(function (n) { return "<option>" + esc(n) + "</option>"; }).join("");
        bd.disabled = !l2.length;
      };
      st.addEventListener("change", fillBoards);
      bd.addEventListener("change", function () {
        if (!liveSrc || !bd.value) { licFields(form, null); return; }
        var id = bd.value; bd.setAttribute("aria-busy", "true");
        api(null, { fn: "source", id: id }).then(function (r) { bd.removeAttribute("aria-busy"); if (bd.value === id && r.ok) { licFields(form, r.data); } });
      });
      if (live) {
        loadSources().then(function (list) {
          if (!list || !list.length) { return; }
          liveSrc = list;
          var states = [], seen = {};
          list.forEach(function (s) { if (!seen[s.stateName]) { seen[s.stateName] = 1; states.push(s.stateName); } });
          var cur = st.value;
          st.innerHTML = '<option value="">Select a state</option>' + states.map(function (n) { return "<option" + (n === cur ? " selected" : "") + ">" + esc(n) + "</option>"; }).join("");
          fillBoards();
        });
      }
      var ln = form.elements.licenseNumber;
      var syncReq = function () { var has = ln.value.trim() !== ""; form.elements.firstName.required = !has; form.elements.lastName.required = !has; };
      ln.addEventListener("input", syncReq); syncReq();
    }
    function showResult() {
      if (!result) { return; }
      result.classList.remove("is-on"); void result.offsetWidth; result.classList.add("is-on");
      result.setAttribute("tabindex", "-1"); result.focus({ preventScroll: true });
      result.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "nearest" });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form._busy || !validate(form)) { return; }
      var who = [];
      ["firstName", "middleName", "lastName", "orgName", "licenseNumber"].forEach(function (n) { var f = form.elements[n]; if (f && !f.disabled && f.value.trim()) { who.push(f.value.trim()); } });
      var whoTxt = who.join(" ") || "your search";
      $$("[data-searched]", card).forEach(function (el) { el.textContent = whoTxt; });
      var liveOk = live && API_URL && (kind !== "license" || form._src || (bd && /^[a-z0-9_]+$/i.test(bd.value) && liveSrc));
      if (!liveOk) {
        if (body) { body.innerHTML = sample; } if (tag) { tag.innerHTML = sampleTag; } if (result) { result.classList.remove("is-live"); }
        showResult(); return;
      }
      if (!runsLeft(kind)) { showLeft(); if (left) { left.focus && left.setAttribute("tabindex", "-1"); } return; }
      var token = rcToken(form), capErr = $("[data-rc-msg]", form);
      if (!token) { var w = $("[data-recaptcha]", form); if (w) { w.classList.remove("is-ready"); } if (capErr) { capErr.textContent = rcState === "failed" ? "The security check couldn’t load. Refresh the page to try again." : "Tick the security check, then search again."; } rcMount(form); return; }
      var req = kind === "exclusion"
        ? { fn: "sanctions", type: (form.querySelector('input[name="type"]:checked') || {}).value === "business" ? "entity" : "individual", firstName: fv(form, "firstName"), middleName: fv(form, "middleName"), lastName: fv(form, "lastName"), orgName: fv(form, "orgName"), state: fv(form, "state") || fv(form, "bstate") }
        : { fn: "scan", sourceId: bd.value, firstName: fv(form, "firstName"), middleName: fv(form, "middleName"), lastName: fv(form, "lastName"), licenseNumber: fv(form, "licenseNumber") };
      if (kind === "license") { $$("[data-lic-extra] [name]", form).forEach(function (c) { if (!c.disabled && c.value) { req[c.name] = c.value; } }); }
      assign(req, { turnstile: token, vid: visitor(), website: form.elements.ish_trap_x ? form.elements.ish_trap_x.value : "" });
      form._busy = true; busy(form, true, "Checking…");
      if (result) { result.classList.add("is-live"); }
      if (tag) { tag.innerHTML = '<svg aria-hidden="true"><use href="#i-check"/></svg> Live result'; }
      if (body) { body.innerHTML = '<p class="lres__busy"><i aria-hidden="true"></i>' + (kind === "license" ? "Checking the licensing board…" : "Searching the sanctions and exclusion lists…") + "</p>"; }
      showResult();
      api(req).then(function (r) {
        form._busy = false; busy(form, false); rcReset(form);
        var d = r.data || {};
        if (r.ok) {
          setRuns(kind, typeof d.remaining === "number" ? d.remaining : runsLeft(kind) - 1); showLeft();
          var html = kind === "exclusion" ? renderSanctions(d, whoTxt) : renderLicenses(d, whoTxt);
          body.innerHTML = html + leadBox(kind === "exclusion" ? "sanctions" : "licensure", whoTxt);
          body.insertAdjacentHTML("beforeend", actionsHTML(kind));
          return;
        }
        var msg = r.status === 429 && d.scope === "daily" ? "We’ve run a lot of free checks today. Please try again tomorrow, or book a demo."
          : r.status === 429 ? "You’ve used your free assessments. Book a demo and we’ll screen every record for you."
          : r.status === 403 ? "The security check expired. Tick it again and search."
          : r.status === 400 ? (d.message || "Check the details and try again.")
          : "We couldn’t reach the " + (kind === "license" ? "licensing board" : "sanctions lists") + " just now. Please try again in a minute, or call " + PHONE + ".";
        if (r.status === 429 && d.scope !== "daily") { setRuns(kind, 0); showLeft(); }
        body.innerHTML = '<p class="lres__sum"><span class="st st--flag">Not checked</span>' + esc(msg) + "</p>";
        body.insertAdjacentHTML("beforeend", actionsHTML(kind));
      });
    });
    $$("[data-rerun]", card).forEach(function (b) {
      b.addEventListener("click", function () { if (result) { result.classList.remove("is-on"); } form.reset(); syncType(); var f = $("input:not([type=radio]):not([name=ish_trap_x]), select", form); if (f) { f.focus(); } });
    });
  });
  function actionsHTML(kind) {
    var sol = kind === "exclusion" ? "hses" : kind === "license" ? "hlcm" : "hcoi", base = ($('a[href*="pricing/"]') || {}).getAttribute ? $('a[href*="pricing/"]').getAttribute("href").split("#")[0] : "pricing/";
    var demo = ($('a[href*="demo/"]') || {}).getAttribute ? $('a[href*="demo/"]').getAttribute("href").split("?")[0] : "demo/";
    return '<div class="factions"><a class="btn btn--small" href="' + base + "#" + sol + '">See plans</a><a class="btn btn--small btn--line" href="' + demo + "?product=" + sol + '">Book a demo</a><button type="button" class="linkbtn" data-rerun-live>Run another check</button></div>';
  }
  doc.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-rerun-live]"); if (!b) { return; }
    var card = b.closest(".fcard"), form = card && $("form[data-check]", card), result = card && $(".result", card);
    if (result) { result.classList.remove("is-on"); }
    if (form) { form.reset(); var f = $("input:not([type=radio]):not([name=ish_trap_x]), select", form); if (f) { f.focus(); } }
  });

  /* tabs */
  function selectTab(tab, focus) {
    var list = tab.closest('[role="tablist"]');
    $$('[role="tab"]', list).forEach(function (t) {
      var on = t === tab, p = doc.getElementById(t.getAttribute("aria-controls"));
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      if (p) { p.hidden = !on; }
    });
    if (focus) { tab.focus(); }
    list.dispatchEvent(new CustomEvent("tabchange", { detail: tab }));
  }
  $$('[role="tablist"]').forEach(function (list) {
    var tabs = $$('[role="tab"]', list);
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { selectTab(t); });
      t.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") { n = tabs[(i + 1) % tabs.length]; }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") { n = tabs[(i - 1 + tabs.length) % tabs.length]; }
        if (e.key === "Home") { n = tabs[0]; }
        if (e.key === "End") { n = tabs[tabs.length - 1]; }
        if (n) { e.preventDefault(); selectTab(n, true); }
      });
    });
  });
  function tabFromHash() {
    var h = location.hash.slice(1); if (!h) { return; }
    var t = $('[role="tab"][data-hash="' + h + '"]');
    if (t) { selectTab(t); var anchor = t.closest("[data-tabs-anchor]") || t.closest("section"); if (anchor) { setTimeout(function () { anchor.scrollIntoView({ behavior: "auto", block: "start" }); }, 60); } }
  }
  tabFromHash(); window.addEventListener("hashchange", tabFromHash);

  /* show-more toggles */
  $$("[data-toggle]").forEach(function (b) {
    var t = doc.getElementById(b.getAttribute("aria-controls")), lab = $("[data-label]", b) || b;
    b.addEventListener("click", function () {
      var open = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", open ? "true" : "false");
      if (t) { t.hidden = !open; }
      var a = b.getAttribute(open ? "data-open" : "data-closed"); if (a) { lab.textContent = a; }
    });
  });

  /* ---------- booking calendar: live Calendly availability through the website API ---------- */
  var SLOTS_ET = [[9, 30], [10, 30], [11, 0], [13, 0], [14, 0], [15, 30], [16, 0]];
  function etInstant(y, m, d, h, mi) {
    var guess = new Date(Date.UTC(y, m, d, h + 5, mi));
    try {
      var p = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", hour12: false }).formatToParts(guess);
      var eh = parseInt(p.filter(function (x) { return x.type === "hour"; })[0].value, 10) % 24;
      return new Date(guess.getTime() - (eh - h) * 3600000);
    } catch (err) { return guess; }
  }
  var tzId = (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } })();
  var tzName = tzId ? tzId.replace(/_/g, " ") : "your local time";
  var CAL_TYPE = { all: "gen", hses: "ses", hcoi: "coi", hlcm: "licensure" };
  $$("[data-book]").forEach(function (book) {
    var grid = $(".cal__grid", book), title = $(".cal__title", book), slots = $(".slots", book);
    var prev = $("[data-cal-prev]", book), next = $("[data-cal-next]", book);
    var steps = { date: $('[data-step="date"]', book), details: $('[data-step="details"]', book), done: $('[data-step="done"]', book) };
    var now = new Date(), base = new Date(now.getFullYear(), now.getMonth(), 1), off = 0, picked = null, slot = null;
    var live = null, cache = {}, mode = "loading", info = null;
    $$("[data-tz]", book).forEach(function (el) { el.textContent = tzName; });
    function go(name) { Object.keys(steps).forEach(function (k) { if (steps[k]) { steps[k].hidden = k !== name; } }); }
    function calType() { var r = $('input[name="demoProduct"]:checked', book); return CAL_TYPE[r ? r.value : (book.getAttribute("data-type") || "all")] || "gen"; }
    function monthKey() { var f = new Date(base.getFullYear(), base.getMonth() + off, 1); return calType() + ":" + f.getFullYear() + "-" + f.getMonth(); }
    function dayKey(dt) { return dt.getFullYear() + "-" + dt.getMonth() + "-" + dt.getDate(); }
    function fetchMonth() {
      if (live === false) { return Promise.resolve(null); }
      var key = monthKey();
      if (cache[key]) { return Promise.resolve(cache[key]); }
      var f = new Date(base.getFullYear(), base.getMonth() + off, 1), end = new Date(f.getFullYear(), f.getMonth() + 1, 1);
      var start = f < now ? now : f;
      if (end <= start) { cache[key] = { days: {} }; return Promise.resolve(cache[key]); }
      return api(null, { fn: "slots", type: calType(), start: start.toISOString(), end: end.toISOString() }).then(function (r) {
        if (!r.ok || !r.data || !r.data.slots) { return null; }
        var days = {};
        r.data.slots.forEach(function (iso) { var t = new Date(iso); if (isNaN(t)) { return; } var k = dayKey(t); (days[k] = days[k] || []).push(t); });
        info = r.data;
        cache[key] = { days: days };
        return cache[key];
      });
    }
    function render() {
      var first = new Date(base.getFullYear(), base.getMonth() + off, 1), y = first.getFullYear(), m = first.getMonth();
      title.textContent = first.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      prev.disabled = off === 0; next.disabled = off >= 2;
      var html = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(function (d) { return '<span class="cal__wd" aria-hidden="true">' + d + "</span>"; }).join("");
      for (var i = 0; i < first.getDay(); i++) { html += '<span class="cal__d" aria-hidden="true"></span>'; }
      var days = new Date(y, m + 1, 0).getDate(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var month = live && cache[monthKey()];
      for (var d = 1; d <= days; d++) {
        var dt = new Date(y, m, d), wd = dt.getDay();
        var ok = mode === "live" ? !!(month && month.days[dayKey(dt)]) : mode === "sample" && wd > 0 && wd < 6 && dt > today && (dt - today) / 86400000 <= 60;
        var label = dt.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
        var cls = "cal__d" + (dt.getTime() === today.getTime() ? " is-today" : "");
        var sel = picked && dt.getTime() === picked.getTime();
        html += ok ? '<button type="button" class="' + cls + '" data-day="' + d + '" aria-pressed="' + (sel ? "true" : "false") + '" aria-label="' + label + '">' + d + "</button>" : '<span class="' + cls + '" aria-label="' + label + ', unavailable">' + d + "</span>";
      }
      grid.innerHTML = html;
    }
    function load() {
      mode = "loading"; render();
      slots.innerHTML = '<p class="slots__empty">Loading available times…</p>';
      fetchMonth().then(function (mth) {
        if (mth) { live = true; mode = "live"; }
        else if (live === null) { live = false; mode = "sample"; }
        else { mode = "live"; }
        render(); renderSlots();
        if (mode === "live" && mth && !Object.keys(mth.days).length) {
          slots.innerHTML = '<p class="slots__empty">No open times this month.' + (off < 2 ? ' <button type="button" class="linkbtn" data-cal-skip>See next month</button>' : "") + "</p>";
        }
        if (info) { questions(); }
      });
    }
    function renderSlots() {
      if (mode === "loading") { return; }
      if (!picked) { slots.innerHTML = '<p class="slots__empty">' + (mode === "sample" ? "Choose a date to request a time. We’ll confirm it by email." : "Choose a date to see available times.") + "</p>"; return; }
      var list;
      if (mode === "live") { list = ((cache[monthKey()] || {}).days || {})[dayKey(picked)] || []; }
      else { var y = picked.getFullYear(), m = picked.getMonth(), d = picked.getDate(); list = SLOTS_ET.filter(function (s, i) { return (d * 3 + i) % 4 !== 0; }).map(function (s) { return etInstant(y, m, d, s[0], s[1]); }); }
      slots.innerHTML = list.length ? list.map(function (t) { return '<button type="button" data-slot="' + t.getTime() + '" aria-pressed="false">' + t.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + "</button>"; }).join("") : '<p class="slots__empty">No open times on this day.</p>';
    }
    var form = $('[data-step="details"] form', book), qBox = form && $("[data-q-extra]", form);
    function questions() {
      if (!qBox || !info || !info.questions) { return; }
      var extra = info.questions.filter(function (q) { return !q.map; });
      qBox.innerHTML = extra.map(function (q) {
        var id = "bq-" + q.position + "-" + Math.random().toString(36).slice(2, 6), req = q.required ? " required" : "", lab = esc(q.name) + (q.required ? ' <i aria-hidden="true">*</i>' : ' <em>(optional)</em>');
        var ctl = q.choices && q.choices.length
          ? '<select id="' + id + '" data-q="' + q.position + '"' + req + '><option value="">Choose…</option>' + q.choices.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("") + "</select>"
          : (q.type === "text" ? '<input id="' + id + '" data-q="' + q.position + '"' + req + ">" : '<textarea id="' + id + '" data-q="' + q.position + '" rows="2"' + req + "></textarea>");
        return '<div class="field f--wide"><label class="fl" for="' + id + '">' + lab + "</label>" + ctl + '<p class="ferr" id="' + id + '-err" aria-live="polite"></p></div>';
      }).join("");
      qBox.hidden = !extra.length;
      if (info.location) { $$("[data-book-loc]", book).forEach(function (el) { el.textContent = /zoom/i.test(info.location) ? "Zoom video call, link sent after booking" : /google/i.test(info.location) ? "Google Meet call, link sent after booking" : el.textContent; }); }
      if (info.duration) { $$(".book__meta li span", book).forEach(function (sp) { if (/30 minutes/.test(sp.textContent)) { sp.textContent = info.duration + " minutes"; } }); }
    }
    grid.addEventListener("click", function (e) {
      var b = e.target.closest("[data-day]"); if (!b) { return; }
      var f = new Date(base.getFullYear(), base.getMonth() + off, 1);
      picked = new Date(f.getFullYear(), f.getMonth(), parseInt(b.getAttribute("data-day"), 10));
      render(); renderSlots();
      var s = $("button", slots); if (s) { s.focus(); }
    });
    slots.addEventListener("click", function (e) {
      if (e.target.closest("[data-cal-skip]")) { if (off < 2) { off++; picked = null; load(); } return; }
      var b = e.target.closest("[data-slot]"); if (!b) { return; }
      slot = new Date(parseInt(b.getAttribute("data-slot"), 10));
      $$("[data-picked]", book).forEach(function (el) { el.textContent = slot.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); });
      go("details");
      var f = $('[data-step="details"] input:not([type=hidden]):not([name=ish_trap_x])', book); if (f) { f.focus(); }
    });
    prev.addEventListener("click", function () { if (off > 0) { off--; picked = null; load(); } });
    next.addEventListener("click", function () { if (off < 2) { off++; picked = null; load(); } });
    $$("[data-book-back]", book).forEach(function (b) { b.addEventListener("click", function () { go("date"); var s = $('.slots [data-slot]', book); if (s) { s.focus(); } }); });
    function finished(when) {
      echo(book, form);
      if (when) { $$("[data-picked]", book).forEach(function (el) { el.textContent = when; }); }
      go("done");
      var d = steps.done; if (d) { d.setAttribute("tabindex", "-1"); d.focus({ preventScroll: true }); }
      book.dispatchEvent(new CustomEvent("booked", { bubbles: true, detail: { start: slot ? slot.toISOString() : "", when: when || (slot ? slot.toLocaleString() : ""), name: fv(form, "name"), email: fv(form, "email"), live: mode === "live" } }));
    }
    if (form) {
      form.setAttribute("novalidate", "");
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (form._busy || !validate(form)) { return; }
        var err = $(".send-err", form); if (err) { err.hidden = true; }
        var answers = {};
        $$("[data-q]", form).forEach(function (c) { if (c.value.trim()) { answers[c.getAttribute("data-q")] = c.value.trim(); } });
        var body = mode === "live"
          ? assign({ fn: "book", type: calType(), start: slot.toISOString(), name: fv(form, "name"), email: fv(form, "email"), org: fv(form, "org"), note: fv(form, "note"), answers: answers, timezone: tzId, newsletter: nl(form) }, common(form))
          : assign({ fn: "form", kind: "contact", name: fv(form, "name"), email: fv(form, "email"), org: fv(form, "org"), topic: "Demo request (" + calType() + ")", message: "Requested time: " + slot.toLocaleString("en-US", { timeZone: "America/New_York" }) + " ET (" + slot.toLocaleString() + " " + tzName + ")" + (fv(form, "note") ? "\n\n" + fv(form, "note") : ""), newsletter: nl(form) }, common(form));
        form._busy = true; busy(form, true, mode === "live" ? "Booking…" : "Sending…");
        api(body).then(function (r) {
          form._busy = false; busy(form, false);
          if (r.ok) { finished(r.data && r.data.when); return; }
          var msg = r.status === 409 ? "Someone just took that time. Pick another one." : failMsg(r);
          if (r.status === 409) { delete cache[monthKey()]; picked = null; go("date"); load(); }
          if (err) { err.textContent = msg; err.hidden = false; }
          else { toast(msg); }
        });
      });
    }
    $$("[data-book-again]", book).forEach(function (b) { b.addEventListener("click", function () { picked = null; slot = null; if (form) { form.reset(); } cache = {}; go("date"); load(); }); });
    $$('input[name="demoProduct"]', book).forEach(function (r) {
      r.addEventListener("change", function () { $$("[data-book-title]", book).forEach(function (h) { h.textContent = r.getAttribute("data-title"); }); picked = null; slot = null; go("date"); load(); });
    });
    var want = new URLSearchParams(location.search).get("product");
    if (want) { var r0 = $('input[name="demoProduct"][value="' + want + '"]', book); if (r0) { r0.checked = true; $$("[data-book-title]", book).forEach(function (h) { h.textContent = r0.getAttribute("data-title"); }); } }
    go("date"); load();
  });

  /* ---------- pricing and the order ---------- */
  var SOLS = ["hses", "hcoi", "hlcm"];
  var PLANS = {
    hses: { code: "HSES", kind: "Sanctions and exclusions screening", m: [0, 89.99, 199.99, 489.99, null] },
    hcoi: { code: "HCOI", kind: "Conflict of interest screening", m: [0, 59.99, 149.99, 449.99, null] },
    hlcm: { code: "HLCM", kind: "Licensure and credential monitoring", m: [0, 99.99, 249.99, 529.99, null] }
  };
  var TIERS = [{ k: "free", n: "Free", rec: "Up to 25 records" }, { k: "ess", n: "Essential", rec: "Up to 100 records" }, { k: "plus", n: "Essential Plus", rec: "Up to 250 records" }, { k: "pro", n: "Essential PRO", rec: "Up to 750 records" }, { k: "ent", n: "Enterprise", rec: "Unlimited records" }];
  function tierIdx(k) { for (var i = 0; i < TIERS.length; i++) { if (TIERS[i].k === k) { return i; } } return -1; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function money(x) { return "$" + x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function totals(cart, bill) {
    var lines = [], list = 0, after = 0;
    SOLS.forEach(function (s) {
      var i = tierIdx(cart[s]); if (i < 1 || i > 3) { return; }
      var m = PLANS[s].m[i], eff = bill === "annual" ? r2(m * 0.8) : m;
      lines.push({ sol: s, i: i, m: m, eff: eff }); list = r2(list + m); after = r2(after + eff);
    });
    var bundle = lines.length >= 2 ? Math.round(after * 25) / 100 : 0, total = r2(after - bundle);
    return { lines: lines, list: list, annual: r2(list - after), bundle: bundle, total: total, due: bill === "annual" ? r2(total * 12) : total, listDue: bill === "annual" ? r2(list * 12) : list };
  }
  function cartQS(cart, bill) { return "?cart=" + SOLS.filter(function (s) { return cart[s]; }).map(function (s) { return s + ":" + cart[s]; }).join(",") + "&bill=" + bill; }
  function readCart(qs) {
    var q = new URLSearchParams(qs || location.search), cart = {};
    (q.get("cart") || "").split(",").forEach(function (p) { var a = p.split(":"); if (PLANS[a[0]] && tierIdx(a[1]) > 0 && tierIdx(a[1]) < 4) { cart[a[0]] = a[1]; } });
    return { cart: cart, bill: q.get("bill") === "monthly" ? "monthly" : "annual", mode: q.get("mode") || "paid", sols: (q.get("sols") || "").split(",").filter(function (s) { return PLANS[s]; }) };
  }
  function linesHTML(c, bill, removable) {
    var h = c.lines.map(function (x) {
      var was = bill === "annual" ? "<s>" + money(x.m) + "</s> " : "";
      return "<li><span>" + PLANS[x.sol].code + " · " + TIERS[x.i].n + "<small>" + PLANS[x.sol].kind + ", " + TIERS[x.i].rec.toLowerCase() + "</small></span><b>" + was + money(x.eff) + "<small>/mo</small></b>" + (removable ? '<button type="button" class="cart__rm" data-rm="' + x.sol + '" aria-label="Remove ' + PLANS[x.sol].code + '">×</button>' : "") + "</li>";
    }).join("");
    if (c.annual) { h += '<li class="disc"><span>Annual billing savings (20%)</span><b>−' + money(c.annual) + "<small>/mo</small></b>" + (removable ? "<span></span>" : "") + "</li>"; }
    if (c.bundle) { h += '<li class="disc"><span>Bundle discount (25%)<small>' + c.lines.length + " solutions</small></span><b>−" + money(c.bundle) + "<small>/mo</small></b>" + (removable ? "<span></span>" : "") + "</li>"; }
    return h;
  }
  var pricing = $("[data-pricing]");
  if (pricing) {
    var PR = { bill: "annual", cart: {} };
    try { var saved = JSON.parse(sessionStorage.getItem("is-cart") || "null"); if (saved && saved.cart) { PR = saved; } } catch (e) { /* no storage */ }
    var fromQ = readCart(); if (Object.keys(fromQ.cart).length) { PR.cart = fromQ.cart; PR.bill = fromQ.bill; }
    var cartBox = $("[data-cart]", pricing), coLink = $("[data-checkout]", pricing);
    var paintPrices = function () {
      $$("[data-bill]", pricing).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-bill") === PR.bill ? "true" : "false"); });
      $$(".plan[data-sol]", pricing).forEach(function (p) {
        var s = p.getAttribute("data-sol"), i = tierIdx(p.getAttribute("data-tier")), m = PLANS[s].m[i];
        if (i < 1 || i > 3) { return; }
        var eff = PR.bill === "annual" ? r2(m * 0.8) : m;
        $(".price__now", p).innerHTML = money(eff) + "<small>/mo</small>";
        $(".price__was", p).innerHTML = PR.bill === "annual" ? "<s>" + money(m) + "</s> · billed annually, " + money(r2(eff * 12)) + "/yr" : "Billed monthly";
        var inCart = PR.cart[s] === p.getAttribute("data-tier"), btn = $("[data-add]", p);
        p.classList.toggle("is-in", inCart);
        if (btn) { btn.classList.toggle("is-in", inCart); btn.textContent = inCart ? "Added to your order" : btn.getAttribute("data-label"); btn.setAttribute("aria-pressed", inCart ? "true" : "false"); }
      });
      $$("[data-in-cart]", pricing).forEach(function (t) { t.hidden = !PR.cart[t.getAttribute("data-in-cart")]; });
    };
    var paintCart = function () {
      try { sessionStorage.setItem("is-cart", JSON.stringify(PR)); } catch (e) { /* no storage */ }
      var c = totals(PR.cart, PR.bill);
      cartBox.hidden = !c.lines.length;
      if (!c.lines.length) { return; }
      var nextSol = SOLS.filter(function (s) { return !PR.cart[s]; })[0];
      var hint = c.lines.length < 2 && nextSol ? '<li class="hint"><span>Add one more solution to unlock the 25% bundle discount. <button type="button" class="linkbtn" data-goto="' + nextSol + '">Add ' + PLANS[nextSol].code + "</button></span></li>" : "";
      $(".cart__lines", cartBox).innerHTML = linesHTML(c, PR.bill, true) + hint;
      $(".cart__tot", cartBox).innerHTML = (c.total < c.list - 0.004 ? "<s>" + money(c.list) + "</s>" : "") + money(c.total) + "<small>/mo</small>";
      $(".cart__yr", cartBox).textContent = PR.bill === "annual" ? money(c.due) + " billed today for 12 months." + (c.annual + c.bundle ? " You save " + money(r2((c.annual + c.bundle) * 12)) + " a year." : "") : "Billed monthly." + (c.bundle ? " You save " + money(c.bundle) + " a month with the bundle." : "");
      coLink.href = coLink.getAttribute("data-base") + cartQS(PR.cart, PR.bill);
    };
    pricing.addEventListener("click", function (e) {
      var b = e.target.closest("[data-bill]");
      if (b) { PR.bill = b.getAttribute("data-bill"); paintPrices(); paintCart(); return; }
      var a = e.target.closest("[data-add]");
      if (a) { var p = a.getAttribute("data-add").split(":"); if (PR.cart[p[0]] === p[1]) { delete PR.cart[p[0]]; } else { PR.cart[p[0]] = p[1]; toast(PLANS[p[0]].code + " " + TIERS[tierIdx(p[1])].n + " added to your order."); } paintPrices(); paintCart(); return; }
      var rm = e.target.closest("[data-rm]");
      if (rm) { delete PR.cart[rm.getAttribute("data-rm")]; paintPrices(); paintCart(); return; }
      var g = e.target.closest("[data-goto]");
      if (g) { var t = $('[role="tab"][data-hash="' + g.getAttribute("data-goto") + '"]', pricing); if (t) { selectTab(t, true); t.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "center" }); } }
    });
    paintPrices(); paintCart();
  }

  /* ---------- checkout ---------- */
  var co = $("[data-checkout-flow]");
  if (co) {
    var Q = readCart(), mode = ["free", "ent"].indexOf(Q.mode) > -1 ? Q.mode : "paid", sample = false;
    if (mode === "paid" && !Object.keys(Q.cart).length) {
      try { var sv = JSON.parse(sessionStorage.getItem("is-cart") || "null"); if (sv && sv.cart && Object.keys(sv.cart).length) { Q.cart = sv.cart; Q.bill = sv.bill; } } catch (e) { /* no storage */ }
      if (!Object.keys(Q.cart).length) { Q.cart = { hses: "plus" }; sample = true; }
    }
    var NAMES = { paid: ["Organization", "Agreement", "Payment", "Confirmation"], free: ["Organization", "Agreement", "Confirmation"], ent: ["Organization", "Meeting", "Confirmation"] }[mode];
    var PANELS = { paid: ["org", "agree", "pay", "done"], free: ["org", "agree", "done"], ent: ["org", "meet", "done"] }[mode];
    var step = 0, signed = null, contractNo = "", orderNo = "";
    var stamp = function (p) { var d = new Date(), z = function (n) { return String(n).padStart(2, "0"); }; return p + "-" + String(d.getFullYear()).slice(2) + z(d.getMonth() + 1) + z(d.getDate()) + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(); };
    var today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    var orgForm = $('[data-panel="org"] form', co), signForm = $('[data-panel="agree"] form', co);
    $$("[data-mode-only]", co).forEach(function (el) { el.hidden = el.getAttribute("data-mode-only").split(" ").indexOf(mode) < 0; });
    $$('input[name="sols"]', co).forEach(function (c) { c.checked = Q.sols.indexOf(c.value) > -1; });
    $$("[data-sample]", co).forEach(function (el) { el.hidden = !sample; });
    var chosenSols = function () { return $$('input[name="sols"]:checked', co).map(function (c) { return c.value; }); };
    var summary = function () {
      var box = $("[data-osum]", co), c;
      if (mode === "paid") {
        c = totals(Q.cart, Q.bill);
        $(".cart__lines", box).innerHTML = linesHTML(c, Q.bill, false);
        $("[data-osum-due]", box).innerHTML = "<span>" + (Q.bill === "annual" ? "Due today, billed annually" : "Due today, billed monthly") + "</span><b>" + money(c.due) + "</b>";
        $("[data-osum-title]", box).textContent = "Order summary";
        return c;
      }
      var sols = chosenSols();
      $(".cart__lines", box).innerHTML = sols.length ? sols.map(function (s) { return "<li><span>" + PLANS[s].code + " · " + (mode === "free" ? "Free" : "Enterprise") + "<small>" + PLANS[s].kind + ", " + (mode === "free" ? "up to 25 records" : "unlimited records") + "</small></span><b>" + (mode === "free" ? "$0" : "Custom") + "</b></li>"; }).join("") : "<li><span>Choose at least one solution</span><b></b></li>";
      $("[data-osum-due]", box).innerHTML = mode === "free" ? "<span>Due today, no credit card required</span><b>$0</b>" : "<span>Pricing tailored in your meeting</span><b></b>";
      $("[data-osum-title]", box).textContent = mode === "free" ? "Free plan" : "Enterprise request";
      return null;
    };
    var paintSteps = function () {
      $("[data-steps]", co).innerHTML = NAMES.map(function (n, i) { var st = i < step ? "is-done" : i === step ? "is-cur" : ""; return '<li class="' + st + '"' + (i === step ? ' aria-current="step"' : "") + "><i>" + (i < step ? "✓" : i + 1) + "</i>" + n + "</li>"; }).join("");
      $$("[data-panel]", co).forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== PANELS[step]; });
      var h = $('[data-panel="' + PANELS[step] + '"] h2', co); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
      co.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
    };
    var val = function (n) { var f = orgForm.elements[n]; return f ? f.value.trim() : ""; };
    var fillContract = function () {
      var c = summary(), addr = [val("addr"), val("city"), [val("state"), val("zip")].filter(Boolean).join(" "), val("country")].filter(Boolean).join(", ");
      contractNo = contractNo || stamp("ISA");
      var set = function (k, v) { $$('[data-c="' + k + '"]', co).forEach(function (el) { el.textContent = v; }); };
      set("no", contractNo); set("customer", val("org") + (val("short") ? " (" + val("short") + ")" : "")); set("address", addr); set("start", today);
      set("term", mode === "free" ? "Free plan at no charge, until cancelled or upgraded" : Q.bill === "annual" ? "12 months from the start date, billed annually in advance" : "Month to month, billed monthly");
      var rows = mode === "paid" ? c.lines.map(function (x) { return "<tr><td>" + PLANS[x.sol].code + "</td><td>" + TIERS[x.i].n + "</td><td>" + TIERS[x.i].rec + "</td><td>" + (Q.bill === "annual" ? "<s>" + money(x.m) + "</s> " : "") + money(x.eff) + "/mo</td></tr>"; }).join("") : chosenSols().map(function (s) { return "<tr><td>" + PLANS[s].code + "</td><td>Free</td><td>Up to 25 records</td><td>$0/mo</td></tr>"; }).join("");
      if (mode === "paid") {
        if (c.annual) { rows += '<tr><td colspan="3">Annual billing savings (20%)</td><td>−' + money(c.annual) + "/mo</td></tr>"; }
        if (c.bundle) { rows += '<tr><td colspan="3">Bundle discount (25%)</td><td>−' + money(c.bundle) + "/mo</td></tr>"; }
        rows += '<tr class="tt"><td colspan="3"><b>Amount due today</b></td><td><b>' + money(c.due) + "</b></td></tr>";
      } else { rows += '<tr class="tt"><td colspan="3"><b>Amount due</b></td><td><b>$0, no credit card required</b></td></tr>'; }
      $("[data-c-rows]", co).innerHTML = rows;
      $$("[data-licensee]", co).forEach(function (el) { el.textContent = val("org") || "the organization named at checkout"; });
      if (signForm && !signForm.elements.sname.value) { signForm.elements.sname.value = (val("adminFirst") + " " + val("adminLast")).trim(); signForm.elements.semail.value = val("adminEmail"); }
      var pv = $("[data-sig-preview]", co); if (pv && signForm) { pv.textContent = signForm.elements.sname.value; }
      if (mode === "paid") { $$("[data-due]", co).forEach(function (el) { el.innerHTML = (c.due < c.listDue - 0.004 ? "<s>" + money(c.listDue) + "</s>" : "") + money(c.due); }); $$("[data-due-plain]", co).forEach(function (el) { el.textContent = money(c.due); }); }
    };
    if (orgForm) {
      orgForm.setAttribute("novalidate", "");
      orgForm.addEventListener("change", function (e) { if (e.target.name === "sols") { summary(); } });
      orgForm.addEventListener("submit", function (e) { e.preventDefault(); if (!validate(orgForm)) { return; } fillContract(); step = 1; paintSteps(); });
    }
    if (signForm) {
      signForm.setAttribute("novalidate", "");
      signForm.elements.sname.addEventListener("input", function () { var pv = $("[data-sig-preview]", co); if (pv) { pv.textContent = signForm.elements.sname.value; } });
      signForm.addEventListener("submit", function (e) {
        e.preventDefault(); if (!validate(signForm)) { return; }
        signed = { name: signForm.elements.sname.value.trim(), title: signForm.elements.stitle.value.trim(), email: signForm.elements.semail.value.trim(), date: today };
        $$("[data-signer]", co).forEach(function (el) { el.textContent = signed.name; });
        $$("[data-signer-line]", co).forEach(function (el) { el.textContent = signed.name + ", " + signed.title + " · " + signed.date; });
        $$("[data-co-date]", co).forEach(function (el) { el.textContent = "Thomas Leahy, Senior Vice President, Sales · " + signed.date; });
        $$("[data-sign-email]", co).forEach(function (el) { el.textContent = signed.email; });
        $$(".sig", co).forEach(function (s) { s.classList.add("is-on"); });
        signForm.hidden = true; $("[data-signed]", co).hidden = false;
        var ok = $("[data-signed] .done__ic", co); if (ok) { ok.parentNode.setAttribute("tabindex", "-1"); ok.parentNode.focus(); }
      });
      $$("[data-resign]", co).forEach(function (b) { b.addEventListener("click", function () { signForm.hidden = false; $("[data-signed]", co).hidden = true; $$(".sig", co).forEach(function (s) { s.classList.remove("is-on"); }); signForm.elements.sname.focus(); }); });
    }
    var meeting = null;
    var orderBody = function () {
      var c = mode === "paid" ? totals(Q.cart, Q.bill) : null;
      var sols = mode === "paid" ? c.lines.map(function (x) { return PLANS[x.sol].code + " " + TIERS[x.i].n; }) : chosenSols().map(function (s2) { return PLANS[s2].code; });
      var b = { ref: orderNo, solutions: sols.join(", "), org: val("org"), short: val("short"), type: val("type"), url: val("url"), industries: $$('input[name="industries"]:checked', co).map(function (x) { return x.value; }).join(", ") || val("industries"),
        addr: val("addr"), city: val("city"), state: val("state"), zip: val("zip"), country: val("country"), adminName: (val("adminFirst") + " " + val("adminLast")).trim(), adminFirst: val("adminFirst"), adminLast: val("adminLast"),
        adminEmail: val("adminEmail"), adminPhone: val("adminPhone"), signName: signed ? signed.name : "", signTitle: signed ? signed.title : "", signEmail: signed ? signed.email : "", contractNo: contractNo,
        newsletter: !!(orgForm.elements.newsletter && orgForm.elements.newsletter.checked) };
      if (meeting) { assign(b, { meeting: meeting.when, meetingStart: meeting.start, meetingName: meeting.name, meetingEmail: meeting.email, meetingBooked: meeting.live }); }
      if (mode === "paid") {
        /* card payments are not live yet: the order reaches sales as an Enterprise-style request with every line */
        return assign({ fn: "form", kind: "enterprise", name: b.adminName || b.signName, email: b.adminEmail || b.signEmail, org: b.org, phone: b.adminPhone,
          topic: "Order request " + orderNo + ": " + b.solutions + " (" + (Q.bill === "annual" ? "annual" : "monthly") + ")",
          message: ["Order " + orderNo + ", agreement " + contractNo + (signed ? " signed by " + signed.name + ", " + signed.title + " (" + signed.email + ")" : ""),
            "Plans: " + b.solutions, "Billing: " + (Q.bill === "annual" ? "annual" : "monthly"), "Due today: " + money(c.due) + (c.bundle ? " (includes 25% bundle discount)" : ""),
            "Address: " + [b.addr, b.city, b.state, b.zip, b.country].filter(Boolean).join(", "), b.url ? "Website: " + b.url : "", "Card payment is not live yet; please send an invoice."].filter(Boolean).join("\n"),
          newsletter: b.newsletter }, common(orgForm));
      }
      return assign(assign({ fn: "signup", kind: mode === "free" ? "free" : "enterprise" }, b), common(orgForm));
    };
    var finish = function (btn) {
      if (co._busy) { return; }
      orderNo = orderNo || stamp(mode === "ent" ? "ENT" : "IS");
      var err = $("[data-co-err]", co) || (function () { var p = doc.createElement("p"); p.className = "send-err"; p.setAttribute("role", "alert"); p.setAttribute("data-co-err", ""); p.hidden = true; var host = $('[data-panel="' + PANELS[step] + '"]', co) || co; host.appendChild(p); return p; })();
      err.hidden = true; co._busy = true;
      if (btn && btn.tagName === "BUTTON") { btn._t = btn.textContent; btn.textContent = "Sending…"; btn.disabled = true; }
      api(orderBody()).then(function (r) {
        co._busy = false;
        if (btn && btn.tagName === "BUTTON") { btn.textContent = btn._t; btn.disabled = false; }
        if (!r.ok) { var host = $('[data-panel="' + PANELS[step] + '"]', co); if (host && err.parentNode !== host) { host.appendChild(err); } err.textContent = failMsg(r); err.hidden = false; return; }
        show();
      });
    };
    var show = function () {
      var c = mode === "paid" ? totals(Q.cart, Q.bill) : null;
      var set = function (k, v) { $$('[data-o="' + k + '"]', co).forEach(function (el) { el.innerHTML = v; }); };
      set("no", orderNo); set("date", today); set("org", val("org"));
      set("plans", mode === "paid" ? c.lines.map(function (x) { return PLANS[x.sol].code + " · " + TIERS[x.i].n; }).join("<br>") : chosenSols().map(function (s) { return PLANS[s].code + " · " + (mode === "free" ? "Free" : "Enterprise"); }).join("<br>"));
      set("billing", mode === "paid" ? (Q.bill === "annual" ? "Annual, billed in advance" : "Monthly") : mode === "free" ? "Free plan, no charge" : "Tailored in your meeting");
      set("paid", mode === "paid" ? money(c.due) + (c.bundle ? " <small>(includes 25% bundle discount)</small>" : "") : "$0");
      set("agreement", signed ? "No. " + contractNo + ", signed by " + signed.name : "Sent with your proposal");
      set("email", (signed && signed.email) || val("adminEmail"));
      $$("[data-pro]", co).forEach(function (el) { el.hidden = !(c && c.lines.some(function (x) { return x.i === 3; })); });
      step = PANELS.length - 1; paintSteps();
    };
    $$("[data-pay]", co).forEach(function (b) { b.addEventListener("click", function () { finish(b); }); });
    $$("[data-free-done]", co).forEach(function (b) { b.addEventListener("click", function () { finish(b); }); });
    $$("[data-after-sign]", co).forEach(function (b) { b.addEventListener("click", function () { if (mode === "free") { finish(b); } else { step = 2; paintSteps(); } }); });
    co.addEventListener("booked", function (e) { meeting = e.detail || null; setTimeout(function () { finish(null); }, 700); });
    $$("[data-co-back]", co).forEach(function (b) { b.addEventListener("click", function () { step = Math.max(0, step - 1); paintSteps(); }); });
    summary(); $("[data-steps]", co).innerHTML = NAMES.map(function (n, i) { return '<li class="' + (i === 0 ? "is-cur" : "") + '"' + (i === 0 ? ' aria-current="step"' : "") + "><i>" + (i + 1) + "</i>" + n + "</li>"; }).join("");
    $$("[data-panel]", co).forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== "org"; });
    $$("[data-edit-plans]", co).forEach(function (a) { a.href = a.getAttribute("data-base") + (mode === "paid" ? cartQS(Q.cart, Q.bill) : ""); });
  }

  /* ---------- blog filters ---------- */
  var blog = $("[data-blog]");
  if (blog) {
    var cat = "all", input = $("input[type=search]", blog), posts = $$(".post", blog), empty = $(".empty", blog);
    var apply = function () {
      var q = (input.value || "").trim().toLowerCase(), n = 0;
      posts.forEach(function (p) { var ok = (cat === "all" || p.getAttribute("data-cat") === cat) && (!q || p.textContent.toLowerCase().indexOf(q) > -1); p.hidden = !ok; if (ok) { n++; } });
      empty.hidden = n > 0;
    };
    $$("[data-cat-btn]", blog).forEach(function (b) {
      b.addEventListener("click", function () { cat = b.getAttribute("data-cat-btn"); $$("[data-cat-btn]", blog).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); apply(); });
    });
    input.addEventListener("input", apply);
    $$("[data-clear]", blog).forEach(function (b) { b.addEventListener("click", function () { input.value = ""; cat = "all"; $$("[data-cat-btn]", blog).forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-cat-btn") === "all" ? "true" : "false"); }); apply(); input.focus(); }); });
  }

  /* ---------- legal contents: highlight the section in view ---------- */
  var toc = $(".toc");
  if (toc && "IntersectionObserver" in window) {
    var tio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { $$("a", toc).forEach(function (a) { a.classList.toggle("is-on", a.getAttribute("href") === "#" + en.target.id); }); } });
    }, { rootMargin: "-20% 0px -70% 0px" });
    $$(".prose h2[id]").forEach(function (h) { tio.observe(h); });
  }

  /* ---------- cookie settings ---------- */
  var ck = $("form[data-cookies]");
  if (ck) {
    try { var pref = JSON.parse(localStorage.getItem("is-consent") || "null"); if (pref) { ck.elements.analytics.checked = !!pref.analytics; ck.elements.marketing.checked = !!pref.marketing; } } catch (e) { /* no storage */ }
    var save = function (a, m) { try { localStorage.setItem("is-consent", JSON.stringify({ analytics: a, marketing: m })); } catch (e) { /* no storage */ } toast("Your cookie choices are saved on this device."); };
    ck.addEventListener("submit", function (e) { e.preventDefault(); save(ck.elements.analytics.checked, ck.elements.marketing.checked); });
    $$("[data-ck]", ck).forEach(function (b) { b.addEventListener("click", function () { var all = b.getAttribute("data-ck") === "all"; ck.elements.analytics.checked = all; ck.elements.marketing.checked = all; save(all, all); }); });
  }
})();
