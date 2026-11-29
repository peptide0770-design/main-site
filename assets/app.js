const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const base = document.documentElement.dataset.base ?? "";

function reveals()       {
  const els = [...document.querySelectorAll             (".reveal")];
  if (reduced || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const kids = [...e.target.children]                 ;
      kids.forEach((k, i) => k.style.setProperty("--d", `${i * 70}ms`));
      e.target.classList.add("in");
      io.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  els.forEach((el) => { el.classList.add("pre"); io.observe(el); });
}

function menu()       {
  const btn = document.querySelector                   (".menu");
  const nav = document.getElementById("nav");
  if (!btn || !nav) return;
  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
  });
}

                                                                     
function search()       {
  const dlg = document.querySelector                   ("dialog.find");
  const openers = document.querySelectorAll                   (".find-open");
  if (!dlg) return;
  const input = dlg.querySelector                  ("input") ;
  const list = dlg.querySelector                  (".find-results") ;
  const empty = dlg.querySelector             (".find-empty") ;
  let index               = null;
  let active = 0;

  async function load()                 {
    if (index) return index;
    const res = await fetch(`${base}assets/search.json`);
    if (!res.ok) throw new Error(`Search index failed to load: ${res.status}`);
    index = (await res.json())         ;
    return index;
  }
  function render(hits       )       {
    active = 0;
    list.innerHTML = "";
    hits.slice(0, 12).forEach((h, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.id = `hit-${i}`;
      const a = document.createElement("a");
      a.href = base + h.u;
      a.innerHTML = `<span class="hit-k"></span><span class="hit-t"></span><span class="hit-s"></span>`;
      a.querySelector(".hit-k") .textContent = h.k;
      a.querySelector(".hit-t") .textContent = h.t;
      a.querySelector(".hit-s") .textContent = h.s;
      a.addEventListener("click", () => dlg.close());
      li.append(a);
      list.append(li);
    });
    empty.hidden = hits.length > 0 || input.value.trim() === "";
    mark();
  }
  function mark()       {
    [...list.children].forEach((li, i) => li.setAttribute("aria-selected", String(i === active)));
    input.setAttribute("aria-activedescendant", list.children.length ? `hit-${active}` : "");
  }
  async function run()                {
    const q = input.value.trim().toLowerCase();
    const all = await load();
    if (!q) { render(all.filter((h) => h.k === "Compound").slice(0, 8)); return; }
    const words = q.split(/\s+/);
    const scored = all.map((h) => {
      const t = h.t.toLowerCase(), x = h.x.toLowerCase();
      if (!words.every((w) => x.includes(w) || t.includes(w))) return null;
      return { h, s: (t.startsWith(q) ? 0 : t.includes(q) ? 1 : 2) + (h.k === "Compound" ? 0 : 0.5) };
    }).filter((v)                             => v !== null).sort((a, b) => a.s - b.s);
    render(scored.map((v) => v.h));
  }
  function open()       {
    dlg.showModal();
    input.select();
    run().catch((err) => { console.error(err); empty.textContent = "Search couldn't load. Refresh the page and try again."; empty.hidden = false; });
  }
  openers.forEach((b) => b.addEventListener("click", open));
  input.addEventListener("input", () => { run().catch(console.error); });
  input.addEventListener("keydown", (e) => {
    const n = list.children.length;
    if (e.key === "ArrowDown" && n) { e.preventDefault(); active = (active + 1) % n; mark(); }
    if (e.key === "ArrowUp" && n) { e.preventDefault(); active = (active - 1 + n) % n; mark(); }
    if (e.key === "Enter" && n) { e.preventDefault(); (list.children[active].querySelector("a")                     ).click(); }
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  document.addEventListener("keydown", (e) => {
    const typing = e.target instanceof Element && e.target.closest("input, textarea, select");
    if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey))) { e.preventDefault(); if (!dlg.open) open(); }
  });
}

function library()       {
  for (const lib of document.querySelectorAll             ("[data-library]")) {
    const input = lib.querySelector                  (".search input");
    const chips = [...lib.querySelectorAll                   (".chip")];
    const cmp = lib.querySelector                   ("[data-cmp-select]");
    const onlies = [...lib.querySelectorAll                  ("[data-only]")];
    const count = lib.querySelector             ("[data-count]");
    const empty = lib.querySelector             (".empty");
    const items = [...lib.querySelectorAll             (".list-view [data-item]")];
    const rows = [...lib.querySelectorAll             (".table-view [data-item]")];
    let cat = chips[0]?.dataset.cat ?? "";
    const allCat = cat;

    function apply()       {
      const q = (input?.value ?? "").trim().toLowerCase();
      const c = cmp?.value ?? "";
      const test = (el             )          =>
        (cat === allCat || el.dataset.cat === cat) &&
        (!q || (el.dataset.text ?? "").includes(q)) &&
        (!c || (el.dataset.cmp ?? "").split("|").includes(c)) &&
        onlies.every((o) => !o.checked || el.dataset[o.dataset.only ] === "true");
      let shown = 0;
      items.forEach((el) => { const ok = test(el); el.hidden = !ok; if (ok) shown++; });
      rows.forEach((el) => { el.hidden = !test(el); });
      lib.querySelectorAll             ("[data-group]").forEach((g) => { g.hidden = !g.querySelector("[data-item]:not([hidden])"); });
      if (count) count.textContent = String(shown);
      if (empty) empty.hidden = shown > 0;
    }
    chips.forEach((b) => b.addEventListener("click", () => {
      cat = b.dataset.cat ?? allCat;
      chips.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      apply();
    }));
    input?.addEventListener("input", apply);
    cmp?.addEventListener("change", apply);
    onlies.forEach((o) => o.addEventListener("change", apply));

    const views = [...lib.querySelectorAll                   ("[data-view]")];
    views.forEach((v) => v.addEventListener("click", () => {
      views.forEach((x) => x.setAttribute("aria-pressed", String(x === v)));
      lib.querySelector             (".list-view") .hidden = v.dataset.view !== "list";
      lib.querySelector             (".table-view") .hidden = v.dataset.view !== "table";
    }));

    const tbody = lib.querySelector("tbody");
    lib.querySelectorAll                   ("[data-sort]").forEach((b) => b.addEventListener("click", () => {
      if (!tbody) return;
      const col = Number(b.dataset.sort);
      const th = b.parentElement ;
      const dir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
      lib.querySelectorAll("th[aria-sort]").forEach((x) => x.removeAttribute("aria-sort"));
      th.setAttribute("aria-sort", dir);
      const cell = (r         ) => (r.children[col]               ).innerText.trim();
      const none = (r         ) => r.children[col].classList.contains("none");
      const sorted = [...tbody.children].sort((a, b2) => {
        if (none(a) !== none(b2)) return none(a) ? 1 : -1;
        const r = cell(a).localeCompare(cell(b2), undefined, { numeric: true });
        return dir === "ascending" ? r : -r;
      });
      tbody.append(...sorted);
    }));

    document.querySelectorAll                   (".board a.tile").forEach((a) => a.addEventListener("click", () => {
      if (input) input.value = "";
      chips[0]?.click();
      onlies.forEach((o) => { o.checked = false; });
      views[0]?.click();
      apply();
    }));
  }
}

function crossfade()       {
  for (const box of document.querySelectorAll             ("[data-fade]")) {
    const frames = [...box.querySelectorAll             (".fade")];
    if (frames.length < 2 || reduced) continue;
    let i = 0, timer = 0, visible = true;
    const tick = () => {
      frames[i].classList.remove("on");
      i = (i + 1) % frames.length;
      frames[i].classList.add("on");
    };
    const start = () => { if (!timer && visible && !document.hidden) timer = window.setInterval(tick, 5600); };
    const stop = () => { clearInterval(timer); timer = 0; };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(box);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    start();
  }
}

function videos()       {
  for (const v of document.querySelectorAll                  ("video")) {
    if (reduced) { v.removeAttribute("autoplay"); v.pause(); continue; }
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch((err) => console.warn("Video autoplay was blocked:", err));
      else v.pause();
    }).observe(v);
  }
}

function scrollSpy()       {
  const links = [...document.querySelectorAll                   (".toc a")];
  if (!links.length) return;
  const map = new Map(links.map((a) => [a.getAttribute("href") .slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach((a) => a.removeAttribute("aria-current"));
      map.get(e.target.id)?.setAttribute("aria-current", "true");
    }
  }, { rootMargin: "-30% 0px -60% 0px" });
  map.forEach((_a, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}

function openTarget()       {
  const go = () => {
    const el = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    const d = el?.querySelector("details");
    if (d) d.open = true;
  };
  window.addEventListener("hashchange", go);
  go();
}

reveals();
menu();
search();
library();
crossfade();
videos();
scrollSpy();
openTarget();
