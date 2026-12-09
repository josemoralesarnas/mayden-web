// Merch: vitrina cuadrada MAYDEN. Los pagos van por Stripe Payment Links (sin backend)
//
// ── CÓMO AÑADIR O EDITAR PRODUCTOS ─────────────────────────────────────────
// Edita solo la lista MERCH_PRODUCTS. El primero sale en la vitrina grande; el resto, en la estantería.
//   name      Nombre corto (estantería y textos accesibles).
//   title     Título grande de la vitrina (si no, se usa name).
//   subtitle  Línea bajo el título.
//   price     Precio en euros con IVA (número). Debe coincidir con el de Stripe.
//   shipping  Envío en euros (solo informativo; se cobra en Stripe).
//   specs     Ficha: [['Formato', 'CD'], ['Año', '2024'], …].
//   images    Fotos en assets/merch/ (la 1.ª es la principal; la 2.ª aparece al pasar el ratón).
//             Vacío [] = se dibuja el objeto (mockup: 'cd' | 'tee' | 'hoodie' | 'tote'; para 'cd', cover = portada).
//   sizes     Tallas, p. ej. ['S','M','L','XL']. Vacío [] = sin tallas.
//   link      Enlace de pago de Stripe (https://buy.stripe.com/...).
//             · Un solo enlace (texto). · Un enlace por talla: { S: '…', M: '…' }. · Vacío '' = «Próximamente».
//   soldOut   true = muestra «Agotado».
// MERCH_TEASERS: piezas que se anuncian como «Próximamente» en la estantería.
// ───────────────────────────────────────────────────────────────────────────
const MERCH_PRODUCTS = [
  {
    id: 'cd-yokai',
    name: 'YōKAI · CD',
    title: 'YōKAI',
    subtitle: 'Álbum en CD físico · 2024',
    description: 'Electropop e hyperpop con coros ominosos y nostalgia de los 2000. El universo de YōKAI, entre Japón y España, ahora en formato físico.',
    price: 8,
    shipping: 5,
    specs: [['Formato', 'CD en caja'], ['Lanzamiento', '9 ago 2024'], ['Disponibilidad', 'Quedan pocas unidades'], ['Envío', 'Correos · España']],
    images: [],
    gallery: ['assets/merch/yokai-cd-1.webp', 'assets/merch/yokai-cd-2.webp', 'assets/merch/yokai-cd-3.webp'],
    mockup: 'cd',
    cover: 'assets/web/Yokai - cover.webp',
    sizes: [],
    link: 'https://buy.stripe.com/fZu4gAdRG6mT1Dyf6R2Ji02',
  },
];
// Camiseta YōKAI (10 €): faltan tallas, stock y enlace de Stripe (se rellenan cuando Mayden los pase)
MERCH_PRODUCTS.push({
  id: 'tee-yokai',
  name: 'Camiseta YōKAI',
  title: 'YōKAI Tee',
  subtitle: 'Camiseta negra · Portada del álbum',
  description: 'Camiseta negra con la portada de YōKAI en grande en el centro del pecho, con MAD MAYDEN y YōKAI en rojo.',
  price: 10,
  shipping: 5,
  specs: [['Color', 'Negro'], ['Estampado', 'Portada YōKAI · rojo'], ['Disponibilidad', 'Muy pronto'], ['Envío', 'Correos · España']],
  images: ['assets/merch/camiseta-yokai.webp'],
  mockup: 'tee-cover',
  cover: 'assets/web/Yokai - cover.webp',
  sizes: [],
  link: '',
});
const MERCH_TEASERS = [
  { mockup: 'tee-jp', name: 'Camiseta 冥伝' },
  { mockup: 'pendant', name: 'Colgante estrella' },
];

(() => {
  const root = document.querySelector('[data-merch]');
  if (!root) return;
  const featureEl = root.querySelector('[data-merch-feature]');
  const shelfEl = root.querySelector('[data-merch-shelf]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STAR = 'assets/logos/mayden-star.png';

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const price = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
  const isUrl = (u) => typeof u === 'string' && /^https:\/\//.test(u);
  const pad = (n) => String(n).padStart(2, '0');

  // Prendas dibujadas mientras no haya fotos
  const garment = 'fill="url(#mrc-cloth)" stroke="#ffffff3a" stroke-width="1.4" stroke-linejoin="round"';
  const seams = 'fill="none" stroke="#ffffff22" stroke-width="1.2" stroke-linecap="round"';
  const garments = {
    tee: `<path ${garment} d="M72 24q28 14 56 0l42 18 20 42-30 13-9-17v122H49V80l-9 17-30-13 20-42z"/><path ${seams} d="M72 24q28 26 56 0"/><image href="${STAR}" x="78" y="62" width="44" height="44"/>`,
    hoodie: `<path ${garment} d="M66 38 42 46q-18 8-22 36L12 186l24 4 14-88v104h100V102l14 88 24-4-8-104q-4-28-22-36l-24-8z"/><path ${garment} d="M66 38q-2-32 34-32t34 32q-14 20-34 20T66 38z"/><path ${seams} d="M66 38q34 34 68 0M92 56l-2 30M108 56l2 30M68 150h64l8 40H60z"/><text x="100" y="128" text-anchor="middle" font-size="26" font-weight="900" fill="url(#mrc-chrome)" font-family="'Hiragino Mincho ProN','Yu Mincho',serif">冥伝</text>`,
    'tee-jp': `<path ${garment} d="M72 24q28 14 56 0l42 18 20 42-30 13-9-17v122H49V80l-9 17-30-13 20-42z"/><path ${seams} d="M72 24q28 26 56 0"/><text x="100" y="110" text-anchor="middle" font-size="34" font-weight="900" fill="url(#mrc-chrome)" font-family="'Hiragino Mincho ProN','Yu Mincho','Noto Serif JP',serif">冥伝</text><text x="100" y="128" text-anchor="middle" font-size="7" font-weight="700" letter-spacing="3" fill="#aeb8c5" font-family="monospace">MAYDEN</text>`,
    pendant: `<path fill="none" stroke="url(#mrc-chrome)" stroke-width="2.4" stroke-dasharray="4 2.5" stroke-linecap="round" d="M40 18q60 120 60 120M160 18q-60 120-60 120"/><circle cx="100" cy="140" r="5" fill="none" stroke="url(#mrc-chrome)" stroke-width="3"/><image href="${STAR}" x="62" y="142" width="76" height="76"/>`,
    tote: `<path fill="none" stroke="url(#mrc-chrome)" stroke-width="7" stroke-linecap="round" d="M72 76q0-56 28-56t28 56"/><path fill="#cfc9bb" stroke="#ffffff70" stroke-width="1.4" d="M38 72h124l8 134H30z"/><image href="${STAR}" x="70" y="104" width="60" height="60"/>`,
  };
  const teeCover = (cover) => `<path fill="#0b0d11" stroke="#ffffff3a" stroke-width="1.4" stroke-linejoin="round" d="M72 24q28 14 56 0l42 18 20 42-30 13-9-17v122H49V80l-9 17-30-13 20-42z"/><path ${seams} d="M72 24q28 26 56 0"/><image href="${cover}" x="63" y="54" width="74" height="74" preserveAspectRatio="xMidYMid slice"/><rect x="63" y="54" width="74" height="74" fill="none" stroke="#0006"/>`;
  const garmentSvg = (type, item = {}) => type === 'tee-cover' ? `<svg class="mrc-garment" viewBox="0 0 200 220" aria-hidden="true">${teeCover(esc(item.cover || ''))}</svg>` : `<svg class="mrc-garment" viewBox="0 0 200 220" aria-hidden="true"><defs><linearGradient id="mrc-cloth" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#252b35"/><stop offset=".55" stop-color="#11151b"/><stop offset="1" stop-color="#1b2029"/></linearGradient><linearGradient id="mrc-chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#aeb8c5"/><stop offset=".55" stop-color="#6f7a88"/><stop offset="1" stop-color="#e8edf2"/></linearGradient></defs>${garments[type] || garments.tee}</svg>`;

  // CD en HTML/CSS: caja con portada + disco que sale y gira
  const cdObject = (p) => `<div class="mrc-cd" role="img" aria-label="${esc(p.name)}: caja de CD con su disco">
      <div class="mrc-disc" aria-hidden="true"><i></i></div>
      <div class="mrc-case"><img src="${esc(p.cover)}" alt="" decoding="async"><span class="mrc-case-glare"></span><span class="mrc-case-spine"></span></div>
    </div>`;

  const objectFor = (p) => {
    const imgs = (p.images || []).filter(Boolean);
    if (imgs.length) {
      const [main, alt] = imgs;
      return `<div class="mrc-photo${alt ? ' has-alt' : ''}"><img src="${esc(main)}" alt="${esc(p.name)}" decoding="async">${alt ? `<img class="mrc-alt" src="${esc(alt)}" alt="" decoding="async">` : ''}</div>`;
    }
    return p.mockup === 'cd' ? cdObject(p) : garmentSvg(p.mockup, p);
  };

  const perSize = (p) => p.link && typeof p.link === 'object';
  const available = (p) => !p.soldOut && (perSize(p) ? Object.values(p.link).some(isUrl) : isUrl(p.link));

  const sizesHtml = (p, open) => {
    const sizes = p.sizes || [];
    if (!sizes.length) return '';
    const selectable = perSize(p) && sizes.length > 1;
    return `<fieldset class="mrc-sizes${selectable ? '' : ' is-static'}"><legend>${selectable ? 'Elige talla' : 'Tallas'}</legend><div>${sizes.map((s) => {
      const ok = !perSize(p) || isUrl(p.link[s]);
      return selectable
        ? `<label><input type="radio" name="talla-${esc(p.id)}" value="${esc(s)}"${ok && open ? '' : ' disabled'}><span>${esc(s)}</span></label>`
        : `<span>${esc(s)}</span>`;
    }).join('')}</div></fieldset>`;
  };

  const buyHtml = (p, open) => {
    const selectable = perSize(p) && (p.sizes || []).length > 1;
    const href = open && !selectable ? p.link : '';
    const state = p.soldOut ? 'Agotado' : 'Próximamente';
    return open
      ? `<a class="mrc-button" href="${esc(href || '#')}" target="_blank" rel="noopener"${href ? '' : ' aria-disabled="true"'} data-merch-buy><span>Comprar</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>`
      : `<span class="mrc-button is-disabled" aria-disabled="true"><span>${state}</span></span>`;
  };

  const lockIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';

  const feature = (p) => {
    const open = available(p);
    const edition = (p.specs || []).find(([k]) => /tirada|disponib/i.test(k));
    return `<article class="mrc-feat${open ? '' : ' is-off'}" data-merch-card="${esc(p.id)}">
      <div class="mrc-box" data-merch-tilt data-merch-toggle role="button" tabindex="0" aria-expanded="false" aria-controls="mrc-panel-${esc(p.id)}" aria-label="${esc(p.name)}: ver ficha y comprar">
        <div class="mrc-box-in">
          ${p.cover ? `<div class="mrc-ambient" style="background-image:url('${esc(p.cover)}')" aria-hidden="true"></div>` : ''}
          <i class="mrc-grid-floor" aria-hidden="true"></i>
          <i class="mrc-corner is-tl" aria-hidden="true"></i><i class="mrc-corner is-tr" aria-hidden="true"></i><i class="mrc-corner is-bl" aria-hidden="true"></i><i class="mrc-corner is-br" aria-hidden="true"></i>
          <span class="mrc-label is-tl">Nº 01 — ${esc((p.specs || [])[0]?.[1] || p.name)}</span>
          <span class="mrc-label is-tr"><img src="${STAR}" alt="" width="14" height="14">MAYDEN</span>
          <span class="mrc-label is-bl">${esc(p.title || p.name)}</span>
          ${edition ? `<span class="mrc-label is-br">${esc(edition[1])}</span>` : ''}
          <div class="mrc-object">${objectFor(p)}</div>
          ${p.gallery?.length ? '<div class="mrc-shot" data-merch-shot aria-hidden="true"><img alt="" decoding="async"></div>' : ''}
          <i class="mrc-floor" aria-hidden="true"></i>
          <i class="mrc-scan" aria-hidden="true"></i>
          <span class="mrc-tap" aria-hidden="true"><i></i><b data-merch-tap>Toca el disco</b></span>
        </div>
      </div>
      <div class="mrc-panel" id="mrc-panel-${esc(p.id)}" hidden>
        <button class="mrc-close" type="button" data-merch-close aria-label="Cerrar ficha">×</button>
        <p class="mrc-kicker"><i class="mrc-led${open ? '' : ' is-off'}" aria-hidden="true"></i>Drop 01 · ${open ? 'Ya disponible' : p.soldOut ? 'Agotado' : 'Próximamente'}</p>
        <h3 class="mrc-title">${esc(p.title || p.name)}</h3>
        ${p.subtitle ? `<p class="mrc-sub">${esc(p.subtitle)}</p>` : ''}
        ${p.description ? `<p class="mrc-desc">${esc(p.description)}</p>` : ''}
        ${p.gallery?.length ? `<div class="mrc-gallery" role="group" aria-label="Fotos del producto"><button type="button" class="is-on" data-merch-view="" aria-pressed="true" aria-label="Ver en 3D"><img src="${esc(p.cover)}" alt="" decoding="async"><b>3D</b></button>${p.gallery.map((g, i) => `<button type="button" data-merch-view="${esc(g)}" aria-pressed="false" aria-label="Foto ${i + 1} de ${p.gallery.length}"><img src="${esc(g.replace(/\.webp$/, '-480.webp'))}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>` : ''}
        ${p.specs?.length ? `<dl class="mrc-specs">${p.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
        ${sizesHtml(p, open)}
        <div class="mrc-checkout">
          <div class="mrc-price-row"><p class="mrc-price">${p.price == null ? '—' : price(p.price)}</p><p class="mrc-price-note">IVA incluido${p.shipping ? `<br>+ ${price(p.shipping)} de envío` : ''}</p></div>
          ${buyHtml(p, open)}
          <p class="mrc-hint" data-merch-hint aria-live="polite"></p>
          <p class="mrc-secure">${lockIcon}<span>Pago seguro con Stripe · Tarjeta, Apple Pay y Google Pay. MAYDEN nunca ve los datos de tu tarjeta.</span></p>
        </div>
      </div>
    </article>`;
  };

  const tile = (item, i, isTeaser) => {
    const open = !isTeaser && available(item);
    return `<article class="mrc-tile${isTeaser ? ' is-teaser' : ''}"${isTeaser ? '' : ` data-merch-card="${esc(item.id)}"`}>
      <div class="mrc-tile-box"><span class="mrc-label is-tl">Nº ${pad(i)}</span>${objectFor(item)}${isTeaser || !open ? `<span class="mrc-soon">${item.soldOut ? 'Agotado' : 'Próximamente'}</span>` : ''}</div>
      <div class="mrc-tile-info"><h4>${esc(item.name)}</h4>${isTeaser ? '<p>En diseño</p>' : `<p class="mrc-tile-price${item.price == null ? ' is-soon' : ''}">${item.price == null ? 'Muy pronto' : price(item.price)}</p>`}</div>
      ${isTeaser || !open ? '' : `${sizesHtml(item, open)}${buyHtml(item, open)}<p class="mrc-hint" data-merch-hint aria-live="polite"></p>`}
    </article>`;
  };

  const [main, ...rest] = MERCH_PRODUCTS;
  if (main) featureEl.innerHTML = feature(main);
  const shelfItems = [...rest.map((p, i) => tile(p, i + 2, false)), ...MERCH_TEASERS.map((t, i) => tile(t, rest.length + i + 2, true))];
  if (shelfItems.length) {
    shelfEl.innerHTML = `<div class="mrc-shelf-head"><h4>Próximamente en la tienda</h4><span class="title-rule" aria-hidden="true"></span></div><div class="mrc-shelf-row">${shelfItems.join('')}</div>`;
  } else shelfEl.remove();

  // Talla → enlace de Stripe de esa talla
  root.addEventListener('change', (event) => {
    const input = event.target.closest('input[type=radio]');
    if (!input) return;
    const el = input.closest('[data-merch-card]');
    const p = MERCH_PRODUCTS.find((x) => x.id === el.dataset.merchCard);
    const btn = el.querySelector('[data-merch-buy]');
    if (!p || !btn) return;
    btn.href = p.link[input.value];
    btn.removeAttribute('aria-disabled');
    el.querySelector('[data-merch-hint]').textContent = `Talla ${input.value} · pago seguro con Stripe`;
  });
  root.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-merch-buy][aria-disabled]');
    if (!btn) return;
    event.preventDefault();
    const card = btn.closest('[data-merch-card]');
    card.querySelector('[data-merch-hint]').textContent = 'Primero elige una talla';
    const sizes = card.querySelector('.mrc-sizes');
    sizes?.classList.remove('is-nudge');
    void card.offsetWidth;
    sizes?.classList.add('is-nudge');
  });

  // Vitrina: el objeto sigue al puntero en 3D
  const box = root.querySelector('[data-merch-tilt]');
  if (box && !reduced && matchMedia('(hover: hover)').matches) {
    box.addEventListener('pointermove', (event) => {
      const r = box.getBoundingClientRect();
      box.style.setProperty('--mx', ((event.clientX - r.left) / r.width).toFixed(3));
      box.style.setProperty('--my', ((event.clientY - r.top) / r.height).toFixed(3));
    });
    box.addEventListener('pointerleave', () => { box.style.removeProperty('--mx'); box.style.removeProperty('--my'); });
  }

  // Ficha: oculta hasta tocar el disco (la vitrina se desliza con FLIP)
  const feat = root.querySelector('.mrc-feat');
  const panel = feat?.querySelector('.mrc-panel');
  const toggle = feat?.querySelector('[data-merch-toggle]');
  const setOpen = (open) => {
    if (!feat || feat.classList.contains('is-open') === open) return;
    const before = toggle.getBoundingClientRect();
    feat.classList.toggle('is-open', open);
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', `${MERCH_PRODUCTS[0].name}: ${open ? 'ocultar ficha' : 'ver ficha y comprar'}`);
    if (!reduced && toggle.animate) {
      const after = toggle.getBoundingClientRect();
      const dx = before.left - after.left, dy = before.top - after.top, sc = before.width / after.width;
      toggle.animate([{ transform: `translate(${dx}px,${dy}px) scale(${sc})`, transformOrigin: 'top left' }, { transform: 'none', transformOrigin: 'top left' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    if (open && matchMedia('(max-width: 980px)').matches) setTimeout(() => panel.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }), reduced ? 0 : 350);
    if (!open) { toggle.focus({ preventScroll: true }); setView(''); }
  };
  // Galería: cambia lo que se ve en la vitrina (3D o foto real)
  const shot = feat?.querySelector('[data-merch-shot]');
  const setView = (src) => {
    if (!shot) return;
    feat.querySelectorAll('[data-merch-view]').forEach((b) => {
      const on = b.dataset.merchView === src;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (src) shot.querySelector('img').src = src;
    feat.classList.toggle('is-photo', !!src);
  };
  feat?.addEventListener('click', (event) => {
    const b = event.target.closest('[data-merch-view]');
    if (b) setView(b.dataset.merchView);
  });
  toggle?.addEventListener('click', () => setOpen(!feat.classList.contains('is-open')));
  toggle?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setOpen(!feat.classList.contains('is-open')); }
  });
  feat?.querySelector('[data-merch-close]')?.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') setOpen(false); });

  // Vuelta desde Stripe (?pedido=ok): aviso de gracias en la sección Merch
  const params = new URLSearchParams(location.search);
  if (params.get('pedido') === 'ok') {
    const note = document.createElement('div');
    note.className = 'mrc-thanks';
    note.setAttribute('role', 'status');
    note.innerHTML = '<img src="' + STAR + '" alt="" width="40" height="40"><div><strong>¡Gracias por tu pedido!</strong><span>Te llegará el recibo por email. Si tienes cualquier duda, escríbeme desde Contacto.</span></div><button type="button" aria-label="Cerrar aviso">×</button>';
    note.querySelector('button').addEventListener('click', () => note.remove());
    root.prepend(note);
    history.replaceState(null, '', location.pathname + '#merch');
    window.dispatchEvent(new PopStateEvent('popstate'));
  }

  // Entrada escalonada
  const items = [root.querySelector('.mrc-box'), ...root.querySelectorAll('.mrc-tile')].filter(Boolean);
  items.forEach((el, i) => el.style.setProperty('--i', i));
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    items.forEach((el) => { el.dataset.reveal = ''; io.observe(el); });
  }
})();
