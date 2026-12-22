/* Balloon Fantasy — Vanilla JS: ghirlande che si gonfiano, menu, lightbox, preventivo guidato. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ───────── Ghirlande ─────────
     Ogni <canvas data-forma> è una ghirlanda di palloncini che si gonfiano uno dopo l'altro:
     quella in cima all'apertura della pagina, le altre seguendo lo scorrimento. */
  const BASE = ['#D4A537', '#F1DFC0', '#FFFFFF', '#F1DFC0', '#E9C3AE', '#D4A537'];
  const METALLI = ['#D4A537', '#C7CDD6'];
  let palette = BASE;

  const clamp = v => Math.max(0, Math.min(1, v));
  const rimbalzo = v => 1 + 2.4 * Math.pow(v - 1, 3) + 1.4 * Math.pow(v - 1, 2);
  const caso = seme => () => {
    seme = (seme + 0x6d2b79f5) | 0;
    let t = Math.imul(seme ^ (seme >>> 15), 1 | seme);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const mescola = (hex, verso, q) => '#' + [1, 3, 5].map(i => {
    const a = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(a + (verso - a) * q).toString(16).padStart(2, '0');
  }).join('');

  /* un palloncino per colore, disegnato una volta sola e poi ridimensionato */
  const stampi = new Map();
  function stampo(c) {
    if (stampi.has(c)) return stampi.get(c);
    const el = document.createElement('canvas');
    el.width = el.height = 160;
    const x = el.getContext('2d');
    const metallo = METALLI.includes(c.toUpperCase());
    const g = x.createRadialGradient(56, 50, 4, 80, 80, 70);
    g.addColorStop(0, mescola(c, 255, metallo ? .85 : .65));
    g.addColorStop(metallo ? .38 : .5, c);
    g.addColorStop(1, mescola(c, 0, metallo ? .38 : .14));
    x.shadowColor = 'rgba(14,37,87,.24)';
    x.shadowBlur = 10;
    x.shadowOffsetY = 5;
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(80, 78, 64, 68, 0, 0, Math.PI * 2);
    x.fill();
    x.shadowColor = 'transparent';
    x.fillStyle = 'rgba(255,255,255,.6)';
    x.beginPath();
    x.ellipse(57, 50, 9, 17, .6, 0, Math.PI * 2);
    x.fill();
    stampi.set(c, el);
    return el;
  }

  /* dove passa la ghirlanda: u va da 0 a 1; ritorna posizione (in frazioni) e spessore */
  const FORME = {
    festone: u => ({ x: u, y: .34 + .3 * Math.sin(Math.PI * u), s: .42 + .6 * Math.sin(Math.PI * u) }),
    'festone-b': u => ({ x: u, y: .5 + .16 * Math.sin(u * Math.PI * 2), s: .45 + .55 * u }),
    anteprima: u => ({ x: .1 + .8 * u, y: .55 - .1 * Math.sin(u * Math.PI * 2), s: .5 + .5 * Math.sin(Math.PI * u) }),
  };

  function ghirlanda(el, n) {
    const ctx = el.getContext('2d');
    const forma = FORME[el.dataset.forma];
    let W = 0, H = 0, palloni = [], p = reduce.matches ? 1 : 0, onda = 0, colori = palette, prima = palette;

    function costruisci() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = el.clientWidth; H = el.clientHeight;
      if (!W || !H) return;
      el.width = W * dpr; el.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = caso(41 + n * 97);
      const R = Math.min(H * .27, 46);
      const passi = Math.ceil(W / (R * .55));
      palloni = [];
      for (let i = 0; i <= passi; i++) {
        const u = i / passi;
        const q = forma(u);
        const metti = (scala, largo) => palloni.push({
          x: q.x * W + (r() - .5) * R * largo,
          y: q.y * H + (r() - .5) * R * largo * q.s,
          r: R * Math.max(.3, q.s) * scala,
          t: u * .9 + r() * .1,
          k: (r() * 1000) | 0,
          z: r() + (scala < .5 ? 1 : 0),
        });
        metti(.72 + r() * .3, .7);
        metti(.42 + r() * .2, 2);
        if (r() > .5) metti(.22 + r() * .12, 2.6);
      }
      palloni.sort((a, b) => a.z - b.z);
      disegna();
    }

    function disegna(ora = performance.now()) {
      ctx.clearRect(0, 0, W, H);
      let ancora = false;
      for (const b of palloni) {
        let s = p >= 1 ? 1 : rimbalzo(clamp((p * 1.3 - b.t) / .3));
        let c = colori;
        if (onda) {
          const v = (ora - onda - b.t * 500) / 380;
          if (v < 1) ancora = true;
          if (v <= 0) c = prima;
          else if (v < 1) s *= 1 + .22 * Math.sin(Math.PI * v);
        }
        if (s <= .02) continue;
        const d = b.r * 2.5 * s; // lo stampo ha un margine per l'ombra
        ctx.drawImage(stampo(c[b.k % c.length]), b.x - d / 2, b.y - d / 2, d, d);
      }
      if (!ancora) onda = 0;
      return ancora;
    }

    const giro = ora => { if (disegna(ora)) requestAnimationFrame(giro); };

    new ResizeObserver(() => { if (el.clientWidth !== W || el.clientHeight !== H) costruisci(); }).observe(el);

    return {
      scorri() {
        if (reduce.matches || !W) return;
        const top = el.getBoundingClientRect().top;
        const nuovo = clamp((innerHeight * .98 - top) / (innerHeight * .5));
        if (Math.abs(nuovo - p) > .004 || (nuovo === 1 && p !== 1)) { p = nuovo; disegna(); }
      },
      colora(nuovi) {
        if (nuovi.join() === colori.join()) return;
        prima = colori; colori = nuovi;
        if (reduce.matches) return disegna();
        onda = performance.now();
        requestAnimationFrame(giro);
      },
      costruisci,
    };
  }

  const ghirlande = $$('canvas[data-forma]').map(ghirlanda);
  let attesa = false;
  const scorri = () => {
    if (attesa) return;
    attesa = true;
    requestAnimationFrame(() => { attesa = false; ghirlande.forEach(g => g.scorri()); });
  };
  addEventListener('scroll', scorri, { passive: true });
  addEventListener('resize', scorri);
  ghirlande.forEach(g => g.costruisci());
  scorri();

  /* ───────── Apertura: su telefono una foto alla volta, quella dopo si gonfia dal basso ───────── */
  const foto = $$('.scena__foto');
  const inFila = matchMedia('(min-width: 56rem), (orientation: landscape) and (max-height: 30rem)');
  let cambi = 0, su = 0;
  const giraFoto = setInterval(() => {
    if (inFila.matches || reduce.matches || document.hidden || $('#lightbox').open || $('#scena :focus-visible')) return;
    foto.forEach(f => f.classList.remove('sotto', 'gonfia'));
    foto[su].classList.replace('su', 'sotto');
    su = (su + 1) % foto.length;
    foto[su].classList.add('su', 'gonfia');
    if (++cambi >= foto.length * 2) clearInterval(giraFoto);   // due giri, poi resta ferma
  }, 3200);

  /* ───────── Menu ───────── */
  const menu = $('#menu');
  const links = $$('.menu__nav a');
  $('.menu-btn').addEventListener('click', () => menu.showModal());
  $('.menu__chiudi').addEventListener('click', () => menu.close());
  menu.addEventListener('click', e => { if (e.target === menu || e.target.closest('a')) menu.close(); });
  const quale = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => (a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  }), { rootMargin: '-40% 0px -55% 0px' });
  links.forEach(a => { const s = document.getElementById(a.hash.slice(1)); if (s) quale.observe(s); });

  /* ───────── Lightbox: foto intera ───────── */
  const box = $('#lightbox');
  const img = $('#lightbox-img');
  const cap = $('#lightbox-cap');
  const lista = $$('.work[data-slot]');
  let idx = 0, opener = null;
  const full = src => src.replace('-560.webp', '.webp');
  function show(i) {
    idx = (i + lista.length) % lista.length;
    const small = lista[idx].querySelector('img');
    img.src = full(small.getAttribute('src'));
    img.alt = small.alt;
    cap.textContent = small.alt;
  }
  lista.forEach((w, i) => w.addEventListener('click', () => { opener = w; show(i); box.showModal(); }));
  $('.lightbox__close').addEventListener('click', () => box.close());
  $('.lightbox__prev').addEventListener('click', () => show(idx - 1));
  $('.lightbox__next').addEventListener('click', () => show(idx + 1));
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  box.addEventListener('close', () => { if (opener) opener.focus({ preventScroll: true }); });

  /* ───────── Preventivo guidato ─────────
     Il modulo non invia nulla da solo: prepara il messaggio, da copiare su Instagram o mandare su WhatsApp.
     WhatsApp: quando i titolari danno un numero, scriverlo qui (solo cifre, con prefisso: es. '39XXXXXXXXXX'). */
  const WHATSAPP = '';

  const form = $('#guida');
  const msg = $('#messaggio');
  const stato = $('#stato');
  const wa = $('#invia-wa');
  const frase = { Compleanno: 'un compleanno', Diciottesimo: 'un diciottesimo', Battesimo: 'un battesimo', Comunione: 'una comunione', Laurea: 'una laurea', Matrimonio: 'un matrimonio', Evento: 'un evento', Altro: 'una festa' };
  const elenco = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]);
  let testo = '';

  function aggiorna() {
    const occ = form.elements.occ.value;
    const data = form.elements.data.value;
    const luogo = form.elements.luogo.value.trim();
    const scelti = $$('.colori input:checked', form);
    const nomi = scelti.map(i => i.value);

    let t = 'Ciao, vorrei un preventivo per ' + (frase[occ] || 'una festa');
    if (data) {
      const [y, m, d] = data.split('-').map(Number);
      t += ' il ' + new Date(y, m - 1, d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    if (luogo) t += ' a ' + luogo;
    t += '.';
    if (nomi.length) t += ' Colori: ' + elenco(nomi) + '.';
    testo = t;
    msg.textContent = t;
    stato.textContent = '';
    if (WHATSAPP) wa.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;

    const hex = scelti.map(i => i.closest('.sw').style.getPropertyValue('--c').trim());
    palette = hex.length ? hex : BASE;
    ghirlande.forEach(g => g.colora(palette));
  }

  async function copia(t) {
    try { await navigator.clipboard.writeText(t); return true; }
    catch {
      const a = document.createElement('textarea');
      a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      a.remove();
      return ok;
    }
  }

  if (WHATSAPP) wa.hidden = false;
  form.addEventListener('input', aggiorna);
  form.addEventListener('change', aggiorna);
  form.addEventListener('submit', e => e.preventDefault());
  $('#invia-ig').addEventListener('click', async () => {
    const ok = await copia(testo);
    stato.textContent = ok ? 'Messaggio copiato: incollalo nella chat di Instagram.' : 'Non riesco a copiare: seleziona il messaggio e copialo a mano.';
  });
  aggiorna();
})();
