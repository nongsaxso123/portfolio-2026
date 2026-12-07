// Small enhancements only: the page reads fine without this file.
{
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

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
