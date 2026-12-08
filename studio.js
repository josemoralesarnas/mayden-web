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

// ROSTER: carrusel de tarjetas ID; elegir artista o tema carga la sesión en el DAW y lo pone en el monitor B
(() => {
  const roster = document.querySelector('[data-roster]');
  if (!roster) return;
  const studio = roster.closest('[data-studio]');
  const cards = [...roster.querySelectorAll('[data-roster-card]')];
  const tabs = [...roster.querySelectorAll('[data-roster-tab]')];
  const $ = (sel) => roster.querySelector(sel);
  const nameEl = $('[data-roster-name]');
  const list = $('[data-roster-tracks]');
  const status = $('[data-roster-status]');
  const daw = {
    file: studio.querySelector('[data-daw-file]'),
    kicker: studio.querySelector('[data-daw-kicker]'),
    title: studio.querySelector('[data-daw-title]'),
    text: studio.querySelector('[data-daw-text]'),
    link: studio.querySelector('[data-daw-link]'),
    label: studio.querySelector('[data-daw-link-label]'),
  };
  const monitor = {
    frame: studio.querySelector('[data-monitor-frame]'),
    label: studio.querySelector('[data-monitor-label]'),
  };
  const defaults = {
    file: daw.file.textContent, kicker: daw.kicker.textContent, title: daw.title.textContent,
    text: daw.text.textContent, href: daw.link.href, label: daw.label.textContent,
    src: monitor.frame.src, mlabel: monitor.label.textContent,
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const n = cards.length;
  let current = 0;
  let readTimer = 0;
  const pad = (v) => String(v).padStart(2, '0');
  const flash = (el) => { el.classList.remove('is-loading'); void el.offsetWidth; el.classList.add('is-loading'); };

  cards.forEach((card) => {
    const img = card.querySelector('.sa-photo img');
    const miss = () => img.parentElement.classList.add('is-missing');
    if (img.complete && !img.naturalWidth) miss();
    img.addEventListener('error', miss);
  });

  const play = (card, track) => {
    const name = card.dataset.name;
    const artistUrl = `https://open.spotify.com/artist/${card.dataset.artist}`;
    monitor.frame.src = track
      ? `https://open.spotify.com/embed/track/${track.id}?utm_source=generator&theme=0`
      : `https://open.spotify.com/embed/artist/${card.dataset.artist}?utm_source=generator&theme=0`;
    monitor.frame.title = track ? `${track.title} — ${name} en Spotify` : `${name} en Spotify`;
    monitor.label.textContent = `MONITOR B · ${(track ? track.title : name).toUpperCase()}`;
    daw.file.textContent = `MAYDEN PRODS — ${card.dataset.slug}${track ? '_' + track.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') : ''}.session`;
    daw.kicker.textContent = `ROSTER · Nº ${pad(cards.indexOf(card) + 1)}`;
    daw.title.textContent = name;
    daw.text.textContent = track ? `Sesión abierta: ${track.title}. Producido por MAYDEN.` : `Producción: ${JSON.parse(card.dataset.tracks).map((t) => t.title).join(' · ')}.`;
    daw.link.href = artistUrl;
    daw.label.textContent = 'ABRIR ARTISTA';
    studio.querySelectorAll('.studio-screen').forEach(flash);
    roster.classList.remove('is-loaded');
    roster.classList.add('is-reading');
    card.classList.remove('is-reading'); void card.offsetWidth; card.classList.add('is-reading');
    status.textContent = 'LEYENDO TARJETA…';
    clearTimeout(readTimer);
    readTimer = setTimeout(() => {
      roster.classList.replace('is-reading', 'is-loaded');
      status.textContent = `SESIÓN CARGADA · ${(track ? track.title : name).toUpperCase()}`;
    }, reduced ? 0 : 700);
    list.querySelectorAll('.roster-track').forEach((b) => b.classList.toggle('is-on', !!track && b.dataset.track === track.id));
  };

  const render = (index) => {
    current = (index + n) % n;
    cards.forEach((card, i) => {
      let pos = i - current;
      if (pos > n / 2) pos -= n;
      if (pos < -n / 2) pos += n;
      card.dataset.pos = String(Math.max(-1, Math.min(1, pos)));
      card.setAttribute('aria-hidden', pos === 0 ? 'false' : 'true');
    });
    tabs.forEach((t, i) => t.setAttribute('aria-selected', String(i === current)));
    const card = cards[current];
    nameEl.textContent = card.dataset.name;
    nameEl.classList.remove('is-swapping'); void nameEl.offsetWidth; nameEl.classList.add('is-swapping');
    $('[data-roster-index]').textContent = `Nº ${pad(current + 1)} / ${pad(n)}`;
    $('[data-roster-profile]').href = `https://open.spotify.com/artist/${card.dataset.artist}`;
    list.innerHTML = '';
    JSON.parse(card.dataset.tracks).forEach((track, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'roster-track';
      b.dataset.track = track.id;
      b.innerHTML = `<span class="roster-track-play" aria-hidden="true"></span><span><small>TEMA ${pad(i + 1)} · ${track.note}</small><b></b></span><span class="roster-track-eq" aria-hidden="true"><i></i><i></i><i></i></span>`;
      b.querySelector('b').textContent = track.title;
      b.setAttribute('aria-label', `Escuchar ${track.title} en el monitor B`);
      b.addEventListener('click', () => play(card, track));
      li.append(b);
      list.append(li);
    });
  };

  const select = (index) => { render(index); play(cards[current]); };
  cards.forEach((card, i) => card.addEventListener('click', () => { if (i !== current) select(i); }));
  tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)));
  $('[data-roster-prev]').addEventListener('click', () => select(current - 1));
  $('[data-roster-next]').addEventListener('click', () => select(current + 1));
  roster.addEventListener('keydown', (e) => {
    if (e.target.closest('input,textarea')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); select(current - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); select(current + 1); }
  });
  $('[data-roster-all]').addEventListener('click', () => {
    monitor.frame.src = defaults.src;
    monitor.frame.title = 'Playlist de producción de MAYDEN en Spotify';
    monitor.label.textContent = defaults.mlabel;
    daw.file.textContent = defaults.file; daw.kicker.textContent = defaults.kicker; daw.title.textContent = defaults.title;
    daw.text.textContent = defaults.text; daw.link.href = defaults.href; daw.label.textContent = defaults.label;
    studio.querySelectorAll('.studio-screen').forEach(flash);
    roster.classList.remove('is-reading', 'is-loaded');
    status.textContent = 'PLAYLIST COMPLETA · MONITOR B';
    list.querySelectorAll('.roster-track').forEach((b) => b.classList.remove('is-on'));
  });

  // Deslizar en móvil
  const stage = $('[data-roster-stage]');
  let sx = null;
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') sx = e.clientX; });
  stage.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) select(current + (dx < 0 ? 1 : -1));
  });

  // Inclinación holográfica de la tarjeta del frente
  if (!reduced && matchMedia('(hover: hover)').matches) {
    cards.forEach((card) => {
      const id = card.querySelector('.sa-id');
      card.addEventListener('pointermove', (e) => {
        if (card.dataset.pos !== '0') return;
        const r = id.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        id.classList.add('is-tracking');
        id.style.setProperty('--ry', `${(px * 16).toFixed(2)}deg`);
        id.style.setProperty('--rx', `${(-py * 12).toFixed(2)}deg`);
        id.style.setProperty('--gx', (px * 2).toFixed(3));
        id.style.setProperty('--gy', (py * 2).toFixed(3));
      });
      card.addEventListener('pointerleave', () => {
        id.classList.remove('is-tracking');
        ['--rx', '--ry', '--gx', '--gy'].forEach((v) => id.style.removeProperty(v));
      });
    });
  }

  render(0);
})();
