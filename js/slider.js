/* Slider for INFO BICHO / FACT BUGS
   - each page shows one language group (set by data-lang on #slider)
   - every visit / refresh opens on a random poster (never the same one twice in a row)
   - no autoplay: arrows, swipe or keyboard to flip through
   - only 3 pictures in the page at a time, so it stays fast on phones
   - pictures that can't be found are skipped automatically
*/
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const slider = $("slider"), track = $("track"), count = $("count");
  const lightbox = $("lightbox"), lbImg = $("lbImg");

  const LANG = slider.dataset.lang || "all";   // "es" or "en"
  const BASE = slider.dataset.base || "";      // "../" on pages inside a folder
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  let deck = (window.FACTBUGS_PHOTOS || []).filter((p) => LANG === "all" || p.lang === LANG);
  let index = 0;
  let busy = false;

  const wrap = (i) => (deck.length ? (i + deck.length) % deck.length : 0);

  // shuffle so "next" is also unpredictable, and avoid opening on last visit's poster
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const lastKey = "fb-last-" + LANG;
  if (deck.length > 1 && deck[0].src === store.get(lastKey)) deck.push(deck.shift());
  if (deck[0]) store.set(lastKey, deck[0].src);

  /* ---------- rendering (prev / current / next only) ---------- */
  function makeSlide(photo) {
    const slide = document.createElement("div");
    slide.className = "slide";
    if (!photo) return slide;
    const img = new Image();
    img.decoding = "async";
    img.alt = photo.alt || "Fact Bugs";
    img.draggable = false;
    img.onload = () => img.classList.add("loaded");
    img.onerror = () => skipBroken(photo);
    img.src = BASE + photo.src;
    img.addEventListener("click", () => openLightbox(img.currentSrc || img.src, img.alt));
    const spin = document.createElement("div");
    spin.className = "spinner";
    slide.append(img, spin);
    return slide;
  }

  function render() {
    track.classList.add("dragging");
    track.replaceChildren();
    if (!deck.length) {
      const empty = makeSlide(null);
      empty.innerHTML = '<p style="color:#fff;padding:2rem;text-align:center">No hay fotos todavía · No pictures yet</p>';
      track.append(makeSlide(null), empty, makeSlide(null));
    } else {
      track.append(makeSlide(deck[wrap(index - 1)]), makeSlide(deck[index]), makeSlide(deck[wrap(index + 1)]));
    }
    track.style.transform = "translateX(-100%)";
    void track.offsetWidth; // apply without animation
    track.classList.remove("dragging");
    count.textContent = deck.length ? `${index + 1} / ${deck.length}` : "0 / 0";
    const hide = deck.length < 2;
    $("prev").hidden = hide; $("next").hidden = hide;
    if (deck[wrap(index + 2)]) { const i = new Image(); i.src = BASE + deck[wrap(index + 2)].src; }
  }

  function skipBroken(photo) {
    const pos = deck.indexOf(photo);
    if (pos < 0) return;
    const cur = deck[index];
    deck.splice(pos, 1);
    index = cur === photo ? wrap(index) : Math.max(0, deck.indexOf(cur));
    render();
  }

  function go(dir) {
    if (busy || deck.length < 2) return;
    busy = true;
    track.style.transform = `translateX(${dir > 0 ? -200 : 0}%)`;
    const done = () => { index = wrap(index + dir); render(); busy = false; };
    if (reduceMotion) done();
    else {
      const t = setTimeout(done, 600); // safety net
      track.addEventListener("transitionend", () => { clearTimeout(t); done(); }, { once: true });
    }
  }

  /* ---------- swipe ---------- */
  let startX = 0, startY = 0, dx = 0, dragging = false, horizontal = null;
  slider.addEventListener("pointerdown", (e) => {
    if (busy || e.target.closest("button")) return;
    dragging = true; horizontal = null; dx = 0;
    startX = e.clientX; startY = e.clientY;
  });
  slider.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (horizontal === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      horizontal = Math.abs(dx) > Math.abs(dy);
      if (horizontal) { track.classList.add("dragging"); slider.setPointerCapture(e.pointerId); }
    }
    if (horizontal) track.style.transform = `translateX(${-100 + (dx / slider.clientWidth) * 100}%)`;
  });
  function endDrag() {
    if (!dragging) return;
    dragging = false;
    track.classList.remove("dragging");
    if (!horizontal) return;
    const threshold = Math.min(80, slider.clientWidth * 0.18);
    if (dx < -threshold) go(1);
    else if (dx > threshold) go(-1);
    else track.style.transform = "translateX(-100%)";
  }
  slider.addEventListener("pointerup", endDrag);
  slider.addEventListener("pointercancel", endDrag);
  // a swipe shouldn't also open the full-screen view
  slider.addEventListener("click", (e) => { if (Math.abs(dx) > 8) { e.stopPropagation(); e.preventDefault(); dx = 0; } }, true);

  /* ---------- controls ---------- */
  $("prev").addEventListener("click", () => go(-1));
  $("next").addEventListener("click", () => go(1));
  $("zoom").addEventListener("click", () => {
    const img = track.children[1] && track.children[1].querySelector("img");
    if (img) openLightbox(img.currentSrc || img.src, img.alt);
  });
  slider.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  });

  /* ---------- full-screen view ---------- */
  function openLightbox(src, alt) {
    lbImg.src = src; lbImg.alt = alt || "";
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    $("lbClose").focus();
  }
  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = "";
    slider.focus({ preventScroll: true });
  }
  $("lbClose").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener("keydown", (e) => {
    if (lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
  });

  /* ---------- start ---------- */
  $("year").textContent = new Date().getFullYear();
  render();
})();
