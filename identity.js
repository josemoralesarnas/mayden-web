// Identidad: carnet holográfico que se inclina, calendario de mayo y entradas al hacer scroll
(() => {
  const root = document.querySelector('[data-idn]');
  if (!root) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Calendario de mayo del año en curso (lunes primero), con el 5 resaltado
  const grid = root.querySelector('[data-idn-cal]');
  if (grid) {
    const year = new Date().getFullYear();
    const offset = (new Date(year, 4, 1).getDay() + 6) % 7;
    let html = '<i></i>'.repeat(offset);
    for (let d = 1; d <= 31; d += 1) html += `<i${d === 5 ? ' class="is-five"' : ''}>${d}</i>`;
    grid.innerHTML = html;
  }

  // Entradas suaves
  const items = root.querySelectorAll('.idn-card-wrap, .idn-intro, .idn-step, .idn-origin-aside, .idn-origin-copy, .idn-quote');
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach((el) => { el.dataset.reveal = ''; io.observe(el); });
  } else {
    items.forEach((el) => el.classList.add('is-in'));
  }

  // Carnet: inclinación y brillo holográfico siguiendo el puntero
  const wrap = root.querySelector('[data-idn-card]');
  const card = wrap?.querySelector('.idn-card');
  if (!card || reduced) return;
  let frame = 0;
  let px = 0;
  let py = 0;
  const apply = () => {
    frame = 0;
    card.style.setProperty('--ry', `${(px * 14).toFixed(2)}deg`);
    card.style.setProperty('--rx', `${(-py * 12).toFixed(2)}deg`);
    card.style.setProperty('--gx', px.toFixed(3));
    card.style.setProperty('--gy', py.toFixed(3));
  };
  const onMove = (event) => {
    const r = wrap.getBoundingClientRect();
    px = Math.max(-1, Math.min(1, ((event.clientX - r.left) / r.width) * 2 - 1));
    py = Math.max(-1, Math.min(1, ((event.clientY - r.top) / r.height) * 2 - 1));
    card.classList.add('is-tracking');
    if (!frame) frame = requestAnimationFrame(apply);
  };
  const reset = () => {
    card.classList.remove('is-tracking');
    px = 0; py = 0;
    if (!frame) frame = requestAnimationFrame(apply);
  };
  wrap.addEventListener('pointermove', onMove);
  wrap.addEventListener('pointerleave', reset);
  wrap.addEventListener('pointerup', (event) => { if (event.pointerType !== 'mouse') reset(); });
  wrap.addEventListener('pointercancel', reset);
})();
