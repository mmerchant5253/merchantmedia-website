/* Merchant Media site script. Loaded with defer, so the DOM is parsed. */
(function () {
  "use strict";

  var doc = document;

  // The email policy moved to its own page. Old links to /#email-policy land there.
  if (window.location.hash === "#email-policy" && !doc.getElementById("email-policy")) {
    window.location.replace("/email-policy");
    return;
  }

  function each(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }

  // ---------- Scroll reveal ----------
  (function () {
    var revealEls = doc.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      each(revealEls, function (el) { el.classList.add("in"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    each(revealEls, function (el) { observer.observe(el); });
  })();

  // ---------- Reveal fallback: observer may never fire in some viewers ----------
  (function () {
    function inView(el) {
      var r = el.getBoundingClientRect();
      return r.top < window.innerHeight * 0.92 && r.bottom > 0;
    }
    function revealInView() {
      each(doc.querySelectorAll(".reveal:not(.in)"), function (el) {
        if (inView(el)) el.classList.add("in");
      });
    }
    window.addEventListener("scroll", revealInView, { passive: true });
    window.addEventListener("resize", revealInView);
    window.addEventListener("load", function () { setTimeout(revealInView, 600); });
    setTimeout(revealInView, 1200);
  })();

  // ---------- Questions: brand / creator switch, one answer open per list ----------
  each(doc.querySelectorAll(".faq-q"), function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest(".faq-item");
      var open = !item.classList.contains("open");
      each(item.parentNode.children, function (other) {
        var on = other === item && open;
        other.classList.toggle("open", on);
        other.querySelector(".faq-q").setAttribute("aria-expanded", on ? "true" : "false");
      });
    });
  });
  each(doc.querySelectorAll("[data-faq]"), function (btn) {
    btn.addEventListener("click", function () {
      var kind = btn.getAttribute("data-faq");
      each(doc.querySelectorAll("[data-faq]"), function (b) {
        var on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      each(doc.querySelectorAll("[data-faq-list]"), function (list) {
        list.classList.toggle("active", list.getAttribute("data-faq-list") === kind);
      });
    });
  });

  // ---------- Mobile menu ----------
  var navToggle = doc.getElementById("nav-toggle");
  var navMenu = doc.getElementById("nav-menu");

  function menuIsOpen() {
    return !!navMenu && navMenu.classList.contains("open");
  }
  function setMenu(open) {
    if (!navToggle || !navMenu) return;
    navMenu.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  if (navToggle && navMenu) {
    navToggle.addEventListener("click", function () {
      setMenu(!menuIsOpen());
    });
    navMenu.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("a")) setMenu(false);
    });
    doc.addEventListener("keydown", function (e) {
      if ((e.key === "Escape" || e.key === "Esc") && menuIsOpen()) {
        setMenu(false);
        navToggle.focus();
      }
    });
    doc.addEventListener("click", function (e) {
      if (!menuIsOpen()) return;
      if (navMenu.contains(e.target) || navToggle.contains(e.target)) return;
      setMenu(false);
    });
    if (window.matchMedia) {
      var wide = window.matchMedia("(min-width: 761px)");
      var onWide = function (mq) { if (mq.matches) setMenu(false); };
      if (wide.addEventListener) wide.addEventListener("change", onWide);
      else if (wide.addListener) wide.addListener(onWide);
    }
  }

  // ---------- Work with us tabs ----------
  var tabBtns = Array.prototype.slice.call(doc.querySelectorAll("[data-tab]"));
  var workSection = doc.getElementById("work-with-us");

  function selectTab(kind, moveFocus) {
    var known = tabBtns.some(function (b) { return b.getAttribute("data-tab") === kind; });
    if (!known) return false;
    tabBtns.forEach(function (b) {
      var on = b.getAttribute("data-tab") === kind;
      var panel = doc.getElementById("panel-" + b.getAttribute("data-tab"));
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
      if (panel) panel.classList.toggle("active", on);
      if (on && moveFocus) b.focus();
    });
    return true;
  }

  tabBtns.forEach(function (btn, index) {
    btn.addEventListener("click", function () {
      selectTab(btn.getAttribute("data-tab"), false);
    });
    btn.addEventListener("keydown", function (e) {
      var next = -1;
      if (e.key === "ArrowRight" || e.key === "Right") next = (index + 1) % tabBtns.length;
      else if (e.key === "ArrowLeft" || e.key === "Left") next = (index - 1 + tabBtns.length) % tabBtns.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = tabBtns.length - 1;
      if (next < 0) return;
      e.preventDefault();
      selectTab(tabBtns[next].getAttribute("data-tab"), true);
    });
  });

  // Buttons and links marked data-open-tab pick the tab, then the link's own
  // href (#work-with-us) scrolls to the section.
  each(doc.querySelectorAll("[data-open-tab]"), function (el) {
    el.addEventListener("click", function () {
      selectTab(el.getAttribute("data-open-tab"), false);
      setMenu(false);
    });
  });

  // #brand and #creator select the tab and bring the section into view.
  function tabFromHash() {
    var hash = window.location.hash;
    if (hash === "#brand") return "brand";
    if (hash === "#creator") return "creator";
    return "";
  }
  function applyHash() {
    var kind = tabFromHash();
    if (!kind || !selectTab(kind, false) || !workSection) return;
    workSection.scrollIntoView();
  }
  if (tabFromHash()) {
    selectTab(tabFromHash(), false);
    if (doc.readyState === "complete") applyHash();
    else window.addEventListener("load", applyHash);
  }
  window.addEventListener("hashchange", applyHash);

  // ---------- Active nav link while scrolling ----------
  (function () {
    if (!("IntersectionObserver" in window)) return;
    var links = {};
    var current = "";
    each(doc.querySelectorAll('.nav-links a[href^="#"]'), function (a) {
      var id = a.getAttribute("href").slice(1);
      if (id && doc.getElementById(id)) links[id] = a;
    });
    function setActive(id) {
      if (id === current) return;
      if (current && links[current]) {
        links[current].classList.remove("is-active");
        links[current].removeAttribute("aria-current");
      }
      current = id;
      if (id && links[id]) {
        links[id].classList.add("is-active");
        links[id].setAttribute("aria-current", "location");
      }
    }
    // A section is "current" while it crosses a thin band near mid-screen.
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var id = entry.target.id;
        if (entry.isIntersecting) setActive(id);
        else if (current === id) setActive("");
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    Object.keys(links).forEach(function (id) {
      observer.observe(doc.getElementById(id));
    });
  })();

  // ---------- Forms ----------
  // Submissions POST as JSON to the Cloudflare Worker, which emails them.
  // On an ok:true response the inline success message shows; on any failure
  // an inline error asks the visitor to email directly.
  var FORM_ENDPOINT = "https://merchantmedia-forms.merchmedia-mcp.workers.dev";

  function handleFormSubmit(form, successId, errorId, formKind) {
    if (!form) return;
    var successEl = doc.getElementById(successId);
    var errorEl = doc.getElementById(errorId);
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitLabel = submitBtn ? submitBtn.textContent : "";

    function showSuccess() {
      form.style.display = "none";
      if (errorEl) errorEl.classList.remove("show");
      if (successEl) successEl.classList.add("show");
    }
    function setSending(sending) {
      if (!submitBtn) return;
      submitBtn.disabled = sending;
      submitBtn.textContent = sending ? "Sending..." : submitLabel;
    }
    function showError() {
      setSending(false);
      if (errorEl) errorEl.classList.add("show");
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (submitBtn && submitBtn.disabled) return;

      // Honeypot: a filled "website" field means a bot. Look successful, send nothing.
      var trap = form.elements.namedItem("website");
      if (trap && trap.value) {
        showSuccess();
        return;
      }

      // Trim typed values before validating, so spaces alone do not pass "required".
      each(form.querySelectorAll("input, textarea"), function (field) {
        if (typeof field.value === "string") field.value = field.value.trim();
      });

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      if (errorEl) errorEl.classList.remove("show");
      var payload = { form_kind: formKind };
      new FormData(form).forEach(function (value, key) {
        payload[key] = typeof value === "string" ? value.trim() : value;
      });

      setSending(true);
      fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().catch(function () { return null; });
        })
        .then(function (data) {
          if (data && data.ok === true) showSuccess();
          else showError();
        })
        .catch(showError);
    });
  }
  handleFormSubmit(doc.getElementById("creator-form"), "creator-success", "creator-error", "creator");
  handleFormSubmit(doc.getElementById("brand-form"), "brand-success", "brand-error", "brand");

  // ---------- Loading screen: first page of a visit only ----------
  (function () {
    var root = doc.documentElement;
    var loader = doc.getElementById("loader");
    if (!loader || !root.classList.contains("loading")) return;
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      try { window.sessionStorage.setItem("mm-seen", "1"); } catch (e) {}
      loader.classList.add("out");
      root.classList.remove("loading");
      // Restart the red cutter so the logo build is seen from the beginning.
      var mark = doc.querySelector(".mark");
      if (mark && mark.setCurrentTime) mark.setCurrentTime(0);
      setTimeout(function () { loader.remove(); }, 700);
    }
    function ready() { setTimeout(finish, Math.max(0, 1500 - window.performance.now())); }
    if (doc.readyState === "complete") ready();
    else window.addEventListener("load", ready);
    setTimeout(finish, 4000);
  })();

  // ---------- Motion and the match picker ----------
  var calm = !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  (function () {
    var nav = doc.querySelector(".nav");
    var rail = doc.getElementById("rail");
    var steps = doc.querySelectorAll(".steps li");
    var queued = false;
    function paint() {
      queued = false;
      if (nav) nav.classList.toggle("solid", window.scrollY > 24);
      if (!rail || calm) return;
      var vh = window.innerHeight;
      var p = (vh * 0.82 - rail.getBoundingClientRect().top) / (vh * 0.5);
      p = Math.max(0, Math.min(1, p));
      rail.style.setProperty("--p", p.toFixed(3));
      each(steps, function (li, i) { li.classList.toggle("done", p > 0.02 + i / 3); });
    }
    function queue() {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(paint);
    }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    paint();
  })();

  // The steel disc tips slightly toward the pointer.
  (function () {
    var stage = doc.getElementById("stage");
    if (!stage || calm || !window.matchMedia("(hover: hover)").matches) return;
    var disc = stage.firstElementChild;
    var hero = doc.querySelector(".hero");
    hero.addEventListener("pointermove", function (e) {
      disc.style.setProperty("--ry", ((e.clientX / window.innerWidth - 0.5) * 12).toFixed(2) + "deg");
      disc.style.setProperty("--rx", ((0.5 - e.clientY / window.innerHeight) * 10).toFixed(2) + "deg");
    });
    hero.addEventListener("pointerleave", function () {
      disc.style.setProperty("--ry", "0deg");
      disc.style.setProperty("--rx", "0deg");
    });
  })();

  // On touch screens the photo nearest the middle turns to colour.
  (function () {
    if (!("IntersectionObserver" in window) || !window.matchMedia("(max-width: 860px), (hover: none)").matches) return;
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle("lit", en.isIntersecting); });
    }, { rootMargin: "-38% 0px -38% 0px" });
    each(doc.querySelectorAll(".panel"), function (p) { seen.observe(p); });
  })();

  (function () {
    var box = doc.getElementById("match");
    if (!box) return;
    var svg = box.querySelector("svg");
    var btns = Array.prototype.slice.call(box.querySelectorAll("button"));
    var gear = box.querySelectorAll(".gear li");
    var say = doc.getElementById("match-say");
    var now = 2, timer = 0;

    function fits(b) { return b.getAttribute("data-fits").split(" ").map(Number); }
    function draw() {
      var o = box.getBoundingClientRect();
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      [false, true].forEach(function (hot) {
        btns.forEach(function (b, i) {
          if ((i === now) !== hot) return;
          var a = b.getBoundingClientRect();
          fits(b).forEach(function (g) {
            var c = gear[g].getBoundingClientRect();
            var x1 = a.right - o.left, y1 = a.top + a.height / 2 - o.top;
            var x2 = c.left - o.left, y2 = c.top + c.height / 2 - o.top;
            var dy = Math.abs(y2 - y1), run = Math.max(0, (x2 - x1 - dy) / 2);
            var pts = run > 0
              ? [x1, y1, x1 + run, y1, x2 - run, y2, x2, y2]
              : [x1, y1, x1 + 8, y1, x2 - 8, y2, x2, y2];
            var path = doc.createElementNS("http://www.w3.org/2000/svg", "path");
            path.setAttribute("d", "M" + pts.join(" "));
            if (hot) { path.setAttribute("class", "hot"); path.setAttribute("pathLength", "1"); }
            svg.appendChild(path);
          });
        });
      });
    }
    function pick(i) {
      now = i;
      var on = fits(btns[i]);
      btns.forEach(function (b, n) { b.setAttribute("aria-pressed", n === i ? "true" : "false"); });
      each(gear, function (li, n) { li.classList.toggle("hot", on.indexOf(n) > -1); });
      if (say) say.textContent = btns[i].getAttribute("data-say");
      draw();
    }
    function stop() { window.clearInterval(timer); timer = -1; if (say) say.setAttribute("aria-live", "polite"); }
    btns.forEach(function (b, i) { b.addEventListener("click", function () { stop(); pick(i); }); });
    box.addEventListener("focusin", stop);
    each(doc.querySelectorAll(".panel"), function (p) {
      p.addEventListener("click", function () {
        btns.forEach(function (b, i) {
          if (b.getAttribute("data-niche") === p.getAttribute("data-niche")) { stop(); pick(i); }
        });
      });
    });
    pick(0);
    if ("ResizeObserver" in window) new ResizeObserver(draw).observe(box);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(draw);
    // Cycles by itself while on screen, until someone picks a channel.
    if (!calm && "IntersectionObserver" in window) {
      if (say) say.setAttribute("aria-live", "off");
      new IntersectionObserver(function (en) {
        if (timer === -1) return;
        window.clearInterval(timer);
        timer = en[0].isIntersecting ? window.setInterval(function () { pick((now + 1) % btns.length); }, 3800) : 0;
      }, { threshold: 0.4 }).observe(box);
    }
  })();

  // ---------- Email links ----------
  // The address is not written in the HTML, so simple scrapers can't harvest it.
  // Script joins the two halves and turns each placeholder into a mailto link.
  each(doc.querySelectorAll(".js-email"), function (a) {
    var addr = a.getAttribute("data-user") + "@" + a.getAttribute("data-domain");
    a.setAttribute("href", "mailto:" + addr);
    a.textContent = addr;
  });

  // ---------- Footer year ----------
  (function () {
    var yearEl = doc.getElementById("year");
    var year = new Date().getFullYear();
    if (yearEl && year >= 2026) yearEl.textContent = String(year);
  })();
})();
