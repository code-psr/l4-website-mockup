/* RADAR survey: one statement at a time, scored 10 / 8 / 5 / 3 / 1, results drawn on the radar.
   Questions live in #survey-data, so Michael's full set of 45 can drop straight in. */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const data = JSON.parse(document.getElementById('survey-data').textContent);
  const { vectors, questions } = data;
  const N = questions.length;
  const KEY = 'l4-radar-answers';

  const $ = (s, el = document) => el.querySelector(s);
  const root = $('[data-survey]');
  const form = $('[data-q]');
  const legend = $('[data-legend]');
  const qText = $('[data-q-text]');
  const qVector = $('[data-q-vector]');
  const qIcon = $('[data-q-icon]');
  const count = $('[data-count]');
  const bar = $('[data-bar]');
  const back = $('[data-back]');
  const next = $('[data-next]');
  const radios = [...form.querySelectorAll('input[name="answer"]')];
  const results = $('[data-results]');
  const radar = $('[data-sv-radar]');
  const pointer = $('[data-pointer]');
  const icons = [...radar.querySelectorAll('[data-icon]')];
  const letters = [...radar.querySelectorAll('[data-letter]')];

  let answers = [];
  try { answers = JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { answers = []; }
  answers = answers.slice(0, N);
  let i = Math.min(answers.filter((a) => a != null).length, N - 1);
  let timer = 0;

  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(answers)); } catch {} };

  // which vectors are complete (every question for that vector answered)
  const vectorDone = (v) => questions.every((q, n) => q.v !== v || answers[n] != null);

  const paintRadar = () => {
    const v = questions[i].v;
    pointer.style.setProperty('--a', `${v * 40}deg`);
    icons.forEach((li, n) => { li.classList.toggle('is-current', n === v); li.classList.toggle('is-done', vectorDone(n)); });
    letters.forEach((t, n) => { t.classList.toggle('is-current', n === v); t.classList.toggle('is-done', vectorDone(n)); });
  };

  const render = (focus) => {
    const q = questions[i];
    const vec = vectors[q.v];
    qText.textContent = q.text;
    qText.classList.toggle('draft', !!q.draft);
    qVector.textContent = vec.name;
    qIcon.src = vec.icon;
    count.textContent = `Question ${i + 1} of ${N}`;
    radios.forEach((r) => { r.checked = Number(r.value) === answers[i]; });
    next.disabled = answers[i] == null;
    next.textContent = i === N - 1 ? 'See my results' : 'Next';
    back.disabled = i === 0;
    bar.style.transform = `scaleX(${answers.filter((a) => a != null).length / N})`;
    paintRadar();
    if (focus) legend.focus({ preventScroll: true });
  };

  // calm crossfade between statements
  const go = (to) => {
    if (to < 0 || to >= N) return;
    clearTimeout(timer);
    if (reduce) { i = to; render(true); return; }
    form.classList.add('is-leaving');
    setTimeout(() => {
      i = to; render(true);
      form.classList.remove('is-leaving');
      form.classList.add('is-entering');
      requestAnimationFrame(() => requestAnimationFrame(() => form.classList.remove('is-entering')));
    }, 280);
  };

  const choose = (r) => {
    answers[i] = Number(r.value);
    save();
    next.disabled = false;
    bar.style.transform = `scaleX(${answers.filter((a) => a != null).length / N})`;
    paintRadar();
    clearTimeout(timer);
    if (i < N - 1) timer = setTimeout(() => go(i + 1), reduce ? 0 : 520);
  };

  radios.forEach((r) => r.addEventListener('change', () => choose(r)));
  // clicking the answer you already picked still moves you on
  radios.forEach((r) => r.closest('label').addEventListener('click', () => { if (r.checked && answers[i] === Number(r.value) && i < N - 1) { clearTimeout(timer); timer = setTimeout(() => go(i + 1), 300); } }));
  back.addEventListener('click', () => go(i - 1));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (answers[i] == null) return;
    if (i < N - 1) go(i + 1); else showResults();
  });
  document.addEventListener('keydown', (e) => {
    if (results.hidden === false || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest('input[type="text"], input[type="email"], input[type="tel"], textarea')) return;
    const n = Number(e.key);
    if (n >= 1 && n <= radios.length) { radios[n - 1].checked = true; radios[n - 1].focus(); choose(radios[n - 1]); }
  });

  /* Results */
  const svgNS = 'http://www.w3.org/2000/svg';
  const pt = (v, r) => { const a = (-90 + 40 * v) * Math.PI / 180; return [300 + r * Math.cos(a), 300 + r * Math.sin(a)]; };

  const showResults = () => {
    const scores = vectors.map((_, v) => {
      const mine = questions.map((q, n) => (q.v === v ? answers[n] : null)).filter((a) => a != null);
      return mine.length ? mine.reduce((s, a) => s + a, 0) / (mine.length * 10) : 0;
    });
    const overall = Math.round(answers.reduce((s, a) => s + (a || 0), 0) / (N * 10) * 100);

    const order = scores.map((s, v) => ({ s, v }));
    const top = [...order].sort((a, b) => b.s - a.s || a.v - b.v).slice(0, 3);
    const low = [...order].sort((a, b) => a.s - b.s || a.v - b.v).slice(0, 3);
    const item = ({ s, v }) => `<li><img src="${vectors[v].icon}" width="150" height="150" alt=""><div><p class="sv-list-name"><span>${vectors[v].name}</span><span class="sv-pct">${Math.round(s * 100)}%</span></p><p>${vectors[v].desc}</p></div></li>`;
    $('[data-strengths]').innerHTML = top.map(item).join('');
    $('[data-develop]').innerHTML = low.map(item).join('');

    // shape + blips
    const shape = $('[data-shape]');
    shape.setAttribute('points', scores.map((s, v) => pt(v, Math.max(14, s * 200)).map((n) => n.toFixed(1)).join(',')).join(' '));
    const blips = $('[data-blips]');
    blips.innerHTML = '';
    scores.forEach((s, v) => {
      const c = document.createElementNS(svgNS, 'circle');
      const [x, y] = pt(v, Math.max(14, s * 200));
      c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); c.setAttribute('r', '5');
      c.setAttribute('class', 'rd-blip'); c.style.setProperty('--i', v);
      blips.appendChild(c);
    });

    form.hidden = true;
    results.hidden = false;
    root.classList.add('is-results');
    bar.style.transform = 'scaleX(1)';
    icons.forEach((li) => { li.classList.remove('is-current'); li.classList.add('is-done'); });
    letters.forEach((t) => { t.classList.remove('is-current'); t.classList.add('is-done'); });
    radar.classList.remove('is-drawn');
    void radar.getBoundingClientRect();
    requestAnimationFrame(() => radar.classList.add('is-drawn'));

    // count the overall score up, slowly
    const out = $('[data-overall]');
    if (reduce) out.textContent = overall;
    else {
      const t0 = performance.now(), dur = 1600;
      const tick = (t) => { const p = Math.min(1, (t - t0) / dur); out.textContent = Math.round(overall * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    $('[data-score-title]').focus({ preventScroll: true });
  };

  $('[data-restart]').addEventListener('click', () => {
    answers = []; save();
    results.hidden = true; form.hidden = false;
    root.classList.remove('is-results'); radar.classList.remove('is-drawn');
    const rep = $('[data-report]'); rep.classList.remove('is-done'); rep.reset();
    i = 0; render(true);
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });

  // report form (mockup only: nothing is sent)
  const rep = $('[data-report]');
  rep.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = [...rep.querySelectorAll('input[required]')];
    fields.forEach((f) => f.setAttribute('aria-invalid', String(!f.checkValidity())));
    const bad = fields.find((f) => !f.checkValidity());
    if (bad) { rep.reportValidity(); bad.focus(); return; }
    rep.classList.add('is-done');
    rep.querySelector('.form-done').focus();
  });

  // draft-line toggle, as on the other mockup pages
  const toggle = $('[data-draft-toggle]');
  const setDrafts = (on) => { document.body.classList.toggle('show-drafts', on); toggle.setAttribute('aria-pressed', String(on)); toggle.textContent = on ? 'Hide draft lines' : 'Show draft lines'; };
  toggle.addEventListener('click', () => setDrafts(!document.body.classList.contains('show-drafts')));
  if (new URLSearchParams(location.search).has('drafts')) setDrafts(true);

  if (answers.length === N && answers.every((a) => a != null)) { i = N - 1; render(false); showResults(); }
  else render(false);
})();
