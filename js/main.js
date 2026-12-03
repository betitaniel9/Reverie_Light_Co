/* Reverie Lighting Co. — interactions */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nav = document.getElementById("mainNav");
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- "Coming soon" modal for shop and social links ---------- */
  const wipModalEl = document.getElementById("wipModal");
  const wipModal = new bootstrap.Modal(wipModalEl);
  const wipSection = document.getElementById("wipSection");

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-wip]");
    if (!trigger) return;
    e.preventDefault();
    wipSection.textContent = trigger.dataset.wip;
    collapseMobileNav();
    wipModal.show();
  });

  const toast = new bootstrap.Toast(document.getElementById("rvToast"), { delay: 2200 });
  const toastText = document.getElementById("rvToastText");
  function showToast(text) {
    toastText.textContent = text;
    toast.show();
  }
  function readStore(key) {
    try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; }
  }

  /* ---------- Sparks: little bursts of light (cursor clicks, switch flicks, vouches) ---------- */
  const MAX_SPARKS = 60;
  let liveSparks = 0;
  function spark(x, y, { color = "#f3c27a", size = 6, dx = 0, dy = 0, dur = 800, glyph = "", rot = 0 } = {}) {
    if (reduceMotion || liveSparks >= MAX_SPARKS) return;
    const s = document.createElement("span");
    s.className = glyph ? "rv-spark is-glyph" : "rv-spark";
    if (glyph) s.textContent = glyph;
    s.style.cssText = `left:${x}px;top:${y}px;--c:${color};--s:${size}px;--dx:${dx}px;--dy:${dy}px;--d:${dur}ms;--r:${rot}deg`;
    s.setAttribute("aria-hidden", "true");
    liveSparks++;
    s.addEventListener("animationend", () => { s.remove(); liveSparks--; }, { once: true });
    document.body.appendChild(s);
  }
  function burst(x, y, { color = "#f3c27a", count = 10, spread = 60, glyph = "", size } = {}) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      const r = spread * (0.55 + Math.random() * 0.6);
      spark(x, y, {
        color,
        glyph,
        size: size || (glyph ? 10 + Math.random() * 8 : 4 + Math.random() * 5),
        dx: Math.cos(a) * r,
        dy: Math.sin(a) * r - (glyph ? 20 : 0),
        dur: 700 + Math.random() * 500,
        rot: glyph ? (Math.random() - 0.5) * 90 : 0,
      });
    }
  }
  function burstFrom(el, opts) {
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, opts);
  }

  /* ---------- Dual Mode Lamp demo: flick the switches on the base (up = on, down = off) ---------- */
  const demo = document.getElementById("lampDemo");
  const demoStatus = document.getElementById("demoStatus");
  const demoSwitches = [...demo.querySelectorAll(".rv-toggle")];
  const DEMO_TEXT = {
    off: "<strong>Lights off.</strong> Flick a switch up to turn on the lamp.",
    warm: "<strong>Warm white.</strong> A soft light under the head, gentle enough to sleep by.",
    cool: "<strong>White.</strong> A bright light around the head for studying and reading.",
    both: "<strong>Both lights.</strong> Turn on both switches when more light is needed.",
  };

  function flick(sw) {
    const on = sw.getAttribute("aria-pressed") !== "true";
    sw.setAttribute("aria-pressed", String(on));
    demo.classList.toggle(`${sw.dataset.light}-on`, on);
    demo.classList.remove("is-untouched");
    const warm = demo.classList.contains("warm-on");
    const cool = demo.classList.contains("cool-on");
    demoStatus.innerHTML = DEMO_TEXT[warm && cool ? "both" : warm ? "warm" : cool ? "cool" : "off"];
    if (on) burstFrom(sw, { color: sw.dataset.light === "warm" ? "#ffb04a" : "#e6eeff", count: 12, spread: 55 });
  }
  demoSwitches.forEach((sw) => {
    sw.addEventListener("click", () => flick(sw));
    sw.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        flick(sw);
      }
    });
  });

  /* ---------- Vouch buttons on upcoming lamps ---------- */
  const vouchedProducts = new Set(readStore("rvVouchedProducts"));
  function paintVouchBtn(btn, on) {
    btn.setAttribute("aria-pressed", String(on));
    btn.querySelector("i").className = on ? "bi bi-hand-thumbs-up-fill" : "bi bi-hand-thumbs-up";
    btn.querySelector("span").textContent = on ? "Vouched" : "Vouch";
  }
  document.querySelectorAll(".rv-vouch-btn").forEach((btn) => {
    const name = btn.dataset.product;
    paintVouchBtn(btn, vouchedProducts.has(name));
    btn.addEventListener("click", () => {
      const on = !vouchedProducts.has(name);
      on ? vouchedProducts.add(name) : vouchedProducts.delete(name);
      localStorage.setItem("rvVouchedProducts", JSON.stringify([...vouchedProducts]));
      paintVouchBtn(btn, on);
      btn.classList.remove("pop");
      void btn.offsetWidth; // restart the pop animation
      btn.classList.add("pop");
      if (on) burstFrom(btn, { glyph: "♥", color: "#ffb04a", count: 7, spread: 50 });
      showToast(on ? `You vouched for the ${name}. Thank you!` : `Vouch removed from the ${name}.`);
    });
  });

  /* ---------- Leave a vouch (kept in this browser; there is no backend) ---------- */
  const vForm = document.getElementById("vouchForm");
  const vWall = document.getElementById("vouchWall");
  const vEmpty = document.getElementById("vouchEmpty");
  const vFields = { name: document.getElementById("vName"), msg: document.getElementById("vMsg") };
  const vUse = document.getElementById("vUse");

  function renderVouch(v) {
    const card = document.createElement("article");
    card.className = "rv-vouch-card";
    const p = document.createElement("p");
    p.textContent = `“${v.message}”`;
    const foot = document.createElement("footer");
    const who = document.createElement("strong");
    who.textContent = v.name;
    const tag = document.createElement("span");
    tag.className = "rv-vouch-tag";
    tag.textContent = v.use;
    foot.append(who, tag);
    card.append(p, foot);
    vWall.prepend(card);
    vEmpty.hidden = true;
  }
  readStore("rvVouches").forEach(renderVouch);

  vForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameOk = vFields.name.value.trim().length > 1;
    const msgOk = vFields.msg.value.trim().length >= 10;
    vFields.name.classList.toggle("is-invalid", !nameOk);
    vFields.msg.classList.toggle("is-invalid", !msgOk);
    if (!nameOk || !msgOk) {
      (nameOk ? vFields.msg : vFields.name).focus();
      return;
    }
    const vouch = {
      name: vFields.name.value.trim(),
      use: vUse.value,
      message: vFields.msg.value.trim(),
      at: new Date().toISOString(),
    };
    const all = readStore("rvVouches");
    all.push(vouch);
    localStorage.setItem("rvVouches", JSON.stringify(all));
    renderVouch(vouch);
    burstFrom(vForm.querySelector('button[type="submit"]'), { glyph: "✦", color: "#f3c27a", count: 10, spread: 70 });
    vForm.reset();
    showToast(`Thanks for your vouch, ${vouch.name.split(" ")[0]}!`);
  });
  Object.values(vFields).forEach((el) => el.addEventListener("input", () => el.classList.remove("is-invalid")));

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
      : "Thank you! We'll let you know the moment REVERIE launches.";
    form.reset();
  });
  email.addEventListener("input", () => {
    form.classList.remove("is-invalid");
    msg.textContent = "";
  });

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

  /* ---------- Fireflies drifting through the page ---------- */
  if (!reduceMotion) {
    const flies = document.createElement("div");
    flies.className = "rv-fireflies";
    flies.setAttribute("aria-hidden", "true");
    const count = window.innerWidth < 768 ? 8 : 14;
    for (let i = 0; i < count; i++) {
      const f = document.createElement("span");
      f.className = "rv-firefly";
      const d = 12 + Math.random() * 14;
      f.style.cssText =
        `left:${Math.random() * 100}%;top:${20 + Math.random() * 85}%;` +
        `--s:${3 + Math.random() * 3}px;--d:${d}s;--delay:${-Math.random() * d}s;` +
        `--x1:${(Math.random() - 0.5) * 80}px;--x2:${(Math.random() - 0.5) * 120}px`;
      flies.appendChild(f);
    }
    document.body.appendChild(flies);
  }

  /* ---------- Cute light cursor: a tiny REVERIE lamp that lights up when you click ---------- */
  if (!reduceMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.documentElement.classList.add("rv-has-cursor");
    const dot = document.createElement("div");
    const halo = document.createElement("div");
    // a tiny REVERIE lamp; the bright dot at (3, 3) is the click point, which CSS lines up with the mouse position
    dot.innerHTML =
      '<svg viewBox="0 0 26 30" width="31" height="36">' +
      '<defs>' +
      '<linearGradient id="rvLampBody" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfc6b9"/><stop offset=".4" stop-color="#f6f1ea"/><stop offset="1" stop-color="#b3a99c"/></linearGradient>' +
      '<linearGradient id="rvLampTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf8f3"/><stop offset="1" stop-color="#e3dbd0"/></linearGradient>' +
      '<linearGradient id="rvConeWarm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb04a" stop-opacity=".8"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="rvConeCool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3ff" stop-opacity=".75"/><stop offset="1" stop-color="#eef3ff" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="rvBloom"><stop offset="0" stop-color="#ffd59a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<circle class="rv-cl-bloom" cx="14" cy="10" r="12" fill="url(#rvBloom)"/>' +
      '<path class="rv-cl-cone" d="M6 11.5 H22 L26 29 H2 Z" fill="url(#rvConeWarm)"/>' +
      '<path class="rv-cl-cone-cool" d="M5 8 H23 L27 29.5 H1 Z" fill="url(#rvConeCool)"/>' +
      '<path class="rv-cl-body" d="M8 24.5 V27.2 A6 1.6 0 0 0 20 27.2 V24.5 Z"/><ellipse class="rv-cl-top" cx="14" cy="24.5" rx="6" ry="1.6"/>' +
      '<rect class="rv-cl-body" x="13" y="11" width="2" height="13.6"/>' +
      '<path class="rv-cl-body" d="M5 6 V11 A9 2.4 0 0 0 23 11 V6 Z"/><ellipse class="rv-cl-top" cx="14" cy="6" rx="9" ry="2.4"/>' +
      '<path class="rv-cl-panel" d="M8.6 5.1 H12.8 L12.7 6.9 H8.1 Z M15.2 5.1 H19.4 L19.9 6.9 H15.3 Z"/>' +
      '<path class="rv-cl-ring" d="M5 7.8 A9 2.4 0 0 0 23 7.8"/>' +
      '<path class="rv-cl-warm" d="M6 11.7 A8 2 0 0 0 22 11.7"/>' +
      '<circle class="rv-cl-tip" cx="3" cy="3" r="1.5"/>' +
      '</svg>';
    dot.className = "rv-cursor is-hidden";
    halo.className = "rv-cursor-halo is-hidden";
    dot.setAttribute("aria-hidden", "true");
    halo.setAttribute("aria-hidden", "true");
    document.body.append(halo, dot);

    const INTERACTIVE = "a, button, [role='button'], label, select, summary, [data-bs-toggle]";
    const NATIVE = "input, textarea, iframe"; // keep the system cursor where people type or watch
    let mx = -100, my = -100, hx = -100, hy = -100;
    let lastTrail = 0, cursorTicking = false;

    function setBoth(cls, on) {
      dot.classList.toggle(cls, on);
      halo.classList.toggle(cls, on);
    }
    function moveCursor() {
      hx += (mx - hx) * 0.18;
      hy += (my - hy) * 0.18;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      halo.style.transform = `translate3d(${hx}px, ${hy}px, 0)`;
      if (Math.abs(mx - hx) > 0.3 || Math.abs(my - hy) > 0.3) requestAnimationFrame(moveCursor);
      else cursorTicking = false;
    }

    document.addEventListener("mousemove", (e) => {
      const fast = Math.hypot(e.clientX - mx, e.clientY - my) > 14;
      mx = e.clientX;
      my = e.clientY;
      const t = e.target instanceof Element ? e.target : null;
      const native = !!(t && t.closest(NATIVE));
      setBoth("is-hidden", native);
      setBoth("is-hover", !!(t && !native && t.closest(INTERACTIVE)));
      setBoth("is-cool", !!(t && t.closest(".rv-toggle-cool")));
      if (!cursorTicking) {
        cursorTicking = true;
        requestAnimationFrame(moveCursor);
      }
      // a sprinkle of fairy dust when the light moves quickly
      const now = performance.now();
      if (fast && !native && now - lastTrail > 45) {
        lastTrail = now;
        spark(mx + (Math.random() - 0.5) * 8, my + (Math.random() - 0.5) * 8, {
          size: 2 + Math.random() * 3,
          dx: (Math.random() - 0.5) * 16,
          dy: 14 + Math.random() * 18,
          dur: 600 + Math.random() * 300,
        });
      }
    });
    // click: the lamp switches on, then fades off a moment after the button is released
    let litTimer;
    document.addEventListener("mousedown", () => {
      clearTimeout(litTimer);
      setBoth("is-lit", true);
    });
    document.addEventListener("mouseup", () => {
      litTimer = setTimeout(() => setBoth("is-lit", false), 450);
    });
    document.addEventListener("click", (e) => {
      if (e.target instanceof Element && e.target.closest(NATIVE)) return;
      burst(e.clientX, e.clientY, { count: 7, spread: 26, color: dot.classList.contains("is-cool") ? "#e6eeff" : "#f3c27a" });
    });
    document.documentElement.addEventListener("mouseleave", () => setBoth("is-hidden", true));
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
