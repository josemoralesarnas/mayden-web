// Producción: reloj del DAW sincronizado con el cabezal y faders que se pueden mover
(() => {
  const studio = document.querySelector('[data-studio]');
  if (!studio) return;
  const view = studio.closest('.site-view');
  const time = studio.querySelector('[data-studio-time]');
  const bar = studio.querySelector('[data-studio-bar]');
  const LOOP = 16; // segundos: igual que la animación del cabezal (8 compases a 120 BPM)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let start = 0;
  let timer = 0;
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const tick = () => {
    const t = ((performance.now() - start) / 1000) % LOOP;
    const beats = t * 2; // 120 BPM
    time.textContent = `00:${pad(Math.floor(t))}:${pad(Math.floor((t % 1) * 30))}`;
    bar.textContent = `${pad(Math.floor(beats / 4) + 1, 3)}.${Math.floor(beats % 4) + 1}.${Math.floor((beats % 1) * 4) + 1}`;
  };
  const sync = () => {
    const on = !view.hidden && !document.hidden && !reduced;
    if (on && !timer) {
      const head = studio.querySelector('.daw-playhead');
      head.style.animation = 'none';
      void head.offsetWidth;
      head.style.animation = '';
      start = performance.now();
      tick();
      timer = setInterval(tick, 100);
    } else if (!on && timer) {
      clearInterval(timer);
      timer = 0;
    }
  };
  new MutationObserver(sync).observe(view, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', sync);
  sync();

  studio.querySelectorAll('.fader').forEach((fader) => {
    const strip = fader.closest('.strip');
    const move = (event) => {
      const rect = fader.getBoundingClientRect();
      const cap = 26;
      const f = Math.min(1, Math.max(0, (event.clientY - rect.top - cap / 2) / (rect.height - cap)));
      strip.style.setProperty('--f', f.toFixed(3));
    };
    fader.addEventListener('pointerdown', (event) => {
      fader.setPointerCapture(event.pointerId);
      fader.classList.add('is-dragging');
      move(event);
    });
    fader.addEventListener('pointermove', (event) => { if (fader.hasPointerCapture(event.pointerId)) move(event); });
    const end = () => fader.classList.remove('is-dragging');
    fader.addEventListener('pointerup', end);
    fader.addEventListener('pointercancel', end);
  });
})();

// Artistas: tarjetas ID que se inclinan con el puntero (como el carnet de Identidad) y fallback de foto
(() => {
  const root = document.querySelector('[data-studio-artists]');
  if (!root) return;
  root.querySelectorAll('.sa-photo img').forEach((img) => {
    const miss = () => img.parentElement.classList.add('is-missing');
    if (img.complete && !img.naturalWidth) miss();
    img.addEventListener('error', miss);
  });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return;
  root.querySelectorAll('.sa-id').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const r = card.getBoundingClientRect();
      const px = (event.clientX - r.left) / r.width - 0.5;
      const py = (event.clientY - r.top) / r.height - 0.5;
      card.classList.add('is-tracking');
      card.style.setProperty('--ry', `${(px * 16).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${(-py * 12).toFixed(2)}deg`);
      card.style.setProperty('--gx', (px * 2).toFixed(3));
      card.style.setProperty('--gy', (py * 2).toFixed(3));
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-tracking');
      ['--rx', '--ry', '--gx', '--gy'].forEach((v) => card.style.removeProperty(v));
    });
  });
})();
