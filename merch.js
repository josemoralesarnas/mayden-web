// Merch: escaparate MAYDEN.STORE. Los pagos van por Stripe Payment Links (sin backend)
//
// ── CÓMO AÑADIR O EDITAR PRODUCTOS ─────────────────────────────────────────
// Edita solo la lista PRODUCTS de abajo. Cada producto:
//   name     Nombre visible.
//   price    Precio en euros (número). Debe coincidir con el de Stripe.
//   images   Fotos en assets/merch/ (la 1.ª es la principal; la 2.ª aparece al pasar el ratón).
//            Vacío [] = se dibuja una silueta (mockup: 'cd' | 'tee' | 'hoodie' | 'tote'; para 'cd', cover = portada).
//   sizes    Tallas, p. ej. ['S','M','L','XL']. Vacío [] = talla única.
//   link     Enlace de pago de Stripe (https://buy.stripe.com/...).
//            · Un solo enlace (texto): la talla se elige en el pago de Stripe
//              (añade en el enlace un campo personalizado desplegable «Talla»).
//            · Un enlace por talla: { S: 'https://buy.stripe.com/…', M: '…' }.
//            · Vacío '' = botón «Próximamente».
//   soldOut  true = muestra «Agotado».
//   sample   true = producto de ejemplo (lleva la etiqueta «Ejemplo»). Quítalo en los reales.
// ───────────────────────────────────────────────────────────────────────────
const MERCH_PRODUCTS = [
  {
    id: 'cd-yokai',
    name: 'YōKAI · CD',
    description: 'El álbum YōKAI (2024) en CD. Envío por Correos a toda España.',
    price: 7,
    images: [],
    mockup: 'cd',
    cover: 'assets/web/Yokai - cover.webp',
    sizes: [],
    link: '',
  },
];

(() => {
  const root = document.querySelector('[data-merch]');
  if (!root) return;
  const grid = root.querySelector('[data-merch-grid]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STAR = 'assets/logos/mayden-star.png';

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const price = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
  const isUrl = (u) => typeof u === 'string' && /^https:\/\//.test(u);

  // Siluetas de ejemplo mientras no haya fotos
  const garment = 'fill="url(#mrc-cloth)" stroke="#ffffff3a" stroke-width="1.4" stroke-linejoin="round"';
  const seams = 'fill="none" stroke="#ffffff22" stroke-width="1.2" stroke-linecap="round"';
  const mockups = {
    tee: `<path ${garment} d="M72 24q28 14 56 0l42 18 20 42-30 13-9-17v122H49V80l-9 17-30-13 20-42z"/><path ${seams} d="M72 24q28 26 56 0M49 80v-2M151 80v-2"/><image href="${STAR}" x="78" y="62" width="44" height="44"/>`,
    hoodie: `<path ${garment} d="M66 38 42 46q-18 8-22 36L12 186l24 4 14-88v104h100V102l14 88 24-4-8-104q-4-28-22-36l-24-8z"/><path ${garment} d="M66 38q-2-32 34-32t34 32q-14 20-34 20T66 38z"/><path ${seams} d="M66 38q34 34 68 0M92 56l-2 30M108 56l2 30M68 150h64l8 40H60z"/><text x="100" y="128" text-anchor="middle" font-size="26" font-weight="900" fill="url(#mrc-chrome)" font-family="'Hiragino Mincho ProN','Yu Mincho',serif">冥伝</text>`,
    tote: `<path fill="none" stroke="url(#mrc-chrome)" stroke-width="7" stroke-linecap="round" d="M72 76q0-56 28-56t28 56"/><path fill="#d8d2c4" stroke="#ffffff70" stroke-width="1.4" d="M38 72h124l8 134H30z"/><path ${seams} stroke="#0002" d="M38 84h124"/><image href="${STAR}" x="70" y="104" width="60" height="60"/>`,
  };
  const cdSvg = (cover) => `<svg class="mrc-mockup mrc-cd" viewBox="0 0 220 200" role="img" aria-label="CD con su caja"><defs><radialGradient id="mrc-disc" cx=".5" cy=".5" r=".5"><stop offset=".16" stop-color="#0b0e13"/><stop offset=".17" stop-color="#dfe5ec"/><stop offset=".3" stop-color="#9aa5b2"/><stop offset=".55" stop-color="#f4f7fa"/><stop offset=".75" stop-color="#b9c3ce"/><stop offset=".97" stop-color="#e8edf2"/><stop offset="1" stop-color="#6f7a88"/></radialGradient><linearGradient id="mrc-holo" x1="0" y1="0" x2="1" y2="1"><stop offset=".2" stop-color="#d9f7ff" stop-opacity="0"/><stop offset=".45" stop-color="#f1dcff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff3d1" stop-opacity=".45"/><stop offset=".8" stop-color="#d9f7ff" stop-opacity="0"/></linearGradient><linearGradient id="mrc-glare" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".35" stop-color="#fff" stop-opacity=".03"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="mrc-case"><rect x="14" y="22" width="150" height="150" rx="3"/></clipPath></defs><g class="mrc-cd-disc"><circle cx="128" cy="97" r="70" fill="url(#mrc-disc)"/><circle cx="128" cy="97" r="70" fill="url(#mrc-holo)"/><circle cx="128" cy="97" r="11" fill="#090c11" stroke="#ffffff55"/></g><rect x="10" y="18" width="158" height="158" rx="5" fill="#0d1118" stroke="#ffffff66" stroke-width="1.4"/><image href="${cover}" x="14" y="22" width="150" height="150" preserveAspectRatio="xMidYMid slice" clip-path="url(#mrc-case)"/><rect x="14" y="22" width="150" height="150" fill="url(#mrc-glare)"/><rect x="10" y="18" width="10" height="158" rx="3" fill="#ffffff1c"/></svg>`;
  const mockupSvg = (type, p = {}) => type === 'cd' ? cdSvg(esc(p.cover || '')) : `<svg class="mrc-mockup" viewBox="0 0 200 220" role="img" aria-label="Diseño de ejemplo"><defs><linearGradient id="mrc-cloth" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#252b35"/><stop offset=".55" stop-color="#11151b"/><stop offset="1" stop-color="#1b2029"/></linearGradient><linearGradient id="mrc-chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#aeb8c5"/><stop offset=".55" stop-color="#6f7a88"/><stop offset="1" stop-color="#e8edf2"/></linearGradient></defs>${mockups[type] || mockups.tee}</svg>`;

  const media = (p) => {
    const imgs = (p.images || []).filter(Boolean);
    if (!imgs.length) return `<div class="mrc-media is-mockup">${mockupSvg(p.mockup, p)}</div>`;
    const [main, alt] = imgs;
    return `<div class="mrc-media${alt ? ' has-alt' : ''}"><img src="${esc(main)}" alt="${esc(p.name)}" loading="lazy" decoding="async">${alt ? `<img class="mrc-alt" src="${esc(alt)}" alt="" loading="lazy" decoding="async">` : ''}</div>`;
  };

  const perSize = (p) => p.link && typeof p.link === 'object';
  const available = (p) => !p.soldOut && (perSize(p) ? Object.values(p.link).some(isUrl) : isUrl(p.link));

  const card = (p, i) => {
    const sizes = p.sizes || [];
    const selectable = perSize(p) && sizes.length > 1;
    const open = available(p);
    const state = p.soldOut ? 'Agotado' : open ? '' : 'Próximamente';
    const sizeList = sizes.length
      ? `<fieldset class="mrc-sizes${selectable ? '' : ' is-static'}"><legend>${selectable ? 'Elige talla' : 'Tallas'}</legend><div>${sizes.map((s) => {
          const ok = !perSize(p) || isUrl(p.link[s]);
          return selectable
            ? `<label><input type="radio" name="talla-${esc(p.id)}" value="${esc(s)}"${ok && open ? '' : ' disabled'}><span>${esc(s)}</span></label>`
            : `<span>${esc(s)}</span>`;
        }).join('')}</div></fieldset>`
      : '<p class="mrc-one">Talla única</p>';
    const hint = open && !selectable && sizes.length > 1 ? 'Eliges la talla en el pago' : open && selectable ? 'Elige una talla para comprar' : '';
    const buyHref = open && !selectable ? p.link : '';
    return `<article class="mrc-card${open ? '' : ' is-off'}" data-merch-card="${esc(p.id)}" style="--i:${i}">
      <div class="mrc-frame">
        <div class="mrc-stage">
          <span class="mrc-tag">MAYDEN.STORE // ${String(i + 1).padStart(3, '0')}</span>
          ${p.sample ? '<span class="mrc-sample">Ejemplo</span>' : ''}
          ${media(p)}
          <i class="mrc-sheen" aria-hidden="true"></i>
        </div>
        <div class="mrc-info">
          <div class="mrc-head"><h3>${esc(p.name)}</h3><p class="mrc-price">${price(p.price)}</p></div>
          ${p.description ? `<p class="mrc-desc">${esc(p.description)}</p>` : ''}
          ${sizeList}
          <div class="mrc-buy">
            ${open
              ? `<a class="mrc-button" href="${esc(buyHref || '#')}" target="_blank" rel="noopener"${buyHref ? '' : ' aria-disabled="true"'} data-merch-buy><span>Comprar</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a>`
              : `<span class="mrc-button is-disabled" aria-disabled="true"><span>${state}</span></span>`}
            <p class="mrc-hint" data-merch-hint aria-live="polite">${hint}</p>
          </div>
        </div>
      </div>
    </article>`;
  };

  grid.innerHTML = MERCH_PRODUCTS.map(card).join('');

  // Talla → enlace de Stripe de esa talla
  grid.addEventListener('change', (event) => {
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
  grid.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-merch-buy][aria-disabled]');
    if (!btn) return;
    event.preventDefault();
    const card = btn.closest('[data-merch-card]');
    const hint = card.querySelector('[data-merch-hint]');
    hint.textContent = 'Primero elige una talla';
    card.querySelector('.mrc-sizes')?.classList.remove('is-nudge');
    void card.offsetWidth;
    card.querySelector('.mrc-sizes')?.classList.add('is-nudge');
  });

  // Inclinación suave del escaparate con el puntero
  if (!reduced && matchMedia('(hover: hover)').matches) {
    grid.addEventListener('pointermove', (event) => {
      const stage = event.target.closest('.mrc-stage');
      if (!stage) return;
      const r = stage.getBoundingClientRect();
      stage.style.setProperty('--mx', ((event.clientX - r.left) / r.width).toFixed(3));
      stage.style.setProperty('--my', ((event.clientY - r.top) / r.height).toFixed(3));
    });
    grid.addEventListener('pointerout', (event) => {
      const stage = event.target.closest('.mrc-stage');
      if (stage && !stage.contains(event.relatedTarget)) { stage.style.removeProperty('--mx'); stage.style.removeProperty('--my'); }
    });
  }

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
  const items = [root.querySelector('.mrc-intro'), ...grid.children, root.querySelector('.mrc-trust')].filter(Boolean);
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
