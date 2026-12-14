/* Balloon Fantasy — «La salita». Vanilla JS: quota nel menu, parallasse leggera, palloncini da scoppiare, lightbox. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ───────── Quota (il numero nel palloncino del menu) ───────── */
  const links = $$('.menu__nav a');
  const sections = links.map(a => document.getElementById(a.hash.slice(1)));
  const quote = sections.map(s => Number(s.dataset.quota));
  const readout = $('#quota');
  const grappolo = $('.grappolo');
  const moving = $$('[data-speed]');
  let tops = [];

  function measure() {
    const y = scrollY;
    tops = sections.map(s => s.getBoundingClientRect().top + y);
  }

  let current = -1;
  function altimeter(y) {
    const probe = y + innerHeight * 0.45;
    let i = 0;
    tops.forEach((t, k) => { if (probe >= t) i = k; });
    const last = i >= tops.length - 1;
    const f = last ? 1 : clamp((probe - tops[i]) / (tops[i + 1] - tops[i]), 0, 1);
    readout.textContent = Math.round(last ? quote[i] : quote[i] + (quote[i + 1] - quote[i]) * f);
    const near = f > 0.5 && !last ? i + 1 : i;
    if (near !== current) {
      current = near;
      links.forEach((a, k) => (k === near ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
    }
  }

  /* ───────── Parallasse ───────── */
  const applied = new WeakMap();
  function drift() {
    const vh = innerHeight;
    moving.forEach(el => {
      const r = el.getBoundingClientRect();
      const prev = applied.get(el) || 0;
      const base = r.top + r.height / 2 - prev;          // centro senza lo spostamento già applicato
      if (base < -vh * 1.5 || base > vh * 2.5) return;
      const off = (base - vh / 2) * Number(el.dataset.speed);
      applied.set(el, off);
      el.style.setProperty('--py', off.toFixed(1) + 'px');
      if (el.classList.contains('nube')) el.style.transform = `translate3d(0, ${off.toFixed(1)}px, 0)`;
    });
  }

  let queued = false;
  function frame() {
    queued = false;
    altimeter(scrollY);
    if (reduce.matches) return;
    if (grappolo) grappolo.style.setProperty('--lift', Math.min(scrollY, innerHeight * 1.6).toFixed(0));
    drift();
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => { measure(); ask(); });
  addEventListener('load', () => { measure(); ask(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); ask(); });
  measure(); ask();

  /* ───────── Comparsa e messa a fuoco ───────── */
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px' });
  $$('.hang, .occ__lista li, .negozio').forEach(el => seen.observe(el));

  const focus = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('focus', e.isIntersecting)),
    { rootMargin: '-25% 0px -25% 0px' });
  $$('.hang').forEach(el => focus.observe(el));

  /* ───────── Palloncini da scoppiare ───────── */
  const mix = ['#E2422B', '#FFC83D', '#F5C2BA', '#A9C7AB', '#FBFDFF', '#F27A62'];
  function confetti(x, y, color) {
    if (reduce.matches) return;
    for (let i = 0; i < 16; i++) {
      const s = document.createElement('span');
      s.className = 'cf';
      s.style.cssText = `left:${x}px;top:${y}px;background:${i % 3 ? color : mix[(Math.random() * mix.length) | 0]}`;
      document.body.append(s);
      const a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 80;
      s.animate([
        { transform: 'translate(-50%,-50%) rotate(0) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 40}px)) rotate(${(Math.random() * 540) | 0}deg) scale(.5)`, opacity: 0 },
      ], { duration: 650 + Math.random() * 450, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => s.remove();
    }
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-pop]');
    if (!t || t.classList.contains('scoppiato')) return;
    const r = t.getBoundingClientRect();
    const cs = getComputedStyle(t);
    confetti(r.left + r.width / 2, r.top + r.height * 0.4, cs.getPropertyValue('--c').trim() || cs.color);
    t.classList.add('scoppiato');
    const host = t.closest('.hang__sw');
    if (host && !reduce.matches) {
      host.classList.remove('cade'); void host.offsetWidth; host.classList.add('cade');
    }
    setTimeout(() => t.classList.remove('scoppiato'), Number(t.dataset.pop) || 2600);
  });

  /* ───────── Chiamata fissa: sparisce dove il numero è già grande ───────── */
  const chiama = $('.chiama');
  const viste = new Set();
  const nascondi = new IntersectionObserver(es => {
    es.forEach(e => (e.isIntersecting ? viste.add(e.target) : viste.delete(e.target)));
    chiama.classList.toggle('via', viste.size > 0);
  });
  $$('.preventivo, .piede').forEach(el => nascondi.observe(el));

  /* ───────── Menu ───────── */
  const menu = $('#menu');
  $('.menu-btn').addEventListener('click', () => menu.showModal());
  $('.menu__chiudi').addEventListener('click', () => menu.close());
  menu.addEventListener('click', e => { if (e.target === menu || e.target.closest('a')) menu.close(); });

  /* ───────── Lightbox: la foto è dentro un palloncino, chiudendo scoppia ───────── */
  const box = $('#lightbox');
  const img = $('#lightbox-img');
  const cap = $('#lightbox-cap');
  const pal = $('#lightbox-pallone');
  const works = $$('.work[data-slot]');
  const colori = ['#FFC83D', '#F5C2BA', '#A9C7AB', '#F27A62', '#9DCDF2', '#FBFDFF', '#E2422B'];
  let idx = 0, opener = null;
  const full = src => src.replace('-560.webp', '.webp');
  function show(i) {
    idx = (i + works.length) % works.length;
    const small = works[idx].querySelector('img');
    img.src = full(small.getAttribute('src'));
    img.alt = small.alt;
    img.style.objectPosition = small.style.objectPosition || '';
    cap.textContent = small.alt;
    box.style.setProperty('--c', colori[idx % colori.length]);
  }
  function chiudi() {
    if (!box.open) return;
    if (reduce.matches) { box.close(); return; }
    const r = pal.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top + r.height * 0.4, colori[idx % colori.length]);
    pal.classList.add('pop');
    setTimeout(() => box.close(), 170);
  }
  works.forEach((w, i) => w.addEventListener('click', () => { opener = w; show(i); pal.classList.remove('pop'); box.showModal(); }));
  $('.lightbox__close').addEventListener('click', chiudi);
  $('.lightbox__prev').addEventListener('click', () => show(idx - 1));
  $('.lightbox__next').addEventListener('click', () => show(idx + 1));
  box.addEventListener('click', e => { if (e.target === box) chiudi(); });
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  box.addEventListener('close', () => { if (opener) opener.focus({ preventScroll: true }); });
})();
