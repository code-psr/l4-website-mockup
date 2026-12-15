(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Header: hairline once the page scrolls */
  const header = document.querySelector('[data-header]');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Mobile menu */
  const menuBtn = document.querySelector('[data-menu]');
  const navList = document.getElementById('nav-list');
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    navList.classList.toggle('is-open', open);
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  navList.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* Dropdowns: a disclosure button beside each top link (hover also opens them on desktop) */
  const desktop = window.matchMedia('(min-width: 1121px)');
  const subs = [...document.querySelectorAll('.has-sub')];
  const setSub = (li, open) => {
    li.classList.toggle('is-open', open);
    li.querySelector('.sub-btn').setAttribute('aria-expanded', String(open));
  };
  subs.forEach((li) => {
    const b = li.querySelector('.sub-btn');
    b.addEventListener('click', () => {
      const open = !li.classList.contains('is-open');
      if (desktop.matches) subs.forEach((o) => o !== li && setSub(o, false));
      setSub(li, open);
    });
    li.addEventListener('focusout', (e) => { if (desktop.matches && !li.contains(e.relatedTarget)) setSub(li, false); });
    li.addEventListener('mouseleave', () => { if (desktop.matches) setSub(li, false); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = subs.find((li) => li.classList.contains('is-open'));
    if (open) { setSub(open, false); open.querySelector('.sub-btn').focus(); }
  });
  document.addEventListener('click', (e) => { if (desktop.matches && !e.target.closest('.has-sub')) subs.forEach((li) => setSub(li, false)); });

  /* Videos: load YouTube only when asked */
  document.querySelectorAll('[data-yt]').forEach((b) => {
    b.addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
      f.title = b.getAttribute('aria-label').replace('Play video: ', '');
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      b.replaceWith(f);
      f.focus();
    });
  });

  /* Mockup forms: check the required fields, then show the thank-you state */
  document.querySelectorAll('[data-form]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fields = [...form.querySelectorAll('input[required]')];
      fields.forEach((f) => f.setAttribute('aria-invalid', String(!f.checkValidity())));
      const bad = fields.find((f) => !f.checkValidity());
      if (bad) { form.reportValidity(); bad.focus(); return; }
      form.classList.add('is-done');
      form.querySelector('.form-done').focus();
    });
  });

  /* Logo marquee: drifts on its own; hold and drag (or use the arrow keys) to move it either way */
  const marquee = document.querySelector('[data-marquee]');
  if (marquee) {
    const track = marquee.querySelector('.marquee-track');
    [...track.children].forEach((li) => {
      const copy = li.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelector('img').alt = '';
      track.appendChild(copy);
    });
    track.querySelectorAll('img').forEach((img) => { img.draggable = false; });
    if (!reduce) {
      marquee.classList.add('is-draggable');
      let x = 0, half = 0, drift = 0, target = 1, vel = 0, glide = 0, seen = false, hover = false;
      let drag = null, last = 0, raf = 0;
      const measure = () => { half = track.scrollWidth / 2; };
      const wrap = () => { if (half) { while (x <= -half) x += half; while (x > 0) x -= half; } };
      const paint = () => { track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`; };
      const tick = (t) => {
        const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
        if (!drag) {
          drift += ((hover ? 0 : target) - drift) * Math.min(1, dt * 2.5);
          x -= drift * (half / 90) * dt;
          if (Math.abs(vel) > 4) { x += vel * dt; vel *= Math.pow(0.04, dt); } else vel = 0;
          if (glide) { const step = glide * Math.min(1, dt * 6); x += step; glide -= step; if (Math.abs(glide) < 0.5) glide = 0; }
        }
        wrap(); paint();
        raf = seen ? requestAnimationFrame(tick) : 0;
      };
      const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
      measure();
      window.addEventListener('resize', measure);
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) start(); }).observe(marquee);
      marquee.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
      marquee.addEventListener('pointerleave', () => { hover = false; });
      marquee.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        drag = { id: e.pointerId, x0: e.clientX, off: x, px: e.clientX, pt: performance.now(), moved: false };
        vel = 0; glide = 0;
      });
      marquee.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x0;
        if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; marquee.setPointerCapture(e.pointerId); marquee.classList.add('is-dragging'); }
        if (!drag.moved) return;
        const now = performance.now(), dtm = Math.max(1, now - drag.pt);
        vel = vel * 0.6 + ((e.clientX - drag.px) / dtm) * 1000 * 0.4;
        drag.px = e.clientX; drag.pt = now;
        x = drag.off + dx; wrap(); paint();
      });
      const end = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        if (performance.now() - drag.pt > 80) vel = 0;
        vel = Math.max(-2400, Math.min(2400, vel));
        drag = null; marquee.classList.remove('is-dragging');
      };
      marquee.addEventListener('pointerup', end);
      marquee.addEventListener('pointercancel', end);
      marquee.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const item = track.firstElementChild.getBoundingClientRect().width || 200;
        glide += e.key === 'ArrowRight' ? -item : item;
      });
      marquee.addEventListener('focus', () => { hover = true; });
      marquee.addEventListener('blur', () => { hover = false; });
    }
  }

  /* Legendary Leader Flight Plan */
  const fp = document.querySelector('[data-fp]');
  if (fp) {
    const STAGES = [
      { name: 'Liberation', desc: 'Creates the conditions for innovation, openness, and risk-taking.' },
      { name: 'Expectations', desc: 'Clarifies goals, roles, and responsibilities to drive alignment and results.' },
      { name: 'Growth', desc: 'Drives continuous learning, capability-building, and development.' },
      { name: 'Empathy', desc: 'Understands perspectives, emotions, and needs to build trust and connection.' },
      { name: 'Negotiation', desc: 'Navigates differences to reach shared agreements and progress.' },
      { name: 'Decision Making', desc: 'Acts decisively, using data, input, and judgment to lead with confidence.' },
      { name: 'Adaptability', desc: 'Responds flexibly to change, uncertainty, and evolving priorities.' },
      { name: 'Resilience', desc: 'Recovers quickly from setbacks and keeps teams focused forward.' },
      { name: 'Yielding', desc: 'Steps back to let others lead, solve, and own outcomes.' },
    ];
    const byStep = (sel) => [...fp.querySelectorAll(sel)].sort((a, b) => a.dataset.step - b.dataset.step);
    const segs = byStep('.fp-seg');
    const letters = byStep('.fp-letter');
    letters.forEach((l, i) => l.style.setProperty('--i', i));
    const readout = fp.querySelector('.fp-readout');
    const outCount = fp.querySelector('[data-fp-count]');
    const outName = fp.querySelector('[data-fp-name]');
    const outDesc = fp.querySelector('[data-fp-desc]');

    let active = -1;
    let swapTimer;
    let scrub = false; // scroll-driven mode (set up further down)
    const select = (step) => {
      if (step === active) return;
      active = step;
      fp.classList.add('has-active');
      segs.forEach((s, i) => { s.classList.toggle('is-active', i === step); s.classList.toggle('is-passed', i < step); s.setAttribute('aria-pressed', String(i === step)); });
      if (scrub) letters.forEach((l, i) => l.classList.toggle('is-lit', i <= step));
      letters.forEach((l, i) => { l.classList.toggle('is-active', i === step); l.setAttribute('aria-pressed', String(i === step)); });
      const write = () => {
        outCount.textContent = String(step + 1).padStart(2, '0');
        outName.textContent = STAGES[step].name;
        outDesc.textContent = STAGES[step].desc;
      };
      if (reduce) { fp.style.setProperty('--fp-angle', `${40 * (step + 1)}deg`); write(); return; }
      clearTimeout(swapTimer);
      readout.classList.add('is-swapping');
      swapTimer = setTimeout(() => { write(); readout.classList.remove('is-swapping'); }, 260);
    };

    /* Gentle auto-tour after the build; stops for good once the visitor takes over */
    let tour = null;
    let userTookOver = false;
    let onScreen = false;
    let hovering = false;
    const TOUR_MS = 4200;
    const stopTour = () => { clearInterval(tour); tour = null; };
    const startTour = () => {
      if (reduce || scrub || userTookOver || tour || !onScreen || hovering || document.hidden) return;
      tour = setInterval(() => select((active + 1) % STAGES.length), TOUR_MS);
    };
    const takeOver = () => { userTookOver = true; stopTour(); };

    /* In scroll mode a click scrolls to that stage, so the wheel and the page stay in step */
    let goTo = (i) => select(i);
    const choose = (i) => { takeOver(); if (scrub) goTo(i); else select(i); };

    segs.forEach((seg, i) => {
      seg.addEventListener('pointerenter', (e) => { if (!scrub && e.pointerType === 'mouse' && fp.classList.contains('is-ready')) { takeOver(); select(i); } });
      seg.addEventListener('click', () => choose(i));
      seg.addEventListener('focus', () => { takeOver(); select(i); });
      seg.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(i); }
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); segs[(i + 1) % segs.length].focus(); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); segs[(i + segs.length - 1) % segs.length].focus(); }
      });
    });
    letters.forEach((l, i) => {
      l.addEventListener('click', () => choose(i));
      l.addEventListener('pointerenter', (e) => { if (!scrub && e.pointerType === 'mouse' && fp.classList.contains('is-ready')) { takeOver(); select(i); } });
    });
    const stage = fp.querySelector('.fp-grid');
    stage.addEventListener('pointerenter', () => { hovering = true; stopTour(); });
    stage.addEventListener('pointerleave', () => { hovering = false; startTour(); });
    document.addEventListener('visibilitychange', () => (document.hidden ? stopTour() : startTour()));

    const BUILD_MS = 8 * 160 + 350 + 1300 + 200; // last segment lands

    const build = () => {
      fp.classList.add('is-built');
      // light the letters one after another as their segments land (scroll mode lights them as you scroll)
      if (!scrub) letters.forEach((l, i) => setTimeout(() => { if (!scrub) l.classList.add('is-lit'); }, reduce ? 0 : i * 160 + 700));
      setTimeout(() => {
        fp.classList.add('is-ready');
        if (active < 0) select(0);
        startTour();
      }, reduce ? 0 : BUILD_MS);
    };

    /* Scroll-driven mode: pin the section; each stretch of scroll moves one stage, up goes back.
       Only when motion is allowed and the pinned layout fits the screen; otherwise keep the gentle tour. */
    const pin = fp.querySelector('.fp-pin');
    const hdr = () => parseFloat(getComputedStyle(fp).getPropertyValue('--hdr')) || 76;
    const travel = () => fp.offsetHeight - pin.offsetHeight;
    const progress = () => Math.min(1, Math.max(0, (hdr() - fp.getBoundingClientRect().top) / travel()));
    goTo = (i) => {
      const top = fp.getBoundingClientRect().top + window.scrollY - hdr();
      window.scrollTo({ top: top + ((i + 0.5) / STAGES.length) * travel(), behavior: 'smooth' });
    };
    let ticking = false;
    let heading = 0; // where the airplane last turned
    const onScrub = () => {
      ticking = false;
      if (!scrub) return;
      const p = progress();
      const x = Math.min(STAGES.length - 1, Math.max(0, p * STAGES.length - 0.5)); // continuous 0..8
      fp.style.setProperty('--fp-p', ((Math.min(STAGES.length - 1, Math.floor(p * STAGES.length)) + 1) / STAGES.length).toFixed(3));
      fp.style.setProperty('--fp-angle', `${40 * (x + 1)}deg`);
      const back = fp.classList.contains('is-returning');
      if (x <= 0) { fp.classList.remove('is-returning'); heading = 0; }
      else if (back ? x < heading : x > heading) heading = x;
      else if (Math.abs(x - heading) > 0.12) { fp.classList.toggle('is-returning', !back); heading = x; }
      fp.classList.toggle('is-moving', p > 0.02);
      select(Math.min(STAGES.length - 1, Math.floor(p * STAGES.length)));
    };
    const requestScrub = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScrub); } };
    const setScrub = () => {
      const want = !reduce && window.innerHeight >= 560;
      fp.classList.toggle('fp-scrub', want);
      // fall back if the pinned layout does not fit the screen
      const fits = want && pin.firstElementChild.offsetHeight <= pin.clientHeight;
      if (want && !fits) fp.classList.remove('fp-scrub');
      const was = scrub;
      scrub = want && fits;
      if (scrub) { stopTour(); letters.forEach((l, i) => l.classList.toggle('is-lit', i <= Math.max(active, 0))); requestScrub(); }
      else if (was) { letters.forEach((l) => l.classList.add('is-lit')); fp.classList.remove('is-moving', 'is-returning'); }
    };
    setScrub();
    window.addEventListener('scroll', requestScrub, { passive: true });
    let rT; window.addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(setScrub, 150); });

    if (reduce) {
      build();
      onScreen = true;
    } else {
      let built = false;
      new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        fp.classList.toggle('is-offscreen', !onScreen);
        if (onScreen && !built && entry.intersectionRatio >= 0.3) { built = true; build(); }
        onScreen ? startTour() : stopTour();
      }, { threshold: [0, 0.3] }).observe(fp.querySelector('.fp-pin'));
    }
  }

  /* 3D book: turns in once, tilts toward the pointer, opens on hover (desktop) or with the button */
  document.querySelectorAll('[data-book]').forEach((wrap) => {
    const stage = wrap.querySelector('.book3d-stage');
    const btn = wrap.querySelector('.book3d-toggle');
    const page = wrap.querySelector('.b-page');
    let pinned = false;
    const setOpen = (open) => {
      wrap.classList.toggle('is-open', open);
      btn.setAttribute('aria-pressed', String(open));
      btn.textContent = open ? 'Close the book' : 'Look inside';
      page.setAttribute('aria-hidden', String(!open));
    };
    setOpen(false);
    btn.addEventListener('click', () => { pinned = !wrap.classList.contains('is-open'); setOpen(pinned); });

    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fine && !reduce) {
      let raf, hoverT;
      stage.addEventListener('pointermove', (e) => {
        const r = stage.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          wrap.style.setProperty('--tiltx', `${(x * 14).toFixed(2)}deg`);
          wrap.style.setProperty('--tilty', `${(-y * 9).toFixed(2)}deg`);
          wrap.style.setProperty('--sheen', `${(14 - x * 70).toFixed(1)}%`);
        });
      });
      stage.addEventListener('pointerenter', () => { clearTimeout(hoverT); hoverT = setTimeout(() => { if (!pinned) setOpen(true); }, 220); });
      stage.addEventListener('pointerleave', () => {
        clearTimeout(hoverT); cancelAnimationFrame(raf);
        ['--tiltx', '--tilty', '--sheen'].forEach((p) => wrap.style.removeProperty(p));
        if (!pinned) setOpen(false);
      });
    } else {
      stage.addEventListener('click', () => { pinned = !wrap.classList.contains('is-open'); setOpen(pinned); });
    }

    if (reduce) { wrap.classList.add('is-in'); return; }
    let entered = false;
    new IntersectionObserver(([entry]) => {
      wrap.classList.toggle('is-off', !entry.isIntersecting);
      if (!entered && entry.intersectionRatio >= 0.35) {
        entered = true;
        wrap.classList.add('is-entering', 'is-in');
        setTimeout(() => wrap.classList.remove('is-entering'), 2300);
      }
    }, { threshold: [0, 0.35] }).observe(wrap);
  });

  /* Home hero film: the right size for the screen, paused off screen, never autoplayed under reduced motion */
  document.querySelectorAll('[data-film]').forEach((film) => {
    const small = window.matchMedia('(max-width: 700px)').matches;
    if (small) film.poster = film.dataset.posterSm;
    film.src = small ? film.dataset.srcSm : film.dataset.srcLg;
    const held = reduce;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !held) film.play().catch(() => {});
      else if (!e.isIntersecting) film.pause();
    }, { threshold: 0.15 }).observe(film);
  });

  /* Ribbons: drawn in as you scroll down to them, the tail pulls away as you scroll past, and it all reverses on the way up */
  const ribbons = [...document.querySelectorAll('svg.ribbon')];
  if (ribbons.length && !reduce) {
    let queued = false;
    const drawRibbons = () => {
      queued = false;
      const vh = window.innerHeight;
      // the footer ribbon can't scroll any higher, so the last stretch of the page finishes it
      const left = document.documentElement.scrollHeight - (window.scrollY + vh);
      const end = Math.min(1, Math.max(0, 1 - left / (vh * 0.5)));
      ribbons.forEach((r) => {
        const b = r.getBoundingClientRect();
        if (b.bottom < -300 || b.top > vh + 300) return;
        // where the ribbon's middle sits on screen: 1 = bottom edge, 0 = top edge
        const c = (b.top + b.height / 2) / vh;
        const close = r.classList.contains('ribbon-close');
        const draw = Math.max(close ? end : 0, Math.min(1, Math.max(0, (1.15 - c) / 0.6)));
        const tail = Math.min(1, Math.max(0, (0.2 - c) / 0.5)) * 0.45 * (close ? 1 - end : 1);
        r.style.setProperty('--off', (draw < 1 ? 1 - draw : -tail).toFixed(4));
        r.style.setProperty('--rise', `${((c - 0.5) * 60).toFixed(1)}px`);
      });
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(drawRibbons); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    requestAnimationFrame(() => requestAnimationFrame(drawRibbons));
  }

  /* RADAR panel and staggered cards: start when in view, pause the sweep when off screen */
  document.querySelectorAll('[data-radar], [data-stagger]').forEach((el) => {
    if (reduce || !('IntersectionObserver' in window)) { el.classList.add('is-on'); return; }
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.classList.add('is-on');
      el.classList.toggle('is-off', !e.isIntersecting);
    }, { threshold: 0.2 }).observe(el);
  });

  /* RADAR hero: a different made-up result on every visit, easing to a new one each sweep */
  document.querySelectorAll('.hero-visual [data-radar]').forEach((panel) => {
    const shape = panel.querySelector('.rd-shape');
    const blips = [...panel.querySelectorAll('.rd-blip')];
    if (!shape || blips.length !== 9) return;
    const pt = (i, r) => { const a = (-90 + 40 * i) * Math.PI / 180; return [300 + r * Math.cos(a), 300 + r * Math.sin(a)]; };
    const pick = () => Array.from({ length: 9 }, () => 78 + Math.random() * 118);
    const set = (rs) => {
      shape.setAttribute('points', rs.map((r, i) => pt(i, r).map((n) => n.toFixed(1)).join(',')).join(' '));
      rs.forEach((r, i) => { const [cx, cy] = pt(i, r); blips[i].setAttribute('cx', cx.toFixed(1)); blips[i].setAttribute('cy', cy.toFixed(1)); });
    };
    let now = pick();
    set(now);
    if (reduce) return;
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const morph = () => {
      if (document.hidden || !panel.classList.contains('is-on') || panel.classList.contains('is-off')) return;
      const from = now, to = pick(), t0 = performance.now(), len = 2600;
      const step = (t) => {
        const k = ease(Math.min(1, (t - t0) / len));
        set(from.map((r, i) => r + (to[i] - r) * k));
        if (k < 1) requestAnimationFrame(step); else now = to;
      };
      requestAnimationFrame(step);
    };
    setInterval(morph, 13500);
  });

  /* Mockup helper: outline the draft lines */
  const toggle = document.querySelector('[data-draft-toggle]');
  if (toggle) {
    const set = (on) => { document.body.classList.toggle('show-drafts', on); toggle.setAttribute('aria-pressed', String(on)); toggle.textContent = on ? 'Hide draft lines' : 'Show draft lines'; };
    toggle.addEventListener('click', () => set(!document.body.classList.contains('show-drafts')));
    if (new URLSearchParams(location.search).has('drafts')) set(true);
  }
})();
