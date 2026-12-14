/* =====================================================================
   DIMMY & SPACES — main.js  (vanilla JS, no dependencies)
   Modules: config · loader · scroll effects · reveals · mobile menu ·
            project filter + lightbox · video · FAQ · cursor · form
   ===================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------
     CONFIG: edit these three values, nothing else needs touching
     ------------------------------------------------------------------ */
  var CONFIG = {
    whatsappNumber: "2348027254971",  // international format, no "+"
    formEndpoint: "",                 // optional: e.g. "https://formspree.io/f/xxxxxx". When set, the form POSTs here instead of opening WhatsApp
    businessEmail: ""                 // optional: when set, a "send by email" link is offered after submitting
  };

  var root = document.documentElement;
  var body = document.body;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(n, a, b) { return Math.min(Math.max(n, a), b); }

  /* ------------------------------------------------------------------
     1. LOADER: counts up with real asset readiness, then curtain-exits
     ------------------------------------------------------------------ */
  var loader = $("#loader");
  var loaderBar = $("#loaderBar");
  var loaderCount = $("#loaderCount");
  var loaded = false;

  function finishLoading() {
    if (loaded) return;
    loaded = true;
    root.classList.add("is-loaded");
    // Unlock scroll as the curtain clears
    window.setTimeout(function () {
      root.classList.remove("is-loading");
      if (loader) loader.style.display = "none";
    }, reduceMotion ? 0 : 950);
  }

  function runLoader() {
    if (!loader || reduceMotion) { finishLoading(); return; }

    var MIN = 2000;                 // minimum time on screen so the brand moment lands
    var MAX = 7000;                 // never trap a visitor on slow networks
    var start = performance.now();
    var ready = false;

    var heroImg = $(".hero__image");
    var tasks = [];
    if (document.fonts && document.fonts.ready) tasks.push(document.fonts.ready);
    if (heroImg) {
      tasks.push(heroImg.decode ? heroImg.decode().catch(function () {}) : new Promise(function (r) { heroImg.complete ? r() : heroImg.addEventListener("load", r); }));
    }
    Promise.all(tasks).then(function () { ready = true; }).catch(function () { ready = true; });

    (function tick(now) {
      var elapsed = now - start;
      var timeP = clamp(elapsed / MIN, 0, 1);
      var eased = 1 - Math.pow(1 - timeP, 3);
      // hold at 92% until assets are decoded
      var p = Math.min(eased, ready ? 1 : 0.92);
      var pct = Math.round(p * 100);
      loaderCount.textContent = pct;
      loaderBar.style.transform = "scaleX(" + p + ")";
      if ((p >= 1 && elapsed >= MIN) || elapsed > MAX) {
        loaderCount.textContent = 100;
        loaderBar.style.transform = "scaleX(1)";
        window.setTimeout(finishLoading, 250);
        return;
      }
      requestAnimationFrame(tick);
    })(start);
  }

  if (window.location.hash === "") window.scrollTo(0, 0);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  runLoader();

  /* ------------------------------------------------------------------
     2. SCROLL EFFECTS: solid nav, progress bar, parallax, FAB, current link
     ------------------------------------------------------------------ */
  var nav = $("#nav");
  var fab = $("#fab");
  var parallaxEls = $$("[data-parallax]");
  var navLinks = $$(".desktop-nav > a:not(.nav-quote)");
  var sections = ["home", "about", "services", "projects", "book", "contact"].map(function (id) { return document.getElementById(id); });
  var ticking = false;

  function onScrollFrame() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    root.style.setProperty("--scroll-y", y + "px");
    root.style.setProperty("--scroll-progress", max > 0 ? (y / max).toFixed(4) : 0);
    nav.classList.toggle("nav--solid", y > 30);
    fab.classList.toggle("is-visible", y > window.innerHeight * 0.8);

    if (!reduceMotion) {
      var vh = window.innerHeight;
      parallaxEls.forEach(function (el) {
        var r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var progress = (r.top + r.height / 2 - vh / 2) / vh; // -1..1
        el.style.translate = "0 " + (progress * -34).toFixed(1) + "px";
      });
    }

    // active nav link
    var current = null;
    sections.forEach(function (s) { if (s && s.getBoundingClientRect().top <= window.innerHeight * 0.35) current = s.id; });
    navLinks.forEach(function (a) { a.classList.toggle("is-current", a.getAttribute("href") === "#" + current); });
    ticking = false;
  }
  function requestScroll() { if (!ticking) { ticking = true; requestAnimationFrame(onScrollFrame); } }
  window.addEventListener("scroll", requestScroll, { passive: true });
  window.addEventListener("resize", requestScroll, { passive: true });
  onScrollFrame();

  // pointer parallax for the hero thumbnail (fine pointers only)
  if (finePointer && !reduceMotion) {
    var pf = 0;
    window.addEventListener("pointermove", function (e) {
      if (pf) return;
      pf = requestAnimationFrame(function () {
        root.style.setProperty("--pointer-x", (e.clientX / window.innerWidth - 0.5).toFixed(3));
        root.style.setProperty("--pointer-y", (e.clientY / window.innerHeight - 0.5).toFixed(3));
        pf = 0;
      });
    }, { passive: true });
  }

  /* ------------------------------------------------------------------
     3. REVEALS: IntersectionObserver with staggered delays
     ------------------------------------------------------------------ */
  var revealObserver = null;
  function observeReveals(scope) {
    var items = $$(".reveal:not(.is-visible)", scope);
    if (!("IntersectionObserver" in window)) { items.forEach(function (el) { el.classList.add("is-visible"); }); return; }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { entry.target.classList.add("is-visible"); revealObserver.unobserve(entry.target); }
        });
      }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
    }
    items.forEach(function (el, i) {
      el.style.setProperty("--reveal-delay", (i % 4) * 80 + "ms");
      revealObserver.observe(el);
    });
  }
  observeReveals(document);

  /* ------------------------------------------------------------------
     4. MOBILE MENU (hamburger)
     ------------------------------------------------------------------ */
  var toggle = $("#menuToggle");
  var menu = $("#mobileMenu");
  var lastFocus = null;

  function setMenu(open) {
    toggle.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    nav.classList.toggle("nav--menu-open", open);
    body.classList.toggle("is-locked", open);
    if (open) { lastFocus = document.activeElement; $("a", menu).focus({ preventScroll: true }); }
    else if (lastFocus) { lastFocus.focus({ preventScroll: true }); }
  }
  toggle.addEventListener("click", function () { setMenu(!menu.classList.contains("is-open")); });
  $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  window.addEventListener("resize", function () { if (window.innerWidth > 980 && menu.classList.contains("is-open")) setMenu(false); });
  menu.setAttribute("aria-hidden", "true");

  /* ------------------------------------------------------------------
     5. PROJECTS: filter + lightbox
     ------------------------------------------------------------------ */
  var grid = $("#projectGrid");
  var cards = $$(".project-card", grid);
  var filterBtns = $$(".project-filters button");

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filterBtns.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
      var f = btn.getAttribute("data-filter");
      var shown = 0;
      cards.forEach(function (card) {
        var match = f === "All" || card.getAttribute("data-category") === f;
        card.classList.remove("is-entering");
        card.classList.toggle("is-hidden", !match);
        if (match) {
          card.classList.add("is-visible"); // skip curtain on re-filter, play entry animation instead
          void card.offsetWidth;
          card.style.animationDelay = shown * 70 + "ms";
          card.classList.add("is-entering");
          shown++;
        }
      });
    });
  });

  var lb = $("#lightbox");
  var lbImg = $("#lbImage");
  var lbInner = $("#lbInner");
  var lbIndex = 0;
  var lbList = [];
  var lbOpener = null;

  function lbRender(swap) {
    var card = lbList[lbIndex];
    var src = $("img", card);
    lbImg.src = src.currentSrc || src.src;
    lbImg.alt = card.getAttribute("data-title") || "";
    $("#lbCategory").textContent = card.getAttribute("data-category");
    $("#lbTitle").textContent = card.getAttribute("data-title");
    $("#lbCount").textContent = (lbIndex + 1) + " / " + lbList.length;
    $("#lbPrev").hidden = $("#lbNext").hidden = lbList.length < 2;
    if (swap) { lbInner.classList.remove("is-swapping"); void lbInner.offsetWidth; lbInner.classList.add("is-swapping"); }
  }
  function lbOpen(card) {
    lbList = cards.filter(function (c) { return !c.classList.contains("is-hidden"); });
    lbIndex = lbList.indexOf(card);
    lbOpener = card;
    lbRender(false);
    lb.hidden = false;
    body.classList.add("is-locked");
    $("#lbClose").focus({ preventScroll: true });
  }
  function lbClose() {
    lb.hidden = true;
    body.classList.remove("is-locked");
    if (lbOpener) lbOpener.focus({ preventScroll: true });
  }
  function lbStep(dir) {
    lbIndex = (lbIndex + dir + lbList.length) % lbList.length;
    lbRender(true);
  }
  cards.forEach(function (card) { card.addEventListener("click", function () { lbOpen(card); }); });
  $("#lbClose").addEventListener("click", lbClose);
  $("#lbPrev").addEventListener("click", function (e) { e.stopPropagation(); lbStep(-1); });
  $("#lbNext").addEventListener("click", function (e) { e.stopPropagation(); lbStep(1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) lbClose(); });
  lbInner.addEventListener("click", function (e) { e.stopPropagation(); });

  // touch swipe
  var touchX = null;
  lb.addEventListener("touchstart", function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50 && lbList.length > 1) lbStep(dx < 0 ? 1 : -1);
    touchX = null;
  }, { passive: true });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (!lb.hidden) lbClose();
      else if (menu.classList.contains("is-open")) setMenu(false);
    }
    if (!lb.hidden) {
      if (e.key === "ArrowRight") lbStep(1);
      if (e.key === "ArrowLeft") lbStep(-1);
      if (e.key === "Tab") { // light focus trap
        var f = $$("button:not([hidden])", lb);
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
  });

  /* ------------------------------------------------------------------
     6. VIDEO: autoplay in view, pause out of view, custom controls
     ------------------------------------------------------------------ */
  var video = $("#showreel");
  var playBtn = $("#videoPlay");
  var userPaused = false;

  function setPlayUI() { var paused = video.paused; playBtn.classList.toggle("is-paused", paused); playBtn.setAttribute("aria-label", paused ? "Play video" : "Pause video"); }
  function safePlay() { var p = video.play(); if (p && p.catch) p.catch(function () { setPlayUI(); }); }

  if (video) {
    video.muted = true; video.volume = 0; // silent by design
    if (reduceMotion) { userPaused = true; }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && !userPaused) safePlay();
          else video.pause();
          setPlayUI();
        });
      }, { threshold: 0.35 }).observe(video);
    }
    video.addEventListener("play", setPlayUI);
    video.addEventListener("pause", setPlayUI);
    playBtn.addEventListener("click", function () {
      if (video.paused) { userPaused = false; safePlay(); } else { userPaused = true; video.pause(); }
      setPlayUI();
    });
    setPlayUI();
  }

  /* ------------------------------------------------------------------
     7. FAQ ACCORDION (one open at a time)
     ------------------------------------------------------------------ */
  var faqItems = $$(".faq-item");
  faqItems.forEach(function (item) {
    var btn = $(".faq-q", item);
    btn.addEventListener("click", function () {
      var open = !item.classList.contains("is-open");
      faqItems.forEach(function (i) { i.classList.remove("is-open"); $(".faq-q", i).setAttribute("aria-expanded", "false"); });
      if (open) { item.classList.add("is-open"); btn.setAttribute("aria-expanded", "true"); }
    });
  });

  /* ------------------------------------------------------------------
     8. CURSOR FOLLOWER (fine pointers only)
     ------------------------------------------------------------------ */
  var cursor = $("#cursor");
  if (finePointer && !reduceMotion && cursor) {
    var cx = 0, cy = 0, tx = 0, ty = 0, raf = null;
    window.addEventListener("pointermove", function (e) {
      tx = e.clientX; ty = e.clientY;
      cursor.classList.add("is-active");
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.addEventListener("pointerleave", function () { cursor.classList.remove("is-active"); });
    function loop() {
      cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
      cursor.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
      raf = (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) ? requestAnimationFrame(loop) : null;
    }
    document.addEventListener("pointerover", function (e) {
      cursor.classList.toggle("is-hover", !!e.target.closest("a, button, .project-card, select, summary"));
    });
  }

  /* ------------------------------------------------------------------
     9. SERVICE LINKS pre-select the service in the form
     ------------------------------------------------------------------ */
  var serviceSelect = $("#f-service");
  $$("[data-service]").forEach(function (a) {
    a.addEventListener("click", function () { serviceSelect.value = a.getAttribute("data-service"); validateField(serviceSelect); });
  });

  /* ------------------------------------------------------------------
     10. ENQUIRY FORM: validation, phone formatting, WhatsApp / endpoint
     ------------------------------------------------------------------ */
  var form = $("#enquiryForm");
  var fName = $("#f-name"), fPhone = $("#f-phone"), fEmail = $("#f-email"), fMessage = $("#f-message");
  var statusBox = $("#formStatus");
  var submitBtn = $("#submitBtn");
  var charCount = $("#charCount");

  // Nigerian numbers: 0803 123 4567 · +234 803 123 4567 · 234803... (also accepts international numbers 8–15 digits)
  function normalisePhone(raw) {
    var d = String(raw).replace(/[^\d+]/g, "");
    if (d.indexOf("+") > 0) d = d.replace(/\+/g, "");
    var digits = d.replace(/\D/g, "");
    if (/^0\d{10}$/.test(digits)) return { ok: /^0[789][01]\d{8}$/.test(digits), e164: "+234" + digits.slice(1) };
    if (/^234\d{10}$/.test(digits)) return { ok: /^234[789][01]\d{8}$/.test(digits), e164: "+" + digits };
    if (d.charAt(0) === "+" && digits.length >= 8 && digits.length <= 15) return { ok: true, e164: "+" + digits };
    return { ok: false, e164: "" };
  }
  function prettyPhone(raw) {
    var plus = raw.trim().charAt(0) === "+";
    var d = raw.replace(/\D/g, "").slice(0, plus ? 13 : 11);
    if (plus && d.indexOf("234") === 0) {
      var r = d.slice(3);
      return "+234" + (r ? " " + r.slice(0, 3) : "") + (r.length > 3 ? " " + r.slice(3, 6) : "") + (r.length > 6 ? " " + r.slice(6, 10) : "");
    }
    if (plus) return "+" + d;
    return d.slice(0, 4) + (d.length > 4 ? " " + d.slice(4, 7) : "") + (d.length > 7 ? " " + d.slice(7, 11) : "");
  }
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  var rules = {
    name: function (v) { v = v.trim(); if (!v) return "Please tell us your name."; if (v.length < 2) return "Name looks too short."; if (/\d{3,}/.test(v)) return "Please enter your name, not a number."; return ""; },
    phone: function (v) { if (!v.trim()) return "Please enter a phone number we can reach you on."; return normalisePhone(v).ok ? "" : "Enter a valid number, e.g. 0802 725 4971 or +234 802 725 4971."; },
    email: function (v) { v = v.trim(); if (!v) return ""; return EMAIL_RE.test(v) ? "" : "That email doesn't look right. Check for typos."; },
    service: function (v) { return v ? "" : "Please choose a service."; },
    message: function (v) { v = v.trim(); if (!v) return "Tell us a little about your project."; if (v.length < 10) return "A few more details would help (10+ characters)."; return ""; }
  };

  function validateField(el) {
    var key = el.name;
    if (!rules[key]) return true;
    var msg = rules[key](el.value);
    var wrap = el.closest(".field");
    var out = $("#e-" + key);
    wrap.classList.toggle("is-invalid", !!msg);
    wrap.classList.toggle("is-valid", !msg && el.value.trim() !== "");
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    if (out) { out.textContent = msg; el.setAttribute("aria-describedby", msg ? out.id : ""); }
    return !msg;
  }

  [fName, fPhone, fEmail, serviceSelect, fMessage].forEach(function (el) {
    el.addEventListener("blur", function () { if (el.value !== "" || el.closest(".field").classList.contains("is-invalid")) validateField(el); });
    el.addEventListener("input", function () { if (el.closest(".field").classList.contains("is-invalid")) validateField(el); });
    el.addEventListener("change", function () { validateField(el); });
  });
  fPhone.addEventListener("input", function () {
    var caretAtEnd = fPhone.selectionStart === fPhone.value.length;
    var pretty = prettyPhone(fPhone.value);
    if (pretty !== fPhone.value && caretAtEnd) fPhone.value = pretty;
  });
  fMessage.addEventListener("input", function () { charCount.textContent = fMessage.value.length + " / 800"; });

  function showStatus(html, isError) {
    statusBox.hidden = false;
    statusBox.innerHTML = html;
    statusBox.classList.toggle("is-error", !!isError);
    statusBox.classList.remove("is-pop"); void statusBox.offsetWidth; statusBox.classList.add("is-pop");
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function buildMessage(d) {
    return [
      "Hello Dimmy & Spaces, I would like to discuss a project.",
      "",
      "Name: " + d.name,
      "Phone: " + d.phone,
      "Email: " + (d.email || "Not provided"),
      "Service: " + d.service,
      "Project: " + d.message
    ].join("\n");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    statusBox.hidden = true;

    // honeypot: silently succeed for bots
    if (form.elements.website && form.elements.website.value) return;

    var fields = [fName, fPhone, fEmail, serviceSelect, fMessage];
    var firstBad = null;
    fields.forEach(function (el) { if (!validateField(el) && !firstBad) firstBad = el; });
    if (firstBad) { firstBad.focus(); showStatus("Please fix the highlighted fields and try again.", true); return; }

    var phone = normalisePhone(fPhone.value);
    var data = {
      name: fName.value.trim(),
      phone: phone.e164 || fPhone.value.trim(),
      email: fEmail.value.trim(),
      service: serviceSelect.value,
      message: fMessage.value.trim()
    };
    var text = buildMessage(data);
    var waUrl = "https://wa.me/" + CONFIG.whatsappNumber + "?text=" + encodeURIComponent(text);
    var label = $(".btn-label", submitBtn);

    function done(extra) {
      form.reset();
      $$(".field", form).forEach(function (f) { f.classList.remove("is-valid", "is-invalid"); });
      charCount.textContent = "0 / 800";
      submitBtn.disabled = false;
      label.textContent = "Submit Enquiry";
      showStatus(extra, false);
    }

    submitBtn.disabled = true;
    label.textContent = "Sending…";

    if (CONFIG.formEndpoint) {
      fetch(CONFIG.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error("bad status"); done("<strong>Thank you, " + esc(data.name.split(" ")[0]) + ".</strong> Your enquiry has been sent. We'll be in touch on " + esc(data.phone) + " shortly."); })
        .catch(function () {
          submitBtn.disabled = false; label.textContent = "Submit Enquiry";
          showStatus("We couldn't send that just now. <a href=\"" + waUrl + "\" target=\"_blank\" rel=\"noopener noreferrer\">Send it on WhatsApp instead</a> or call <a href=\"tel:+2348027254971\">0802 725 4971</a>.", true);
        });
      return;
    }

    // Default: hand off to WhatsApp (works on every device, no backend required)
    var win = window.open(waUrl, "_blank", "noopener");
    var mail = CONFIG.businessEmail
      ? ' Prefer email? <a href="mailto:' + CONFIG.businessEmail + "?subject=" + encodeURIComponent("Project enquiry: " + data.service) + "&body=" + encodeURIComponent(text) + '">Send by email</a>.'
      : "";
    done("<strong>Thank you, " + esc(data.name.split(" ")[0]) + ".</strong> " +
      (win ? "WhatsApp should now be open with your enquiry ready to send. " : "") +
      "If nothing opened, <a href=\"" + waUrl + "\" target=\"_blank\" rel=\"noopener noreferrer\">tap here to continue on WhatsApp</a>." + mail);
  });

  /* ------------------------------------------------------------------
     BOOKING: calendar (dates from js/availability.js) + request
     ------------------------------------------------------------------ */
  (function () {
    var cfg = window.AVAILABILITY || {};
    var bf = $("#bookingForm"), daysEl = $("#calDays"), chosen = $("#bookChosen"), out = $("#bookStatus");
    function iso(d) { return d.toISOString().slice(0, 10); }
    function utc(y, m, d) { return new Date(Date.UTC(y, m, d)); }
    function fmt(d, o) { o.timeZone = "UTC"; return d.toLocaleDateString("en-GB", o); }
    var now = new Date(Date.now() + 3600000); // Lagos is UTC+1
    var y0 = now.getUTCFullYear(), m0 = now.getUTCMonth();
    var ahead = cfg.monthsAhead || 3, offset = 0, picked = null;

    function isOpen(d) {
      return iso(d) > iso(now) &&
        (cfg.closedWeekdays || []).indexOf(d.getUTCDay()) < 0 &&
        (cfg.unavailable || []).indexOf(iso(d)) < 0;
    }
    function render() {
      var first = utc(y0, m0 + offset, 1);
      var y = first.getUTCFullYear(), m = first.getUTCMonth();
      $("#calTitle").textContent = fmt(first, { month: "long", year: "numeric" });
      $("#calPrev").disabled = offset === 0;
      $("#calNext").disabled = offset >= ahead;
      daysEl.innerHTML = "";
      for (var i = 0; i < (first.getUTCDay() + 6) % 7; i++) daysEl.appendChild(document.createElement("span"));
      var total = utc(y, m + 1, 0).getUTCDate();
      for (var n = 1; n <= total; n++) (function (d) {
        var b = document.createElement("button"), open = isOpen(d);
        b.type = "button";
        b.textContent = d.getUTCDate();
        b.disabled = !open;
        b.setAttribute("aria-label", fmt(d, { weekday: "long", day: "numeric", month: "long" }) + (open ? "" : ", not available"));
        b.setAttribute("aria-pressed", String(!!picked && iso(picked) === iso(d)));
        b.addEventListener("click", function () {
          picked = d;
          $$("button", daysEl).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
          chosen.textContent = fmt(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
          out.hidden = true;
        });
        daysEl.appendChild(b);
      })(utc(y, m, n));
    }
    $("#calPrev").addEventListener("click", function () { offset--; render(); });
    $("#calNext").addEventListener("click", function () { offset++; render(); });

    function say(html, bad) { out.hidden = false; out.innerHTML = html; out.classList.toggle("is-error", !!bad); }

    bf.addEventListener("submit", function (e) {
      e.preventDefault();
      var el = bf.elements;
      var name = el.namedItem("name").value.trim(), phone = normalisePhone(el.namedItem("phone").value);
      if (!picked) return say("Please choose a day on the calendar.", true);
      if (name.length < 2) return say("Please tell us your name.", true);
      if (!phone.ok) return say("Enter a valid phone number, e.g. 0803 123 4567.", true);
      var data = { date: chosen.textContent, time: el.namedItem("time").value, type: el.namedItem("type").value, name: name, phone: phone.e164, notes: el.namedItem("notes").value.trim() };
      var text = "Hello Dimmy & Spaces, I would like to book an appointment.\n\nDate: " + data.date + "\nTime: " + data.time + "\nType: " + data.type + "\nName: " + data.name + "\nPhone: " + data.phone + "\nNotes: " + (data.notes || "None") + "\n\nPlease confirm if this day is available.";
      var url = "https://wa.me/" + CONFIG.whatsappNumber + "?text=" + encodeURIComponent(text);
      var link = '<a href="' + url + '" target="_blank" rel="noopener noreferrer">';
      if (CONFIG.formEndpoint) {
        fetch(CONFIG.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) })
          .then(function (r) { if (!r.ok) throw new Error(); say("Request sent. Your day is booked only after we confirm it."); })
          .catch(function () { say("We couldn’t send that. " + link + "Send it on WhatsApp instead</a>.", true); });
        return;
      }
      window.open(url, "_blank", "noopener");
      say("Press send in WhatsApp. Your day is booked only after we confirm it. " + link + "WhatsApp didn’t open?</a>");
    });
    render();
  })();

  /* ------------------------------------------------------------------
     11. SMALL THINGS
     ------------------------------------------------------------------ */
  $("#year").textContent = new Date().getFullYear();
  $("#toTop").addEventListener("click", function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); });
})();
