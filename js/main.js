/* Reverie Lighting Co. — interactions */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nav = document.getElementById("mainNav");
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Work-in-progress modal for unfinished links ---------- */
  const wipModalEl = document.getElementById("wipModal");
  const wipModal = new bootstrap.Modal(wipModalEl);
  const wipSection = document.getElementById("wipSection");

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-wip]");
    if (!trigger || e.target.closest(".rv-fav")) return;
    e.preventDefault();
    wipSection.textContent = trigger.dataset.wip;
    collapseMobileNav();
    wipModal.show();
  });

  /* ---------- Wishlist hearts ---------- */
  const toast = new bootstrap.Toast(document.getElementById("rvToast"), { delay: 2200 });
  const toastText = document.getElementById("rvToastText");

  document.querySelectorAll(".rv-fav").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const active = btn.classList.toggle("active");
      btn.querySelector("i").className = active ? "bi bi-heart-fill" : "bi bi-heart";
      const name = btn.closest(".rv-product").dataset.wip;
      toastText.textContent = active ? `${name} added to wishlist` : `${name} removed from wishlist`;
      toast.show();
    });
  });

  /* ---------- Navbar: scrolled state, active link, mobile collapse ---------- */
  const navLinks = document.getElementById("navLinks");
  function collapseMobileNav() {
    if (navLinks.classList.contains("show")) bootstrap.Collapse.getOrCreateInstance(navLinks).hide();
  }
  document.querySelectorAll('.rv-nav a[href^="#"]:not([data-wip])').forEach((a) =>
    a.addEventListener("click", collapseMobileNav)
  );

  const sectionLinks = [...document.querySelectorAll('.rv-nav .nav-link[href^="#"]:not([data-wip])')];
  const sections = sectionLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  function updateActiveLink() {
    const probe = window.scrollY + window.innerHeight * 0.35;
    let current = sections[0];
    sections.forEach((s) => {
      if (s.getBoundingClientRect().top + window.scrollY <= probe) current = s;
    });
    // at the very bottom, highlight the last section (Contact)
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) current = sections[sections.length - 1];
    sectionLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + current.id));
  }

  /* ---------- Newsletter form ---------- */
  const form = document.getElementById("newsletterForm");
  const email = document.getElementById("newsEmail");
  const msg = document.getElementById("newsMsg");
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const value = email.value.trim();
    if (!EMAIL_RE.test(value)) {
      form.classList.add("is-invalid");
      msg.className = "rv-news-msg err";
      msg.textContent = "Please enter a valid email address.";
      email.focus();
      return;
    }
    const list = JSON.parse(localStorage.getItem("rvSubscribers") || "[]");
    const already = list.includes(value.toLowerCase());
    if (!already) {
      list.push(value.toLowerCase());
      localStorage.setItem("rvSubscribers", JSON.stringify(list));
    }
    form.classList.remove("is-invalid");
    msg.className = "rv-news-msg ok";
    msg.textContent = already
      ? "You're already on the list. Thanks for staying in the loop!"
      : "Thank you! You're subscribed to exclusive updates and offers.";
    form.reset();
  });
  email.addEventListener("input", () => {
    form.classList.remove("is-invalid");
    msg.textContent = "";
  });

  /* ---------- Contact form ---------- */
  const cForm = document.getElementById("contactForm");
  const cMsg = document.getElementById("contactMsg");
  const cFields = {
    name: document.getElementById("cName"),
    email: document.getElementById("cEmail"),
    msg: document.getElementById("cMsg"),
  };
  const cRules = {
    name: (v) => v.trim().length > 1,
    email: (v) => EMAIL_RE.test(v.trim()),
    msg: (v) => v.trim().length >= 10,
  };

  cForm.addEventListener("submit", (e) => {
    e.preventDefault();
    let firstBad = null;
    Object.entries(cFields).forEach(([key, el]) => {
      const valid = cRules[key](el.value);
      el.classList.toggle("is-invalid", !valid);
      if (!valid && !firstBad) firstBad = el;
    });
    if (firstBad) {
      cMsg.textContent = "";
      firstBad.focus();
      return;
    }

    // No backend yet: keep a local copy so nothing typed is lost.
    const inbox = JSON.parse(localStorage.getItem("rvMessages") || "[]");
    inbox.push({
      name: cFields.name.value.trim(),
      email: cFields.email.value.trim(),
      phone: document.getElementById("cPhone").value.trim(),
      topic: document.getElementById("cTopic").value,
      message: cFields.msg.value.trim(),
      sentAt: new Date().toISOString(),
    });
    localStorage.setItem("rvMessages", JSON.stringify(inbox));

    cMsg.textContent = `Thanks, ${cFields.name.value.trim().split(" ")[0]}! We'll be in touch soon.`;
    cForm.reset();
  });
  Object.values(cFields).forEach((el) =>
    el.addEventListener("input", () => {
      el.classList.remove("is-invalid");
      cMsg.textContent = "";
    })
  );

  /* ---------- Abstract-art backdrop (canvas) ---------- */
  const canvas = document.getElementById("rvAbstract");
  const ctx = canvas.getContext("2d");
  let cw = 0, ch = 0, dpr = 1;

  // drifting light orbs: [hue colour, radius factor, speed, phase]
  const orbs = [
    ["232,162,74", 0.55, 0.00011, 0],
    ["194,122,63", 0.45, 0.00015, 2.1],
    ["150,60,30", 0.6, 0.00009, 4.2],
    ["243,194,122", 0.3, 0.0002, 1.3],
    ["120,40,20", 0.5, 0.00013, 5.4],
  ];
  const LINES = 22;

  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cw = window.innerWidth;
    ch = window.innerHeight;
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawArt(t) {
    const scroll = window.scrollY;
    const s = scroll * 0.0012; // scroll nudges the pattern

    // base
    const base = ctx.createLinearGradient(0, 0, cw, ch);
    base.addColorStop(0, "#0c0401");
    base.addColorStop(0.5, "#170903");
    base.addColorStop(1, "#0a0301");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, cw, ch);

    // glowing orbs
    ctx.globalCompositeOperation = "lighter";
    const m = Math.max(cw, ch);
    orbs.forEach(([rgb, rf, sp, ph], i) => {
      const x = cw * (0.5 + 0.42 * Math.sin(t * sp + ph + s * 0.6));
      const y = ch * (0.5 + 0.38 * Math.cos(t * sp * 1.3 + ph * 1.7 - s));
      const r = m * rf;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${i === 3 ? 0.26 : 0.2})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cw, ch);
    });

    // flowing contour lines
    ctx.globalCompositeOperation = "source-over";
    ctx.lineWidth = 1.2;
    const step = Math.max(12, cw / 70);
    for (let i = 0; i < LINES; i++) {
      const y0 = (ch / (LINES - 1)) * i;
      const amp1 = 28 + (i % 5) * 9;
      const amp2 = 14 + (i % 3) * 7;
      const alpha = 0.07 + 0.13 * (0.5 + 0.5 * Math.sin(i * 1.7 + t * 0.0004));
      ctx.strokeStyle = `rgba(232,162,74,${alpha.toFixed(3)})`;
      ctx.beginPath();
      for (let x = -step; x <= cw + step; x += step) {
        const y =
          y0 +
          Math.sin(x * 0.0035 + t * 0.00025 + i * 0.45 + s) * amp1 +
          Math.sin(x * 0.009 - t * 0.0004 + i * 0.9 - s * 1.5) * amp2;
        x === -step ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // slow-turning rings
    const rings = [
      [cw * 0.82, ch * 0.25, Math.min(cw, ch) * 0.28, 1],
      [cw * 0.15, ch * 0.78, Math.min(cw, ch) * 0.2, -1],
    ];
    rings.forEach(([x, y, r, dir]) => {
      for (let k = 0; k < 3; k++) {
        const rot = dir * (t * 0.00008 + s * 0.8) + k * 0.9;
        ctx.strokeStyle = `rgba(243,194,122,${0.16 - k * 0.04})`;
        ctx.beginPath();
        ctx.arc(x, y, r + k * 26, rot, rot + Math.PI * (1.1 + k * 0.25));
        ctx.stroke();
      }
    });
  }

  let artDrawn = false;
  function artLoop(t) {
    // the opaque hero covers the canvas at the very top, so skip work there
    if (!artDrawn || window.scrollY > 4) {
      drawArt(t);
      artDrawn = true;
    }
    if (!reduceMotion) requestAnimationFrame(artLoop);
  }
  sizeCanvas();
  window.addEventListener("resize", () => {
    sizeCanvas();
    drawArt(performance.now());
  });
  if (reduceMotion) window.addEventListener("scroll", () => drawArt(performance.now()), { passive: true });
  requestAnimationFrame(artLoop);

  /* ---------- Intro screen ---------- */
  const loader = document.getElementById("rvLoader");
  const introStart = performance.now();
  const MIN_INTRO = reduceMotion ? 0 : 2700; // cord drops, is pulled, logo switches on
  let introDone = false;

  function finishIntro() {
    if (introDone) return;
    introDone = true;
    const wait = Math.max(0, MIN_INTRO - (performance.now() - introStart));
    setTimeout(() => {
      document.body.classList.remove("is-loading");
      setTimeout(() => loader && loader.remove(), 1300);
    }, wait);
  }
  if (document.readyState === "complete") finishIntro();
  else window.addEventListener("load", finishIntro);
  setTimeout(finishIntro, 5000); // never keep visitors waiting on a slow image

  /* ---------- Reveal on scroll: animate in on enter, out on leave ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          const el = en.target;
          if (en.isIntersecting) {
            el.classList.add("in");
          } else {
            el.classList.remove("in");
            // left through the top -> park it above, so it slides back down when scrolling up
            el.classList.toggle("above", en.boundingClientRect.top < 0);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---------- Parallax ---------- */
  const hero = document.querySelector(".rv-hero");
  const heroLayers = [...document.querySelectorAll(".rv-hero .rv-layer")];
  // elements outside the hero that drift relative to their section
  const speedEls = [...document.querySelectorAll("[data-speed]")];

  let mouseX = 0, mouseY = 0;   // target, -1..1
  let curX = 0, curY = 0;       // eased
  let ticking = false;

  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("mousemove", (e) => {
      const r = hero.getBoundingClientRect();
      mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
      mouseY = ((e.clientY - r.top) / r.height) * 2 - 1;
      requestTick();
    });
    hero.addEventListener("mouseleave", () => {
      mouseX = mouseY = 0;
      requestTick();
    });
  }

  function render() {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;

    nav.classList.toggle("scrolled", y > 40);
    updateActiveLink();

    if (reduceMotion) return;

    // ease mouse movement for a soft, floaty feel
    curX += (mouseX - curX) * 0.08;
    curY += (mouseY - curY) * 0.08;

    // Hero layers: farther layers (higher depth) lag behind the scroll more
    if (y < vh * 1.2) {
      heroLayers.forEach((layer) => {
        const depth = parseFloat(layer.dataset.depth) || 0;
        const m = parseFloat(layer.dataset.mouse) || 0;
        const tx = -curX * m;
        const ty = y * depth - curY * m;
        layer.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        if (layer.classList.contains("rv-layer-title")) {
          layer.style.opacity = Math.max(0, 1 - y / (vh * 0.7));
        }
      });
    }

    // Section parallax: offset is relative to the element's distance from viewport centre
    speedEls.forEach((el) => {
      const host = el.parentElement.getBoundingClientRect();
      if (host.bottom < -200 || host.top > vh + 200) return;
      const offset = (host.top + host.height / 2 - vh / 2) * parseFloat(el.dataset.speed);
      el.style.transform = `translate3d(0, ${offset}px, 0)`;
    });

    // keep easing until the mouse target is reached
    if (Math.abs(mouseX - curX) > 0.001 || Math.abs(mouseY - curY) > 0.001) requestTick();
  }

  function requestTick() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(render);
    }
  }

  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", requestTick);
  render();
})();
