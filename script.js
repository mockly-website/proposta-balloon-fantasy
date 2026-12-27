/* Balloon Fantasy — Vanilla JS: feste in apertura, menu, lightbox, preventivo guidato. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ───────── Apertura: le feste scorrono di lato, da sole finché non si tocca ───────── */
  const pista = $('#pista');
  const slide = $$('li', pista);
  const passi = $$('.passo');
  const ferma = $('.ferma');
  let prima = -1, gira = !reduce.matches, inVista = true;
  const larga = () => slide[1].offsetLeft - slide[0].offsetLeft;
  const quante = () => Math.max(1, Math.round(pista.clientWidth / larga()));
  function segna() {
    const n = Math.max(0, Math.min(slide.length - quante(), Math.round(pista.scrollLeft / larga())));
    if (n !== prima) {
      slide.forEach((li, i) => li.classList.toggle('qui', quante() === 1 && i === n && prima >= 0));
      prima = n;
    }
    passi.forEach((p, i) => (i >= n && i < n + quante() ? p.setAttribute('aria-current', 'true') : p.removeAttribute('aria-current')));
  }
  function vai(i) {
    const max = slide.length - quante();
    const n = i > max ? 0 : i < 0 ? max : i;
    pista.scrollTo({ left: n * larga(), behavior: reduce.matches ? 'auto' : 'smooth' });
  }
  function stato_giro(v) {
    gira = v;
    ferma.setAttribute('aria-label', v ? 'Ferma lo scorrimento' : 'Fai scorrere le foto');
    $('use', ferma).setAttribute('href', v ? '#i-pausa' : '#i-play');
  }
  pista.addEventListener('scroll', segna, { passive: true });
  addEventListener('resize', segna);
  ['pointerdown', 'wheel', 'keydown'].forEach(t => pista.addEventListener(t, () => stato_giro(false), { passive: true }));
  passi.forEach((p, i) => p.addEventListener('click', () => { stato_giro(false); vai(Math.min(i, slide.length - quante())); }));
  $('.freccia--prec').addEventListener('click', () => { stato_giro(false); vai(prima - 1); });
  $('.freccia--succ').addEventListener('click', () => { stato_giro(false); vai(prima + 1); });
  ferma.addEventListener('click', () => stato_giro(!gira));
  new IntersectionObserver(es => { inVista = es[0].isIntersecting; }, { threshold: .5 }).observe(pista);
  setInterval(() => {
    if (!gira || !inVista || document.hidden || $('dialog[open]') || $('#inizio :focus-visible')) return;
    vai(prima + 1);
  }, 3400);
  segna();
  stato_giro(gira);

  /* la barra si riempie quando il nome ci arriva sotto */
  new IntersectionObserver(es => $('.barra').classList.toggle('piena', es[0].intersectionRatio < 1), { rootMargin: '-56px 0px 0px 0px', threshold: 1 }).observe($('.nome'));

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
  const apri = (w, i) => { opener = w; show(i); box.showModal(); };
  lista.forEach((w, i) => w.addEventListener('click', () => apri(w, i)));
  $$('[data-apri]').forEach(b => b.addEventListener('click', () => apri(b, lista.findIndex(w => w.dataset.slot === b.dataset.apri))));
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
  const frase = { Compleanno: 'un compleanno', Diciottesimo: 'un diciottesimo', Battesimo: 'un battesimo', Comunione: 'una comunione', Laurea: 'una laurea', Matrimonio: 'un matrimonio', Altro: 'una festa' };
  /* foto per il riepilogo: solo dove abbiamo un allestimento di quel tipo */
  const fotoDi = { Compleanno: 'compleanno-fattoria', Diciottesimo: 'diciotto-oro-giardino', Battesimo: 'compleanno-api', Comunione: 'comunione-verde' };
  let testo = '';
  const errore = $('#occ-errore');

  /* senza il tipo di festa non si manda: avvisa e porta lì */
  function manca(e) {
    if (form.elements.occ.value) return false;
    e.preventDefault();
    errore.hidden = false;
    const primo = $('.guida__occ input');
    primo.focus({ preventScroll: true });
    $('.guida__occ').scrollIntoView({ block: 'center' });
    return true;
  }

  const inv = id => $('#inv-' + id);
  function riga(id, t) { const el = inv(id); el.textContent = t; el.hidden = !t; }

  function aggiorna() {
    const occ = form.elements.occ.value;
    const data = form.elements.data.value;
    const luogo = form.elements.luogo.value.trim();

    let t = 'Ciao, vorrei un preventivo per ' + (frase[occ] || 'una festa');
    let quando = '';
    if (data) {
      const [y, m, d] = data.split('-').map(Number);
      quando = new Date(y, m - 1, d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
      t += ' il ' + quando;
    }
    if (luogo) t += ' a ' + luogo;
    t += '.';
    testo = t;
    msg.textContent = t;
    inv('festa').textContent = occ || 'La tua festa';
    inv('nota').hidden = !!occ;
    const f = fotoDi[occ];
    $('#invito').classList.toggle('con-foto', !!f);
    inv('foto').hidden = inv('esempio').hidden = !f;
    if (f && !inv('foto').src.endsWith(f + '.webp')) inv('foto').src = 'foto/' + f + '.webp';
    riga('quando', quando);
    riga('dove', luogo);
    if (occ) errore.hidden = true;
    stato.textContent = '';
    if (WHATSAPP) wa.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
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
  wa.addEventListener('click', manca);
  $('#invia-ig').addEventListener('click', async e => {
    if (manca(e)) return;
    const ok = await copia(testo);
    stato.textContent = ok ? 'Messaggio copiato: incollalo nella chat di Instagram.' : 'Non riesco a copiare: seleziona il messaggio e copialo a mano.';
  });
  aggiorna();
})();
