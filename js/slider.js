/* Smart slider for INFO BICHO / FACT BUGS
   - random order every visit (and never starts on the same picture twice in a row)
   - only 3 pictures in the page at a time, so it stays fast on phones
   - swipe, arrows, keyboard, autoplay that pauses when you touch, hover or switch tabs
   - pictures that can't be found are skipped automatically
*/
(function () {
  "use strict";

  const ALL = (window.FACTBUGS_PHOTOS || []).slice();
  const DELAY = 5500; // ms each picture stays on screen
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (id) => document.getElementById(id);
  const slider = $("slider"), track = $("track"), count = $("count"), bar = $("bar");
  const playBtn = $("play"), lightbox = $("lightbox"), lbImg = $("lbImg");

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  const broken = new Set();   // pictures that failed to load everywhere
  let filter = "all";
  let deck = [];              // current shuffled list
  let index = 0;
  let busy = false;

  /* ---------- helpers ---------- */
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  const wrap = (i) => (deck.length ? (i + deck.length) % deck.length : 0);

  function buildDeck(keepCurrent) {
    const current = keepCurrent ? deck[index] : null;
    deck = shuffle(ALL.filter((p) => !broken.has(p.src) && (filter === "all" || p.lang === filter)));
    // don't open on the same picture as last visit
    const last = store.get("fb-last-first");
    if (!keepCurrent && deck.length > 1 && deck[0].src === last) deck.push(deck.shift());
    if (deck[0]) store.set("fb-last-first", deck[0].src);
    index = current ? Math.max(0, deck.indexOf(current)) : 0;
  }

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
    img.src = photo.src;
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
      track.append(empty, makeSlide(null), makeSlide(null));
    } else {
      track.append(makeSlide(deck[wrap(index - 1)]), makeSlide(deck[index]), makeSlide(deck[wrap(index + 1)]));
    }
    track.style.transform = "translateX(-100%)";
    void track.offsetWidth; // apply without animation
    track.classList.remove("dragging");
    count.textContent = deck.length ? `${index + 1} / ${deck.length}` : "0 / 0";
    preload(deck[wrap(index + 2)]);
  }

  function preload(photo) {
    if (photo) { const i = new Image(); i.src = photo.src; }
  }

  function skipBroken(photo) {
    if (broken.has(photo.src)) return;
    broken.add(photo.src);
    const cur = deck[index];
    const pos = deck.indexOf(photo);
    deck.splice(pos, 1);
    if (cur === photo) index = wrap(index);
    else index = Math.max(0, deck.indexOf(cur));
    render();
  }

  function go(dir) {
    if (busy || deck.length < 2) return;
    busy = true;
    track.style.transform = `translateX(${dir > 0 ? -200 : 0}%)`;
    const done = () => {
      index = wrap(index + dir);
      render();
      busy = false;
      restartTimer();
    };
    if (reduceMotion) done();
    else {
      const t = setTimeout(done, 600); // safety net
      track.addEventListener("transitionend", () => { clearTimeout(t); done(); }, { once: true });
    }
  }

  /* ---------- autoplay ---------- */
  let playing = !reduceMotion;
  let hovering = false;
  let elapsed = 0, lastTick = 0;

  function paused() {
    return !playing || hovering || document.hidden || !lightbox.hidden || deck.length < 2;
  }
  function restartTimer() { elapsed = 0; bar.style.width = "0"; }
  function tick(now) {
    const dt = lastTick ? now - lastTick : 0;
    lastTick = now;
    if (!paused() && !busy) {
      elapsed += dt;
      bar.style.width = Math.min(100, (elapsed / DELAY) * 100) + "%";
      if (elapsed >= DELAY) go(1);
    }
    requestAnimationFrame(tick);
  }
  function setPlaying(on) {
    playing = on;
    playBtn.textContent = on ? "❚❚" : "▶";
    playBtn.setAttribute("aria-label", on ? "Pausa / Pause" : "Reproducir / Play");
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
    if (horizontal) {
      const pct = -100 + (dx / slider.clientWidth) * 100;
      track.style.transform = `translateX(${pct}%)`;
    }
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
  playBtn.addEventListener("click", () => setPlaying(!playing));
  $("zoom").addEventListener("click", () => {
    const img = track.children[1] && track.children[1].querySelector("img");
    if (img) openLightbox(img.currentSrc || img.src, img.alt);
  });
  $("shuffle").addEventListener("click", () => { buildDeck(false); render(); restartTimer(); });

  slider.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    if (e.key === " ") { e.preventDefault(); setPlaying(!playing); }
  });
  if (window.matchMedia("(hover: hover)").matches) {
    slider.addEventListener("mouseenter", () => { hovering = true; });
    slider.addEventListener("mouseleave", () => { hovering = false; });
  }

  document.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      filter = btn.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", on);
      });
      buildDeck(false); render(); restartTimer();
    });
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
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !lightbox.hidden) closeLightbox(); });

  /* ---------- start ---------- */
  $("year").textContent = new Date().getFullYear();
  setPlaying(playing);
  buildDeck(false);
  render();
  requestAnimationFrame(tick);
})();
