/* Home opening: the name parts, Michael appears between the words, the window opens; then the reel grows as you scroll */
(() => {
  const root = document.documentElement;
  const hero = document.querySelector('[data-open]');
  if (!hero) return;
  const $ = (s) => hero.querySelector(s);
  const stage = $('[data-stage]'), copy = $('.hero-copy'), figure = $('.open-figure img');
  const reel = $('[data-reel]'), slot = $('[data-slot]'), full = $('.reel-full'), track = $('.open-track');
  const sky = $('[data-film="sky"]');
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const smooth = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- the opening ---------- */
  if (root.classList.contains('intro')) {
    const h1 = $('h1'), plain = h1.innerHTML;
    h1.innerHTML = h1.textContent.trim().split(/\s+/).map((w) => `<span class="w"><span>${w}</span></span>`).join(' ');
    let line = -1, top = null;
    h1.querySelectorAll('.w').forEach((w) => {
      if (top === null || Math.abs(w.offsetTop - top) > 4) { line += 1; top = w.offsetTop; }
      w.firstChild.style.setProperty('--l', line);
    });
    const running = () => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.getComputedTiming().iterations !== Infinity
      && (hero.contains(a.effect.target) || a.effect.target.matches('.site-header')));
    const skipOn = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    /* anyone who starts using the page gets it at once: the opening plays out at six times the speed */
    const skip = () => running().forEach((a) => { a.updatePlaybackRate(6); });
    skipOn.forEach((t) => window.addEventListener(t, skip, { passive: true, once: true }));
    requestAnimationFrame(() => Promise.allSettled(running().map((a) => a.finished)).then(() => {
      skipOn.forEach((t) => window.removeEventListener(t, skip));
      root.classList.add('intro-done');
      h1.innerHTML = plain;
    }));
  }

  /* ---------- the reel: one video, small in the corner, full size once you scroll ---------- */
  const scrubbed = window.matchMedia('(min-width: 981px) and (min-height: 560px) and (min-aspect-ratio: 1/1) and (prefers-reduced-motion: no-preference)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let W = 1, H = 1, sx = 0, sy = 0, sw = 1, travel = 1, start = 0;
  let p = 0, target = 0, hov = 0, hovTo = 0, raf = 0, ready = false;

  const measure = () => {
    W = stage.offsetWidth; H = stage.offsetHeight;
    if (scrubbed.matches) {
      slot.style.aspectRatio = `${W} / ${H}`;
      sx = slot.offsetLeft; sy = slot.offsetTop; sw = slot.offsetWidth;
      const pin = stage.parentElement;
      start = track.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(pin).top || 0);
      travel = Math.max(1, track.offsetHeight - pin.offsetHeight);
    }
  };
  const clear = () => [reel, copy, figure, full, slot].forEach((el) => el.removeAttribute('style'));

  const paintScrub = () => {
    const e = smooth(p, 0.0, 0.74), out = smooth(p, 0.0, 0.27);
    const s0 = sw / W, s = lerp(s0, 1, e), grow = 1 + 0.035 * hov * (1 - e);
    const x = lerp(sx, 0, e) - (W * s * (grow - 1)) / 2, y = lerp(sy, 0, e) - (H * s * (grow - 1)) / 2;
    reel.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${(s * grow).toFixed(5)})`;
    reel.style.borderRadius = `${(lerp(18, 0, e) / s).toFixed(2)}px`;
    copy.style.opacity = (1 - out).toFixed(3);
    copy.style.transform = `translate3d(0, ${(-70 * out).toFixed(1)}px, 0)`;
    copy.style.pointerEvents = out > 0.6 ? 'none' : '';
    figure.style.setProperty('--drift', e.toFixed(4));
    const cap = smooth(p, 0.68, 0.84);
    full.style.opacity = cap.toFixed(3);
    full.style.visibility = cap > 0.02 ? 'visible' : 'hidden';
    /* the sky rests once the reel covers it */
    if (calm.matches === false && sky.src) { if (p > 0.8 && !sky.paused) sky.pause(); else if (p < 0.75 && sky.paused && !document.querySelector('[data-reel-dialog]').open) sky.play().catch(() => {}); }
    const lab = 1 - smooth(p, 0.0, 0.1);
    slot.style.opacity = lab.toFixed(3);
    slot.style.visibility = lab > 0.02 ? 'visible' : 'hidden';
  };
  const paintFlow = () => {
    const b = reel.parentElement.getBoundingClientRect(), vh = window.innerHeight;
    const e = calm.matches ? 0 : smooth((vh - b.top) / vh, 0.25, 0.95);
    const s0 = (W - 40) / W;
    reel.style.transform = `scale(${lerp(s0, 1, e).toFixed(4)})`;
    reel.style.borderRadius = `${lerp(18, 0, e).toFixed(1)}px`;
  };
  const tick = () => {
    raf = 0;
    if (!scrubbed.matches) { paintFlow(); return; }
    target = clamp((window.scrollY - start) / travel);
    p = ready ? lerp(p, target, 0.16) : target;
    hov = lerp(hov, hovTo, 0.14); ready = true;
    if (Math.abs(target - p) < 0.0004) p = target;
    if (Math.abs(hovTo - hov) < 0.004) hov = hovTo;
    paintScrub();
    if (p !== target || hov !== hovTo) raf = requestAnimationFrame(tick);
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const reset = () => { clear(); measure(); ready = false; tick(); reel.classList.add('is-set'); };
  reset();
  window.addEventListener('scroll', queue, { passive: true });
  new ResizeObserver(reset).observe(stage);
  scrubbed.addEventListener('change', reset);
  slot.addEventListener('pointerenter', () => { hovTo = 1; queue(); });
  slot.addEventListener('pointerleave', () => { hovTo = 0; queue(); });
  slot.addEventListener('focus', () => { hovTo = 1; queue(); });
  slot.addEventListener('blur', () => { hovTo = 0; queue(); });
  /* keyboard: tabbing back to the headline buttons brings them back into view */
  copy.addEventListener('focusin', () => { if (scrubbed.matches && p > 0.1) window.scrollTo({ top: start, behavior: 'instant' }); });

  /* ---------- the full speaker reel, with sound and controls ---------- */
  const box = document.querySelector('[data-reel-dialog]'), bg = hero.querySelector('[data-film="reel"]');
  let from = null;
  hero.querySelectorAll('[data-reel-open]').forEach((b) => b.addEventListener('click', () => {
    from = b;
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/IhAiYKPhZSQ?autoplay=1&rel=0';
    f.title = 'Michael Krumpak speaker reel';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    box.querySelector('.reel-dialog-frame').replaceChildren(f);
    box.showModal(); bg.pause(); sky.pause();
  }));
  box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('[data-close]')) box.close(); });
  box.addEventListener('close', () => {
    box.querySelector('.reel-dialog-frame').replaceChildren();
    if (!calm.matches) { bg.play().catch(() => {}); if (p < 0.8) sky.play().catch(() => {}); }
    if (from) from.focus({ preventScroll: true });
  });
})();
