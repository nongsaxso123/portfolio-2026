// Small enhancements only: the page reads fine without this file.
{
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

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
