// Small enhancements only: the page reads fine without this file.
{
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // reload always starts at the top: the browser does not restore the old
  // position, and menu links scroll without leaving #contact in the address bar
  history.scrollRestoration = "manual";
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  scrollTo(0, 0);
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]');
    const to = a && a.hash.length > 1 && document.getElementById(a.hash.slice(1));
    if (!to) return;
    e.preventDefault();
    to.scrollIntoView({ behavior: still ? "auto" : "smooth" });
  });

  // phone menu: the button opens the link list; picking a link or tapping
  // outside closes it again
  const menu = document.querySelector(".menu"), bar = document.querySelector(".top");
  if (menu) {
    const setOpen = open => { bar.classList.toggle("open", open); menu.setAttribute("aria-expanded", open); menu.setAttribute("aria-label", open ? "Close menu" : "Open menu"); };
    menu.addEventListener("click", e => { e.stopPropagation(); setOpen(!bar.classList.contains("open")); });
    document.addEventListener("click", e => { if (!e.target.closest(".menu")) setOpen(false); });
    addEventListener("keydown", e => { if (e.key === "Escape") setOpen(false); });
  }

  // header turns solid once the page scrolls past the top
  const top = document.querySelector(".top");
  const solid = () => top.classList.toggle("solid", scrollY > 40);
  addEventListener("scroll", solid, { passive: true }); solid();

  // starfield behind the hero: slow drift and a soft twinkle
  const sky = document.getElementById("stars");
  if (sky) {
    const ctx = sky.getContext("2d");
    let W = 0, H = 0, stars = [], raf = 0, on = true;
    const size = () => {
      const r = devicePixelRatio || 1;
      W = sky.clientWidth; H = sky.clientHeight;
      sky.width = W * r; sky.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0);
      const n = Math.round(W * H / 2600);
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        r: Math.random() < .9 ? Math.random() * .9 + .3 : Math.random() * 1.2 + 1,
        a: Math.random() * Math.PI * 2, s: Math.random() * .015 + .004, v: Math.random() * .12 + .02 }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      for (const st of stars) {
        st.a += st.s; st.y -= still ? 0 : st.v;
        if (st.y < -2) { st.y = H + 2; st.x = Math.random() * W; }
        ctx.globalAlpha = .45 + .55 * Math.abs(Math.sin(st.a));
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, 6.283); ctx.fill();
      }
      if (on && !still) raf = requestAnimationFrame(draw);
    };
    const resizer = new ResizeObserver(() => { size(); draw(); });
    resizer.observe(sky);
    const skyWatch = new IntersectionObserver(([e]) => {
      on = e.isIntersecting; cancelAnimationFrame(raf); if (on) draw();
    });
    skyWatch.observe(sky);
  }

  // photo: play the slide-in once on load, and again on click
  // meme cats: each clip is on a green screen, so every frame is drawn to a
  // canvas with the green made transparent. The cats drift round the hero,
  // bounce off its edges, and bump each other away when they meet.
  const CATS = [
    { name: "scuba", crop: [160, 344, 452, 512], at: [.68, .6], heading: 3.6 },
    { name: "boxing", crop: [28, 452, 664, 452], at: [.18, .2], heading: .5 },
    { name: "dramatic", crop: [48, 212, 448, 600], at: [.45, .72], heading: -1.2 },
  ];
  const CRUISE = 70;  // px per second when nothing has hit them
  function memeCats() {
    const sky = document.querySelector(".sky");
    const cats = CATS.map(c => {
      const btn = document.querySelector(`.cat-${c.name}`), vid = document.querySelector(`.cat-${c.name}-src`);
      if (!btn || !vid) return null;
      const cv = btn.querySelector("canvas");
      btn.addEventListener("click", () => { vid.muted = !vid.muted; vid.play().catch(() => {}); });
      btn.classList.add("on");
      return { ...c, btn, vid, cv, cx: cv.getContext("2d", { willReadFrequently: true }),
        x: sky.clientWidth * c.at[0], y: sky.clientHeight * c.at[1],
        vx: CRUISE * Math.cos(c.heading), vy: CRUISE * Math.sin(c.heading), bump: 0, spin: 0 };
    }).filter(Boolean);
    if (!cats.length) return;

    const key = c => {
      if (c.vid.readyState < 2) return true;
      const [SX, SY, SW, SH] = c.crop;  // where the cat moves inside the clip, in video pixels
      c.cx.drawImage(c.vid, SX, SY, SW, SH, 0, 0, c.cv.width, c.cv.height);
      let img;
      try { img = c.cx.getImageData(0, 0, c.cv.width, c.cv.height); }
      catch { return false; }  // opened from disk in some browsers: the frame cannot be read
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const m = Math.max(d[i], d[i + 2]), k = d[i + 1] - m;
        if (k > 20) { d[i + 3] = Math.max(0, 255 - (k - 20) * 5); d[i + 1] = m; }
      }
      c.cx.putImageData(img, 0, 0);
      return true;
    };

    let raf = 0, last = 0, t = 0, live = cats;
    const step = now => {
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; t += dt;
      const W = sky.clientWidth, H = sky.clientHeight * .93;
      live = live.filter(c => key(c) || (c.btn.remove(), false));
      for (const c of live) {
        c.w = c.btn.offsetWidth; c.h = c.btn.offsetHeight; c.r = (c.w + c.h) * .21;
        // ease back to cruising speed after a hit
        const sp = Math.hypot(c.vx, c.vy) || 1, to = sp + (CRUISE - sp) * Math.min(1, dt * .9);
        c.vx *= to / sp; c.vy *= to / sp;
        c.x += c.vx * dt; c.y += c.vy * dt;
        if (c.x < 0) { c.x = 0; c.vx = Math.abs(c.vx); } else if (c.x > W - c.w) { c.x = W - c.w; c.vx = -Math.abs(c.vx); }
        if (c.y < 0) { c.y = 0; c.vy = Math.abs(c.vy); } else if (c.y > H - c.h) { c.y = H - c.h; c.vy = -Math.abs(c.vy); }
      }
      // cat meets cat: push apart, swap their speed along the line between
      // them (equal masses), and add a kick so the bounce is easy to see
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
        const a = live[i], b = live[j];
        const dx = (b.x + b.w / 2) - (a.x + a.w / 2), dy = (b.y + b.h / 2) - (a.y + a.h / 2);
        const dist = Math.hypot(dx, dy) || 1, gap = a.r + b.r - dist;
        if (gap <= 0) continue;
        const nx = dx / dist, ny = dy / dist;
        a.x -= nx * gap / 2; a.y -= ny * gap / 2; b.x += nx * gap / 2; b.y += ny * gap / 2;
        const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (closing > 0) {
          a.vx -= closing * nx; a.vy -= closing * ny; b.vx += closing * nx; b.vy += closing * ny;
          const kick = 150;
          a.vx -= nx * kick; a.vy -= ny * kick; b.vx += nx * kick; b.vy += ny * kick;
          a.bump = b.bump = 1; a.spin = -nx * 25; b.spin = nx * 25;
        }
      }
      for (const c of live) {
        c.bump = Math.max(0, c.bump - dt * 3); c.spin *= Math.max(0, 1 - dt * 3);
        const tilt = 10 * Math.sin(t * .9 + c.heading) + c.spin, squash = 1 + .25 * Math.sin(c.bump * Math.PI);
        const grow = Math.min(1, t * 2);
        c.btn.style.transform = `translate(${c.x}px, ${c.y}px) rotate(${tilt}deg) scale(${grow * squash})`;
      }
      if (live.length) raf = requestAnimationFrame(step);
    };
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf); last = 0;
      for (const c of cats) e.isIntersecting ? c.vid.play().catch(() => {}) : c.vid.pause();
      if (e.isIntersecting) raf = requestAnimationFrame(step);
    }).observe(sky);
  }

  // title: a spaceship flies along "Hello, I'm", loops round and flies back
  // along "Sorrawit."; each line is uncovered right behind the ship
  const h1 = document.querySelector(".hero h1");
  const heroText = document.querySelector(".hero-text");
  const l1 = h1 && h1.querySelector(".l1"), l2 = h1 && h1.querySelector(".grad");
  const reveal = () => { l1.style.clipPath = l2.style.clipPath = "none"; heroText.classList.add("popped"); if (!still) setTimeout(memeCats, 700); };
  if (l1 && l2 && still) reveal();
  else if (l1 && l2) setTimeout(() => {
    const ship = document.createElement("span");
    ship.className = "ship"; ship.setAttribute("aria-hidden", "true");
    ship.innerHTML = '<span class="trail"></span><svg viewBox="0 0 68 34">' +
      '<path class="flame" d="M15 12 L0 17 L15 22 Z" fill="#ff8a3d"/>' +
      '<path d="M19 9 L10 1 L28 8 Z M19 25 L10 33 L28 26 Z" fill="#f5b544"/>' +
      '<path d="M13 9 C32 6 52 8 67 17 C52 26 32 28 13 25 Z" fill="#ececf0"/>' +
      '<ellipse cx="47" cy="17" rx="7.5" ry="4.2" fill="#e4e4e7"/>' +
      '<rect x="22" y="15.5" width="14" height="3" rx="1.5" fill="#f5b544"/></svg>';
    h1.appendChild(ship);
    const box = h1.getBoundingClientRect(), r1 = l1.getBoundingClientRect(), r2 = l2.getBoundingClientRect();
    const a = { x: r1.left - box.left, w: r1.width, y: r1.top - box.top + r1.height * .55 };
    const b = { x: r2.left - box.left, w: r2.width, y: r2.top - box.top + r2.height * .5 };
    const sw = ship.offsetWidth, sh = ship.offsetHeight;
    const startX = -box.left - sw, endX = -box.left - sw - 240;
    const turnX = Math.max(a.x + a.w, b.x + b.w) + 20, R = (b.y - a.y) / 2;
    const L1 = turnX - startX, L2 = Math.PI * R, L3 = turnX - endX, L = L1 + L2 + L3;
    const dur = Math.min(3200, Math.max(2000, L / 1.3));
    let t0 = 0;
    const frame = now => {
      t0 = t0 || now;
      const t = Math.min(1, (now - t0) / dur), d = L * (.7 * t + .3 * (1 - Math.cos(Math.PI * t)) / 2);
      let x, y, ang;
      if (d < L1) { x = startX + d; y = a.y; ang = 0; }
      else if (d < L1 + L2) { const th = (d - L1) / R; x = turnX + R * Math.sin(th); y = a.y + R - R * Math.cos(th); ang = th; }
      else { x = turnX - (d - L1 - L2); y = b.y; ang = Math.PI; }
      ship.style.transform = `translate(${x - sw / 2}px, ${y - sh / 2}px) rotate(${ang}rad)`;
      const show1 = d < L1 ? Math.max(0, Math.min(a.w, x - a.x)) : a.w;
      const show2 = d < L1 + L2 ? 0 : Math.max(0, Math.min(b.w, b.x + b.w - x));
      l1.style.clipPath = `inset(-30% ${a.w - show1}px -30% 0)`;
      l2.style.clipPath = `inset(-30% 0 -30% ${b.w - show2}px)`;
      if (t < 1) requestAnimationFrame(frame);
      else { ship.remove(); reveal(); }
    };
    requestAnimationFrame(frame);
  }, 250);

  const face = document.querySelector(".face");
  if (face && !still) {
    const play = () => { face.classList.remove("go"); void face.offsetWidth; face.classList.add("go"); };
    setTimeout(play, 300);
    face.addEventListener("click", play);
  }

  // fade sections in as they scroll into view
  const revealer = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); revealer.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(el => revealer.observe(el));

  // screenshot frames: tabs, plus slow autoplay while visible
  const DUR = 5000;
  document.querySelectorAll(".shots").forEach(fig => {
    const imgs = [...fig.querySelectorAll(".screens img")];
    const tabs = [...fig.querySelectorAll(".tabs button")];
    let i = 0, timer = null, visible = false, held = false;
    fig.style.setProperty("--dur", DUR + "ms");
    const show = n => {
      i = (n + imgs.length) % imgs.length;
      imgs.forEach((im, k) => im.classList.toggle("on", k === i));
      tabs.forEach((t, k) => {
        t.setAttribute("aria-selected", k === i ? "true" : "false");
        // restart the progress line
        t.style.animation = "none"; void t.offsetWidth; t.style.animation = "";
      });
    };
    const stop = () => { clearInterval(timer); timer = null; };
    const play = () => { stop(); if (!still && visible && !held) timer = setInterval(() => show(i + 1), DUR); };
    tabs.forEach((t, k) => t.addEventListener("click", () => { held = true; fig.classList.add("paused"); stop(); show(k); }));
    fig.addEventListener("mouseenter", () => { fig.classList.add("paused"); stop(); });
    fig.addEventListener("mouseleave", () => { if (!held) { fig.classList.remove("paused"); show(i); play(); } });
    const watcher = new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : stop(); }, { threshold: 0.4 });
    watcher.observe(fig);
    if (still) fig.classList.add("paused");
  });

  // NoteVault: 14 findings turn into blocked attacks
  const cells = document.getElementById("cells");
  const count = document.getElementById("blocked");
  if (cells) {
    const kinds = [..."ccc", ..."hhhhhhh", ..."oooo"];
    const label = { c: "Crit", h: "High", o: "Other" };
    cells.innerHTML = kinds.map(k =>
      `<div class="cell ${k}"><span>${label[k]}</span><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>`).join("");
    const boxes = [...cells.children];
    const run = () => {
      if (still) { boxes.forEach(b => b.classList.add("done")); count.textContent = boxes.length; return; }
      boxes.forEach((b, n) => setTimeout(() => { b.classList.add("done"); count.textContent = n + 1; }, 500 + n * 160));
    };
    const once = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); once.disconnect(); } }, { threshold: 0.5 });
    once.observe(document.getElementById("vault"));
  }
}
