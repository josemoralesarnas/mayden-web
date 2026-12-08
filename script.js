const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');

toggle.addEventListener('click', () => {
  const expanded = toggle.getAttribute('aria-expanded') === 'true';
  toggle.setAttribute('aria-expanded', String(!expanded));
  toggle.setAttribute('aria-label', expanded ? 'Abrir menú' : 'Cerrar menú');
  nav.classList.toggle('open', !expanded);
});

nav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú');
    nav.classList.remove('open');
  });
});

// Vistas independientes con una transición corta entre páginas.
const routeViews = [...document.querySelectorAll('.site-view')];
const routeLinks = [...document.querySelectorAll('a[href^="#"]')];
let routeTimer = null;
let routePoint = null;
const setRoute = (route, { push = true, instant = false } = {}) => {
  const nextView = routeViews.find((view) => view.dataset.route === route);
  if (!nextView) return;
  const currentView = routeViews.find((view) => !view.hidden);
  if (currentView === nextView) {
    if (push && location.hash !== `#${route}`) history.pushState({ route }, '', `#${route}`);
    return;
  }
  const commit = () => {
    routeViews.forEach((view) => {
      const active = view === nextView;
      view.hidden = !active;
      view.classList.toggle('is-active', active);
    });
    nav.querySelectorAll('a[href^="#"]').forEach((link) => {
      const active = link.getAttribute('href') === `#${route}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (push) history.pushState({ route }, '', `#${route}`);
  };
  // Transición moderna: la página nueva se revela en círculo desde donde se ha pulsado, con un
  // destello cromado, mientras la anterior se aleja y se desenfoca. Usa View Transitions si existe.
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (instant || reduced) { commit(); return; }
  // Escena temática según el destino (transitions.js): disco, DAW, carnet, TV, tienda o chat.
  if (window.maydenRouteFX?.(route, commit)) { routePoint = null; return; }
  const x = routePoint?.x ?? window.innerWidth / 2;
  const y = routePoint?.y ?? 48;
  routePoint = null;
  root.style.setProperty('--route-x', `${Math.round(x)}px`);
  root.style.setProperty('--route-y', `${Math.round(y)}px`);
  root.style.setProperty('--route-r', `${Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))) + 160}px`);
  root.dataset.routeDir = routeViews.indexOf(nextView) >= routeViews.indexOf(currentView) ? 'forward' : 'back';
  if (document.startViewTransition) {
    root.classList.add('route-vt');
    const transition = document.startViewTransition(commit);
    transition.finished.finally(() => root.classList.remove('route-vt'));
    return;
  }
  commit();
  clearTimeout(routeTimer);
  nextView.classList.remove('route-enter');
  void nextView.offsetWidth;
  nextView.classList.add('route-enter');
  routeTimer = setTimeout(() => nextView.classList.remove('route-enter'), 950);
};
routeLinks.forEach((link) => link.addEventListener('click', (event) => {
  const route = link.getAttribute('href')?.slice(1);
  if (!route || !routeViews.some((view) => view.dataset.route === route)) return;
  event.preventDefault();
  if (event.clientX || event.clientY) routePoint = { x: event.clientX, y: event.clientY };
  else { const r = link.getBoundingClientRect(); routePoint = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  setRoute(route);
}));
window.addEventListener('popstate', () => setRoute(location.hash.slice(1) || 'inicio', { push: false }));
setRoute(location.hash.slice(1) || 'inicio', { push: false, instant: true });

// Portada: carrusel principal de todos los lanzamientos.
const projectTitle = document.querySelector('[data-project-title]');
const projectCover = document.querySelector('[data-project-cover]');
const projectPlayingIndicators = [...document.querySelectorAll('[data-project-playing]')];
const projectListen = document.querySelector('[data-project-listen]');
const projectLink = document.querySelector('[data-project-link]');
const projectHero = document.querySelector('#inicio');
const infoTitle = document.querySelector('[data-info-title]');
const infoTitleLine = infoTitle?.closest('.project-info-title-line');
const titleMeasureContext = document.createElement('canvas').getContext('2d');
const fitProjectInfoTitle = () => {
  if (!infoTitle || !infoTitleLine || !titleMeasureContext) return;
  const maxSize = Math.min(58, Math.max(32, window.innerWidth * 0.04));
  const availableWidth = Math.max(80, infoTitleLine.clientWidth - 40);
  const fontFamily = getComputedStyle(infoTitle).fontFamily;
  titleMeasureContext.font = `900 ${maxSize}px ${fontFamily}`;
  const textWidth = titleMeasureContext.measureText(infoTitle.textContent || '').width;
  const fitSize = textWidth ? maxSize * Math.min(1, availableWidth / textWidth) : maxSize;
  infoTitle.style.setProperty('--project-title-size', `${Math.max(16, fitSize).toFixed(1)}px`);
};
const projectPreviewFiles = new Map([
  ['plegaria', 'plegaria.mp3'],
  ['no-te-voy-a-olvidar', 'no te voy a olvidar.mp3'],
  ['bestof2000-mp3', 'bestof2000.mp3'],
  ['bestof2000-mp3-sped-up', 'bestof2000-spedup.mp3'],
  ['daito', 'daito.mp3'],
  ['kamikaze', 'kamikaze.mp3'],
  ['lilith', 'lilith.mp3'],
  ['piro', 'piro.mp3'],
  ['f-kin-friendzone', 'fkin friendzone.mp3'],
  ['yokai', 'yokai.mp3']
]);
const projectAudio = new Audio();
projectAudio.preload = 'none';
// Música de fondo: ~10 % de volumen. iOS ignora audio.volume, así que además
// se pasa por un GainNode de Web Audio (creado con el primer click del usuario).
const PROJECT_AUDIO_VOLUME = 0.1;
projectAudio.volume = PROJECT_AUDIO_VOLUME;
let projectAudioGain = null;
const ensureProjectAudioGain = () => {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try {
    if (!projectAudioGain) {
      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(projectAudio);
      projectAudioGain = ctx.createGain();
      source.connect(projectAudioGain).connect(ctx.destination);
      projectAudio.volume = 1;
      projectAudioGain.gain.value = PROJECT_AUDIO_VOLUME;
    }
    if (projectAudioGain.context.state === 'suspended') projectAudioGain.context.resume().catch(() => {});
  } catch (error) {
    projectAudio.volume = PROJECT_AUDIO_VOLUME;
  }
};
let projectSettleTimer = 0;
const clearProjectSpinState = () => {
  window.clearTimeout(projectSettleTimer);
  projectSettleTimer = 0;
  projectLink?.classList.remove('is-audio-playing', 'is-audio-settling');
  projectLink?.querySelector('.project-disc-rotor')?.style.removeProperty('--settle-angle');
  projectPlayingIndicators.forEach((indicator) => { indicator.hidden = true; });
};
const stopProjectPreview = () => {
  clearProjectSpinState();
  projectAudio.pause();
  projectAudio.removeAttribute('src');
  projectAudio.load();
};
projectAudio.addEventListener('play', () => {
  clearProjectSpinState();
  projectLink?.classList.add('is-audio-playing');
  projectPlayingIndicators.forEach((indicator) => { indicator.hidden = false; });
});
projectAudio.addEventListener('ended', () => {
  const rotor = projectLink?.querySelector('.project-disc-rotor');
  if (!rotor) return;
  const matrix = getComputedStyle(rotor).transform.match(/^matrix\(([^)]+)\)$/);
  const values = matrix?.[1].split(',').map(Number);
  const angle = values?.length >= 2 ? Math.atan2(values[1], values[0]) * (180 / Math.PI) : 0;
  rotor.style.setProperty('--settle-angle', `${angle.toFixed(2)}deg`);
  projectLink?.classList.remove('is-audio-playing');
  projectLink?.classList.add('is-audio-settling');
  projectPlayingIndicators.forEach((indicator) => { indicator.hidden = true; });
  projectSettleTimer = window.setTimeout(() => {
    projectLink?.classList.remove('is-audio-settling');
    rotor.style.removeProperty('--settle-angle');
    projectSettleTimer = 0;
  }, 2550);
});
const playProjectPreview = (project) => {
  const previewFile = projectPreviewFiles.get(project.previewKey);
  if (!previewFile) return;
  stopProjectPreview();
  ensureProjectAudioGain();
  projectAudio.src = `assets/previews/${encodeURIComponent(previewFile)}`;
  projectAudio.play().catch(() => {});
};
const previewKeyForTitle = (title) => title.toLocaleLowerCase('es')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');
// Fechas de salida exactas (Spotify, Deezer y Apple Music; MADNESS confirmada por Mayden).
const RELEASE_DATES = {
  'PLEGARIA': '2026-10-30',
  'NO TE VOY A OLVIDAR': '2026-05-22',
  'YŌKAI': '2024-08-09',
  'DAITŌ': '2024-08-02',
  'KAMIKAZE': '2024-07-26',
  'BESTOF2000.MP3 — SPED UP': '2024-05-03',
  'LILITH': '2023-12-15',
  'BESTOF2000.MP3': '2023-11-10',
  'PIRO': '2023-04-14',
  "F**KIN' FRIENDZONE": '2023-02-17',
  'DRAMA': '2022-10-14',
  'ATENAS': '2022-08-12',
  'DE NADIE MÁS': '2022-06-28',
  'TENEMOS QUE QUEDAR': '2022-06-06',
  'I WANT A HIPPOPOTAMUS FOR CHRISTMAS': '2021-12-24',
  'LCA': '2021-11-12',
  'ALWAYS (4EVER & EVER)': '2021-10-08',
  'SALIR': '2021-05-24',
  'HATE ME NOW': '2021-05-07',
  'MADNESS': '2021-01-08',
  'FRIDA KAHLO (ESPAÑOL)': '2020-07-06',
  'FRIDA KAHLO': '2020-04-10'
};
const projectEntries = [
  ...[...document.querySelectorAll('#single-carousel .single')].map((card) => ({
    title: card.querySelector('.single-title')?.textContent.trim() || '',
    image: card.querySelector('.single-cover')?.getAttribute('src') || '',
    href: card.querySelector('.single-art-link')?.getAttribute('href') || '#',
    links: { ...card.querySelector('.single-art-link')?.dataset },
    note: card.querySelector('.single-note')?.textContent.trim() || '',
    year: Number(card.querySelector('.single-note')?.textContent.match(/20\d{2}/)?.[0] || 0),
    kind: 'SINGLE',
    previewKey: previewKeyForTitle(card.querySelector('.single-title')?.textContent.trim() || '')
  })),
  ...[...document.querySelectorAll('#album-carousel .album-tile')].map((card) => ({
    title: card.querySelector('h3')?.textContent.trim() || '',
    image: card.querySelector('img')?.getAttribute('src') || '',
    href: card.querySelector('.album-tile-hitarea')?.getAttribute('href') || '#',
    links: { ...card.querySelector('.album-tile-hitarea')?.dataset },
    note: card.querySelector('.album-tile-info span')?.textContent.trim() || '',
    year: Number(card.querySelector('.album-tile-info span')?.textContent.match(/20\d{2}/)?.[0] || 0),
    kind: 'ÁLBUM',
    previewKey: previewKeyForTitle(card.querySelector('h3')?.textContent.trim() || '')
  }))
].map((entry) => ({ ...entry, thumb: entry.image, image: entry.image.replace(/-480\.webp$/, '.webp') }))
 .filter((entry) => entry.title && entry.image && entry.href !== '#')
 .map((entry, htmlOrder) => ({ ...entry, htmlOrder }))
 .sort((a, b) => {
   // Orden cronológico, del más reciente (izquierda) al más antiguo (derecha). Con fecha exacta
   // conocida se usa; si no, el año de la web y, dentro del año, el orden en que aparece en la web.
   const key = (e) => RELEASE_DATES[e.title.toLocaleUpperCase('es')] || `${e.year || 0}-00-00`;
   return key(b).localeCompare(key(a)) || a.htmlOrder - b.htmlOrder;
 });
let activeProject = 0;
// Pila de discos: un disco real por proyecto, colocado según su distancia al seleccionado. Al cambiar,
// cada disco se desliza a su nuevo sitio con una transición CSS (sin cambiar portadas), así se ve que
// hay muchos discos y el movimiento es continuo. El seleccionado lo pinta el disco grande central.
const discTrack = { el: null, items: [] };
const TRACK_X = [0, 0.37, 0.56, 0.69, 0.78, 0.84, 0.88];
const TRACK_S = [1, 0.8, 0.65, 0.53, 0.44, 0.37, 0.31];
const updateDiscTrack = () => {
  const stage = document.querySelector('.project-disc-stage');
  if (!stage || !projectEntries.length) return;
  if (!discTrack.el) {
    discTrack.el = document.createElement('div');
    discTrack.el.className = 'disc-track';
    discTrack.items = projectEntries.map((entry, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'track-disc';
      // Cada disco de la pila flota a su ritmo (duración y fase distintas), para que no se vean quietos.
      item.style.setProperty('--float-dur', `${(5.2 + (i * 0.73) % 2.4).toFixed(2)}s`);
      item.style.setProperty('--float-delay', `${(-(i * 1.37) % 6).toFixed(2)}s`);
      item.setAttribute('aria-label', entry.title);
      item.innerHTML = `<img alt="" src="${entry.thumb || entry.image}" width="480" height="480" decoding="async" loading="lazy"><span class="track-disc-hole" aria-hidden="true"></span>`;
      item.addEventListener('click', () => renderProject(i, i - activeProject));
      discTrack.el.append(item);
      return item;
    });
    stage.prepend(discTrack.el);
  }
  discTrack.items.forEach((item, i) => {
    const k = i - activeProject;
    const n = Math.min(Math.abs(k), TRACK_X.length - 1);
    const sign = Math.sign(k);
    const hidden = k === 0 || Math.abs(k) >= TRACK_X.length;
    item.style.setProperty('--tx', `${(sign * TRACK_X[n] / 0.6 * 100).toFixed(2)}%`);
    item.style.setProperty('--ts', TRACK_S[n]);
    item.style.setProperty('--tr', `${sign * -24}deg`);
    item.style.setProperty('--tb', (1 - 0.12 * n).toFixed(2));
    item.style.zIndex = String(20 - Math.abs(k));
    // El disco que sale del centro (o entra en él) cambia de sitio con el disco principal: se
    // enciende/apaga al instante para que no haya un fundido fantasma; solo los extremos se funden.
    const wasCurrent = item.classList.contains('is-current');
    if (wasCurrent !== (k === 0)) {
      item.classList.add('no-fade');
      requestAnimationFrame(() => requestAnimationFrame(() => item.classList.remove('no-fade')));
    }
    item.classList.toggle('is-hidden', hidden);
    item.classList.toggle('is-current', k === 0);
    item.classList.toggle('is-album', projectEntries[i].kind === 'ÁLBUM');
    item.tabIndex = hidden ? -1 : 0;
  });
};
// Portadas ya descodificadas: se guardan las imágenes para que el navegador no las descarte y el
// cambio de disco pinte la nueva portada en el primer fotograma (sin ver la anterior ni un hueco).
const warmCovers = new Map();
const warmCover = (src, priority = 'low') => {
  if (!src) return Promise.resolve();
  if (warmCovers.has(src)) return warmCovers.get(src).ready;
  const image = new Image();
  image.decoding = 'async';
  image.fetchPriority = priority;
  const ready = new Promise((resolve) => {
    image.onload = () => (image.decode ? image.decode().catch(() => {}) : Promise.resolve()).then(resolve);
    image.onerror = resolve;
  });
  image.src = src;
  warmCovers.set(src, { image, ready });
  return ready;
};
const renderProject = (index, movement = 1, animateSides = true, animateDisc = true) => {
  if (!projectEntries.length || !projectTitle || !projectCover) return;
  const detailsWereOpen = projectHero?.classList.contains('project-details-open');
  stopProjectPreview();
  // Lista lineal (no da la vuelta): antes del primero y después del último no hay nada.
  if (index < 0 || index >= projectEntries.length) return false;
  activeProject = index;
  const project = projectEntries[activeProject];
  const previous = projectEntries[(activeProject - 1 + projectEntries.length) % projectEntries.length];
  const next = projectEntries[(activeProject + 1) % projectEntries.length];
  projectTitle.textContent = project.title;
  const backdropTitle = document.querySelector('[data-backdrop-title]');
  if (backdropTitle && backdropTitle.dataset.title !== project.title) {
    backdropTitle.dataset.title = project.title;
    const line = `${project.title} ✦ `.repeat(Math.max(4, Math.ceil(48 / (project.title.length + 3))));
    backdropTitle.querySelectorAll('.hb-row').forEach((row) => { row.textContent = line; });
    backdropTitle.classList.remove('is-changing');
    void backdropTitle.offsetWidth;
    backdropTitle.classList.add('is-changing');
  }
  // Descodificación síncrona al cambiar: la portada nueva sale ya en el primer fotograma.
  projectCover.decoding = 'sync';
  projectCover.src = project.image;
  // Calienta ya las portadas vecinas para que el siguiente cambio también sea instantáneo.
  [next, previous].forEach((entry) => { warmCover(entry.image, 'high'); warmCover(entry.thumb, 'high'); });
  projectCover.alt = `Portada de ${project.title}`;
  if (projectLink) { projectLink.href = project.href; projectLink.setAttribute('aria-label', `Abrir ${project.title} en Listen`); }
  const platformFallbacks = { spotify: 'https://open.spotify.com/artist/7JCg2Q1AMGxhojSumMC0LB', apple: 'https://music.apple.com/es/artist/mayden/6812343671', youtube: 'https://www.youtube.com/@mayden_wav' };
  document.querySelectorAll('[data-platform]').forEach((link) => {
    link.href = project.links?.[link.dataset.platform] || platformFallbacks[link.dataset.platform];
  });
  if (projectListen) { projectListen.href = project.href; projectListen.setAttribute('aria-label', `Escuchar ${project.title}`); }
  const counter = document.querySelector('[data-project-counter]');
  const meta = document.querySelector('[data-project-meta]');
  const position = document.querySelector('[data-project-index]');
  const total = document.querySelector('[data-project-total]');
  if (counter) counter.textContent = `${String(activeProject + 1).padStart(2, '0')} / ${String(projectEntries.length).padStart(2, '0')} · ${project.kind}`;
  if (meta) meta.textContent = project.note.replace(/^(SINGLE|ÁLBUM)\s*[·-]\s*/i, '');
  const infoPanel = document.querySelector('.project-info-panel');
  const infoKind = document.querySelector('[data-info-kind]');
  const infoNote = document.querySelector('[data-info-note]');
  const noteDetail = project.note.replace(/^(SINGLE|ÁLBUM)\s*[·-]\s*/i, '').replace(/^20\d{2}$/, '').replace(/\s*[·-]\s*20\d{2}\s*$/, '').trim();
  if (infoKind) infoKind.textContent = `${project.kind} · ${project.year || 'MAYDEN'}`;
  if (infoTitle) {
    infoTitle.textContent = project.title;
    fitProjectInfoTitle();
  }
  if (infoNote) infoNote.textContent = noteDetail || 'Un lanzamiento de MAYDEN.';
  if (infoPanel) {
    infoPanel.classList.remove('is-changing');
    void infoPanel.offsetWidth;
    infoPanel.classList.add('is-changing');
  }
  if (position) position.textContent = String(activeProject + 1).padStart(2, '0');
  if (total) total.textContent = String(projectEntries.length).padStart(2, '0');
  const farPrevious = projectEntries[(activeProject - 2 + projectEntries.length * 2) % projectEntries.length];
  const farNext = projectEntries[(activeProject + 2) % projectEntries.length];
  const sideDiscs = [
    { slot: -2, disc: document.querySelector('.project-side--far-left'), project: farPrevious, label: 'Dos atrás' },
    { slot: -1, disc: document.querySelector('.project-side--left'), project: previous, label: 'Anterior' },
    { slot: 1, disc: document.querySelector('.project-side--right'), project: next, label: 'Siguiente' },
    { slot: 2, disc: document.querySelector('.project-side--far-right'), project: farNext, label: 'Dos adelante' }
  ].map((side) => ({ ...side, image: side.disc?.querySelector('img') })).filter((side) => side.disc && side.image);
  const updateSideArtwork = () => sideDiscs.forEach(({ image, project: sideProject, label }) => {
    image.decoding = 'sync';
    image.src = sideProject.thumb || sideProject.image;
    image.alt = `${label}: ${sideProject.title}`;
  });
  // FLIP en órbita: antes de cambiar nada se mide dónde está cada disco. Cada uno arranca desde el
  // sitio que ocupaba el disco cuyo contenido hereda (todos avanzan una posición por la órbita) y el
  // que aparece por el extremo entra con un fundido.
  const flip = animateDisc && animateSides && projectLink && !detailsWereOpen ? (() => {
    const center = projectLink.getBoundingClientRect();
    if (!center.width) return null;
    const slots = { 0: { disc: projectLink, rect: center } };
    sideDiscs.forEach(({ slot, disc }) => { slots[slot] = { disc, rect: disc.getBoundingClientRect() }; });
    const cx = (r) => r.left + r.width / 2;
    const cy = (r) => r.top + r.height / 2;
    const dir = movement < 0 ? -1 : 1;
    const delta = (k) => {
      const here = slots[k].rect;
      const src = slots[k + movement];
      if (!src || !src.rect.width) return { x: dir * 140, y: dir * 90, s: 0.85, op: 0 };
      return { x: cx(src.rect) - cx(here), y: cy(src.rect) - cy(here), s: Math.max(0.4, Math.min(2.5, src.rect.height / here.height)), op: 1, src: src.disc };
    };
    let main = delta(0);
    const trackSrc = discTrack.items[activeProject];
    if (trackSrc) {
      const r = trackSrc.getBoundingClientRect();
      if (r.width) main = { x: cx(r) - cx(center), y: cy(r) - cy(center), s: r.height / center.height, op: 1, src: null };
    }
    return { delta, main, ry: main.src?.style.getPropertyValue('--disc-ry') || '0deg', rx: main.src?.style.getPropertyValue('--disc-rx') || '9deg' };
  })() : null;
  sideDiscs.forEach(({ disc, slot }) => {
    ['--slide-from', '--slide-op', '--slide-from-y', '--slide-scale'].forEach((name) => disc.style.removeProperty(name));
    if (flip) {
      const d = flip.delta(slot);
      disc.style.setProperty('--slide-from', `${d.x.toFixed(1)}px`);
      disc.style.setProperty('--slide-from-y', `${d.y.toFixed(1)}px`);
      disc.style.setProperty('--slide-scale', d.s.toFixed(3));
      disc.style.setProperty('--slide-op', String(d.op));
    }
    disc.classList.remove('is-exiting', 'is-entering', 'is-shifting');
    disc.dataset.direction = movement < 0 ? 'previous' : 'next';
  });
  updateSideArtwork();
  if (animateSides && sideDiscs.length) {
    sideDiscs.forEach(({ disc }) => {
      void disc.offsetWidth;
      disc.classList.add('is-shifting');
      disc.addEventListener('animationend', () => disc.classList.remove('is-shifting'), { once: true });
    });
  }
  if (projectLink && animateDisc) {
    projectLink.dataset.direction = movement < 0 ? 'previous' : 'next';
    if (flip) {
      projectLink.style.setProperty('--flip-x', `${flip.main.x.toFixed(1)}px`);
      projectLink.style.setProperty('--flip-y', `${flip.main.y.toFixed(1)}px`);
      projectLink.style.setProperty('--flip-s', Math.max(0.5, Math.min(1.2, flip.main.s)).toFixed(3));
      projectLink.style.setProperty('--flip-ry', flip.ry);
      projectLink.style.setProperty('--flip-rx', flip.rx);
    } else ['--flip-x', '--flip-y', '--flip-s', '--flip-ry', '--flip-rx'].forEach((name) => projectLink.style.removeProperty(name));
    projectLink.classList.remove('is-changing');
    void projectLink.offsetWidth;
    projectLink.classList.add('is-changing');
  }
  if (detailsWereOpen) playProjectPreview(project);
  updateDiscTrack();
  const caseLink = document.querySelector('.project-disc-link');
  if (caseLink && !caseLink.querySelector('.album-case')) caseLink.insertAdjacentHTML('beforeend', '<span class="album-case" aria-hidden="true"></span><span class="album-case-tab" aria-hidden="true"></span>');
  caseLink?.classList.toggle('is-album', project.kind === 'ÁLBUM');
  syncAlbumUnbox();
};
document.querySelectorAll('[data-project-step]').forEach((button) => button.addEventListener('click', () => { const direction = Number(button.dataset.projectStep); renderProject(activeProject + direction, direction); }));
document.querySelectorAll('[data-project-far]').forEach((button) => button.addEventListener('click', () => { const step = Number(button.dataset.projectFar); renderProject(activeProject + step, step); }));
document.querySelectorAll('[data-project-side]').forEach((button) => button.addEventListener('click', () => { const direction = button.dataset.projectSide === 'next' ? 1 : -1; renderProject(activeProject + direction, direction); }));
window.addEventListener('keydown', (event) => {
  const home = document.querySelector('#inicio');
  if (!home || home.hidden || event.altKey || event.ctrlKey || event.metaKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
  if (event.key === 'Enter' && !event.repeat && !home.classList.contains('project-details-open')) {
    const activeElement = document.activeElement;
    if (!activeElement?.closest?.('a,button,input,textarea,select,[role="button"],[contenteditable="true"]')) {
      event.preventDefault();
      projectLink?.click();
    }
    return;
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    renderProject(activeProject + direction, direction);
  }
});
renderProject(0, 1, false);

const projectPreloader = document.querySelector('[data-disc-preloader]');
const preloadCounter = document.querySelector('[data-preload-count]');
const preloadTotal = document.querySelector('[data-preload-total]');
const preloadProgress = document.querySelector('[data-preload-progress]');
const preloadPercent = document.querySelector('[data-preload-percent]');
const preloadAllProjectArt = async () => {
  const images = [...new Set(projectEntries.map((project) => project.image))];
  const thumbs = [...new Set(projectEntries.map((project) => project.thumb).filter(Boolean))];
  // Solo bloqueamos la portada con lo que se ve al entrar (disco central y
  // laterales). El resto se precarga en segundo plano cuando el navegador
  // está libre, así la web aparece casi al instante.
  const lastThumb = projectEntries[projectEntries.length - 1]?.thumb;
  const visible = [...new Set([images[0], projectEntries[1]?.thumb, lastThumb].filter(Boolean))];
  let loadedCount = 0;
  if (preloadTotal) preloadTotal.textContent = String(visible.length).padStart(2, '0');
  if (preloadCounter) preloadCounter.textContent = '00';
  const loadImage = (src, track = false) => new Promise((resolve) => {
    let finished = false;
    const finish = async () => {
      if (finished) return;
      finished = true;
      if (track) {
        loadedCount += 1;
        const percent = Math.round((loadedCount / visible.length) * 100);
        if (preloadCounter) preloadCounter.textContent = String(loadedCount).padStart(2, '0');
        if (preloadPercent) preloadPercent.textContent = `${percent}%`;
        if (preloadProgress) preloadProgress.style.width = `${percent}%`;
      }
      resolve();
    };
    warmCover(src, track ? 'high' : 'low').then(finish);
  });
  await Promise.all(visible.map((src) => loadImage(src, true)));
  const idle = (fn) => ('requestIdleCallback' in window ? window.requestIdleCallback(fn, { timeout: 1500 }) : window.setTimeout(fn, 200));
  // Orden de calentado: vecinos primero (siguiente y anterior), luego el resto.
  const queue = [];
  for (let i = 1; i < projectEntries.length; i += 1) {
    [projectEntries[i], projectEntries[projectEntries.length - i]].forEach((entry) => {
      if (entry?.image && !queue.includes(entry.image)) queue.push(entry.image);
    });
  }
  thumbs.forEach((src) => { if (!visible.includes(src)) queue.push(src); });
  const step = () => {
    const batch = queue.splice(0, 2);
    if (batch.length) Promise.all(batch.map((src) => loadImage(src))).then(() => idle(step));
  };
  idle(step);
  document.querySelector('#inicio')?.classList.remove('is-preloading');
  if (projectPreloader) {
    projectPreloader.classList.add('is-done');
    projectPreloader.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => { projectPreloader.hidden = true; }, 420);
  }
};
preloadAllProjectArt();

// Álbumes: con la ficha abierta el disco sale del estuche (y vuelve a entrar al cerrarla).
function syncAlbumUnbox() {
  const open = projectHero?.classList.contains('project-details-open');
  projectLink?.classList.toggle('is-unboxed', Boolean(open && projectLink.classList.contains('is-album')));
};
const setProjectDetailsOpen = (open) => {
  projectHero?.classList.toggle('project-details-open', open);
  syncAlbumUnbox();
  projectLink?.setAttribute('aria-expanded', String(open));
  if (open) window.requestAnimationFrame(fitProjectInfoTitle);
};
projectLink?.setAttribute('aria-controls', 'project-details-panel');
// Quita la clase de animación al terminar: si se queda puesta, al abrir/cerrar la info se relanza la animación y el disco da un salto.
[projectLink, document.querySelector('.project-info-panel'), document.querySelector('[data-backdrop-title]')].forEach((element) => {
  element?.addEventListener('animationend', (event) => { if (event.target === element) element.classList.remove('is-changing'); });
});
projectLink?.addEventListener('click', (event) => {
  event.preventDefault();
  playProjectPreview(projectEntries[activeProject]);
  setProjectDetailsOpen(true);
});
document.querySelector('[data-project-details-close]')?.addEventListener('click', () => {
  setProjectDetailsOpen(false);
  stopProjectPreview();
});
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    setProjectDetailsOpen(false);
    stopProjectPreview();
  }
});
window.addEventListener('resize', () => {
  if (projectHero?.classList.contains('project-details-open')) fitProjectInfoTitle();
});

const projectStage = document.querySelector('.project-disc-stage');
// Canto del disco: capas apiladas detrás de la cara para que tenga grosor real en 3D.
document.querySelectorAll('.project-disc-link, .project-side').forEach((disc) => {
  for (let i = 8; i >= 1; i -= 1) {
    const edge = document.createElement('span');
    edge.className = 'disc-edge';
    edge.setAttribute('aria-hidden', 'true');
    edge.style.setProperty('--i', i);
    disc.prepend(edge);
  }
  // Cara trasera: lado plateado de datos de un CD real (se ve cuando el disco da la vuelta).
  const back = document.createElement('span');
  back.className = 'disc-back';
  back.setAttribute('aria-hidden', 'true');
  back.innerHTML = '<i class="disc-back-prism"></i><i class="disc-back-hub"></i>';
  disc.append(back);
});
const interactiveDisc = document.querySelector('.project-disc-link');
const trackDiscPointer = (disc, { translate = false } = {}) => {
  // Inclinación con muelle: los valores se acercan poco a poco al objetivo, así entrar, salir y
  // volver a entrar nunca corta la animación (siempre parte de donde está).
  const current = { tx: 0, ty: 0, hx: 0, hy: 0, s: 1 };
  const target = { tx: 0, ty: 0, hx: 0, hy: 0, s: 1 };
  let bounds = null;
  let frame = 0;
  const write = () => {
    disc.style.setProperty('--tilt-x', `${current.tx.toFixed(3)}deg`);
    disc.style.setProperty('--tilt-y', `${current.ty.toFixed(3)}deg`);
    if (translate) {
      disc.style.setProperty('--hover-x', `${current.hx.toFixed(2)}px`);
      disc.style.setProperty('--hover-y', `${current.hy.toFixed(2)}px`);
      disc.style.setProperty('--hover-scale', current.s.toFixed(4));
    }
  };
  // Muelle críticamente amortiguado y basado en tiempo: arranca y frena con suavidad (sin tirón al
  // salir) y va igual de fino a 60 Hz que a 120 Hz.
  const velocity = { tx: 0, ty: 0, hx: 0, hy: 0, s: 0 };
  const omega = 8.5;
  let last = 0;
  const step = (now) => {
    frame = 0;
    const dt = Math.min(0.034, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    let moving = false;
    Object.keys(current).forEach((key) => {
      const delta = target[key] - current[key];
      velocity[key] += (omega * omega * delta - 2 * omega * velocity[key]) * dt;
      current[key] += velocity[key] * dt;
      const eps = key === 's' ? 0.0003 : 0.01;
      if (Math.abs(delta) > eps || Math.abs(velocity[key]) > eps) moving = true;
      else { current[key] = target[key]; velocity[key] = 0; }
    });
    write();
    if (moving) frame = window.requestAnimationFrame(step);
    else { last = 0; if (!disc.matches(':hover')) disc.classList.remove('is-tracking'); }
  };
  const run = () => { if (!frame) frame = window.requestAnimationFrame(step); };
  const reset = (instant = false) => {
    Object.assign(target, { tx: 0, ty: 0, hx: 0, hy: 0, s: 1 });
    if (instant) {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      Object.assign(current, target);
      Object.keys(velocity).forEach((key) => { velocity[key] = 0; });
      last = 0;
      write();
      disc.classList.remove('is-tracking');
    } else run();
  };
  const detailsOpen = () => document.querySelector('#inicio')?.classList.contains('project-details-open');
  disc.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch' || detailsOpen()) return;
    bounds = disc.getBoundingClientRect();
    disc.classList.add('is-tracking');
    target.s = translate ? 1.035 : 1;
    run();
  });
  disc.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || detailsOpen()) return;
    bounds ||= disc.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
    target.tx = (.5 - y) * 14;
    target.ty = (x - .5) * 20;
    if (translate) { target.hx = (x - .5) * 14; target.hy = (y - .5) * -10; }
    disc.classList.add('is-tracking');
    run();
  });
  disc.addEventListener('pointerleave', () => { bounds = null; reset(); });
  disc.addEventListener('click', () => { bounds = null; reset(true); });
};
if (interactiveDisc && projectStage) {
  let touchStartX = 0;
  let touchStartY = 0;
  let touchSwiping = false;
  // Deslizar en móvil: carrusel continuo e infinito. Los tres discos siguen al dedo 1:1; al pasar
  // medio paso se cambia de disco sin cortar el gesto, así puedes recorrer todos de un tirón. Al
  // soltar, un muelle con la velocidad del dedo lleva al disco más cercano (un golpe rápido salta más).
  let dragX = 0;
  let swipeStep = window.innerWidth * 0.6;
  let swipeShift = 0;
  let swipeAnim = 0;
  let samples = [];
  // Pendiente de la diagonal de la órbita: al arrastrar, los discos bajan/suben a la vez que se
  // desplazan en horizontal, siguiendo la línea en la que están colocados.
  let dragSlope = 0;
  const setDrag = (x) => {
    // En los extremos de la lista el arrastre ofrece resistencia (no hay más discos por ese lado).
    if ((activeProject === 0 && x > 0) || (activeProject === projectEntries.length - 1 && x < 0)) x *= 0.35;
    dragX = x;
    projectStage.style.setProperty('--drag-x', `${x.toFixed(1)}px`);
    projectStage.style.setProperty('--drag-y', `${(x * dragSlope).toFixed(1)}px`);
  };
  const setSwiping = (on) => {
    projectStage.classList.toggle('is-swiping', on);
    interactiveDisc.classList.toggle('is-dragging', on);
  };
  const stepTo = (direction) => {
    if (renderProject(activeProject + direction, direction, false, false) === false) return false;
    setDrag(dragX + direction * swipeStep);
    return true;
  };
  const settle = (velocity, forcedSteps = null) => {
    // velocity en px/ms. Destino: el disco más cercano a donde iría con esa inercia.
    if (swipeAnim) { window.cancelAnimationFrame(swipeAnim); swipeAnim = 0; }
    setSwiping(true);
    const projected = dragX + velocity * 220;
    let steps = forcedSteps ?? Math.round(-projected / swipeStep);
    if (forcedSteps == null && steps === 0 && Math.abs(velocity) > 0.45) steps = velocity < 0 ? 1 : -1;
    steps = Math.max(-3, Math.min(3, steps));
    steps = Math.max(-activeProject, Math.min(projectEntries.length - 1 - activeProject, steps));
    let target = -steps * swipeStep;
    let v = velocity * 1000;
    const omega = 13;
    let last = 0;
    const tick = (now) => {
      const dt = Math.min(0.034, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      v += (omega * omega * (target - dragX) - 2 * omega * v) * dt;
      let x = dragX + v * dt;
      setDrag(x);
      while (dragX <= -swipeStep * 0.5 && target < 0) { if (!stepTo(1)) { target = 0; break; } target += swipeStep; x = dragX; }
      while (dragX >= swipeStep * 0.5 && target > 0) { if (!stepTo(-1)) { target = 0; break; } target -= swipeStep; x = dragX; }
      if (Math.abs(target - dragX) < 0.4 && Math.abs(v) < 8) {
        setDrag(0);
        swipeAnim = 0;
        setSwiping(false);
        return;
      }
      swipeAnim = window.requestAnimationFrame(tick);
    };
    swipeAnim = window.requestAnimationFrame(tick);
  };
  const measureStep = () => {
    // Un paso = distancia entre el disco central y el siguiente de la pila lineal.
    const stageWidth = projectStage.getBoundingClientRect().width;
    swipeStep = stageWidth > 0 ? stageWidth * TRACK_X[1] : window.innerWidth * 0.6;
    dragSlope = 0;
  };
  const detailsOpen = () => projectHero?.classList.contains('project-details-open');
  // Escritorio: arrastrar con el ratón funciona igual que el dedo (bucle infinito con inercia).
  let mouseDrag = null;
  let suppressClick = false;
  projectStage.addEventListener('dragstart', (event) => event.preventDefault());
  projectStage.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || detailsOpen()) return;
    if (swipeAnim) { window.cancelAnimationFrame(swipeAnim); swipeAnim = 0; }
    measureStep();
    mouseDrag = { startX: event.clientX - dragX, startY: event.clientY, shift: 0, active: dragX !== 0, id: event.pointerId };
    samples = [{ x: event.clientX, t: event.timeStamp }];
    if (mouseDrag.active) setSwiping(true);
  });
  window.addEventListener('pointermove', (event) => {
    if (!mouseDrag || event.pointerId !== mouseDrag.id) return;
    const deltaX = event.clientX - mouseDrag.startX;
    if (!mouseDrag.active) {
      if (Math.abs(deltaX) < 6 || Math.abs(deltaX) < Math.abs(event.clientY - mouseDrag.startY)) return;
      mouseDrag.active = true;
      setSwiping(true);
      projectStage.classList.add('is-grabbing');
    }
    samples.push({ x: event.clientX, t: event.timeStamp });
    if (samples.length > 6) samples.shift();
    setDrag(deltaX + mouseDrag.shift * swipeStep);
    while (dragX <= -swipeStep * 0.5) { if (!stepTo(1)) break; mouseDrag.shift += 1; }
    while (dragX >= swipeStep * 0.5) { if (!stepTo(-1)) break; mouseDrag.shift -= 1; }
  });
  const releaseVelocity = (now) => {
    const recent = samples.filter((sample) => now - sample.t < 120);
    const first = recent[0] || samples[0];
    const lastSample = samples[samples.length - 1];
    return first && lastSample && lastSample.t > first.t ? (lastSample.x - first.x) / (lastSample.t - first.t) : 0;
  };
  window.addEventListener('pointerup', (event) => {
    if (!mouseDrag || event.pointerId !== mouseDrag.id) return;
    const wasActive = mouseDrag.active;
    mouseDrag = null;
    projectStage.classList.remove('is-grabbing');
    if (!wasActive && dragX === 0) return;
    suppressClick = true;
    window.setTimeout(() => { suppressClick = false; }, 0);
    settle(releaseVelocity(event.timeStamp));
  });
  projectStage.addEventListener('click', (event) => {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  // Rueda y trackpad: el desplazamiento horizontal mueve los discos de forma continua; la rueda
  // vertical avanza disco a disco con el mismo muelle.
  let wheelIdle = 0;
  let wheelTotal = 0;
  let wheelLock = 0;
  projectStage.addEventListener('wheel', (event) => {
    if (document.querySelector('#inicio')?.hidden || detailsOpen() || mouseDrag?.active) return;
    event.preventDefault();
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    const scale = event.deltaMode === 1 ? 32 : 1;
    if (horizontal) {
      if (swipeAnim) { window.cancelAnimationFrame(swipeAnim); swipeAnim = 0; }
      if (!projectStage.classList.contains('is-swiping')) { measureStep(); setSwiping(true); }
      setDrag(dragX - event.deltaX * scale);
      while (dragX <= -swipeStep * 0.5) { if (!stepTo(1)) break; }
      while (dragX >= swipeStep * 0.5) { if (!stepTo(-1)) break; }
      window.clearTimeout(wheelIdle);
      wheelIdle = window.setTimeout(() => settle(0), 140);
      return;
    }
    wheelTotal += event.deltaY * scale;
    if (Math.abs(wheelTotal) < 38 || event.timeStamp < wheelLock) return;
    const direction = wheelTotal > 0 ? 1 : -1;
    wheelTotal = 0;
    wheelLock = event.timeStamp + 260;
    measureStep();
    settle(0, direction + Math.round(-dragX / swipeStep));
  }, { passive: false });
  projectStage.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1 || projectHero?.classList.contains('project-details-open')) return;
    if (swipeAnim) { window.cancelAnimationFrame(swipeAnim); swipeAnim = 0; }
    measureStep();
    touchStartX = event.touches[0].clientX - dragX;
    touchStartY = event.touches[0].clientY;
    swipeShift = 0;
    samples = [{ x: event.touches[0].clientX, t: event.timeStamp }];
    touchSwiping = dragX !== 0;
    if (touchSwiping) setSwiping(true);
  }, { passive: true });
  projectStage.addEventListener('touchmove', (event) => {
    if (event.touches.length !== 1 || projectHero?.classList.contains('project-details-open')) return;
    const touchX = event.touches[0].clientX;
    const deltaX = touchX - touchStartX;
    const deltaY = event.touches[0].clientY - touchStartY;
    if (!touchSwiping && (Math.abs(deltaX) < 8 || Math.abs(deltaX) <= Math.abs(deltaY))) return;
    if (!touchSwiping) setSwiping(true);
    touchSwiping = true;
    event.preventDefault();
    samples.push({ x: touchX, t: event.timeStamp });
    if (samples.length > 6) samples.shift();
    setDrag(deltaX + swipeShift * swipeStep);
    while (dragX <= -swipeStep * 0.5) { if (!stepTo(1)) break; swipeShift += 1; }
    while (dragX >= swipeStep * 0.5) { if (!stepTo(-1)) break; swipeShift -= 1; }
  }, { passive: false });
  projectStage.addEventListener('touchend', (event) => {
    if (!touchSwiping) return;
    touchSwiping = false;
    const now = event.timeStamp;
    const recent = samples.filter((sample) => now - sample.t < 120);
    const first = recent[0] || samples[0];
    const lastSample = samples[samples.length - 1];
    const velocity = first && lastSample && lastSample.t > first.t ? (lastSample.x - first.x) / (lastSample.t - first.t) : 0;
    settle(velocity);
  }, { passive: true });
  projectStage.addEventListener('touchcancel', () => { if (touchSwiping) { touchSwiping = false; settle(0); } }, { passive: true });

  trackDiscPointer(interactiveDisc, { translate: true });
}
document.querySelectorAll('.project-side').forEach((disc) => {
  trackDiscPointer(disc);
});

// Gravedad cero: cada disco flota por su cuenta, despacio, con su propio ritmo (suma de senos con
// periodos distintos, así nunca van sincronizados). La orientación sigue al ratón por toda la
// portada: los discos laterales giran hacia donde esté el cursor (izquierda o derecha) y el del
// centro, que es el seleccionado, apenas se mueve y se queda casi recto.
(() => {
  const discs = [
    { el: document.querySelector('.project-side--left'), seed: 1.7, amp: 1, rest: 16 },
    { el: document.querySelector('.project-disc-link'), seed: 4.2, amp: 0.4, rest: -5, main: true },
    { el: document.querySelector('.project-side--right'), seed: 7.9, amp: 1.1, rest: -16 },
    { el: document.querySelector('.project-side--far-left'), seed: 2.9, amp: 1.2, rest: 22 },
    { el: document.querySelector('.project-side--far-right'), seed: 6.1, amp: 1.2, rest: -22 }
  ].filter((disc) => disc.el);
  const hero = document.querySelector('#inicio');
  if (!discs.length || !hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fine = window.matchMedia('(pointer: fine)');
  const wave = (t, seed, a, b) => Math.sin(t / a + seed) * 0.62 + Math.sin(t / b + seed * 2.3) * 0.38;
  const clamp = (v, l) => Math.max(-l, Math.min(l, v));
  const pointer = { x: 0, y: 0, active: false };
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.active = false; });
  window.addEventListener('blur', () => { pointer.active = false; });
  discs.forEach((disc) => {
    disc.cur = { y: disc.rest, x: disc.main ? 5 : 9 };
    disc.vel = { y: 0, x: 0 };
  });
  let frame = 0;
  let last = 0;
  const tick = (now) => {
    frame = 0;
    if (hero.hidden || document.hidden) { last = 0; return; }
    const t = now / 1000;
    const dt = Math.min(0.05, last ? t - last : 1 / 60);
    last = t;
    const follow = pointer.active && fine.matches && !hero.classList.contains('project-details-open');
    // Primero se leen todas las posiciones y luego se escribe (sin recalcular estilos a mitad).
    const boxes = follow ? discs.map((disc) => disc.el.getBoundingClientRect()) : [];
    discs.forEach((disc, i) => {
      const { el, seed, amp, rest, main } = disc;
      const target = { y: rest, x: main ? 5 : 9 };
      if (follow) {
        const box = boxes[i];
        const dx = (pointer.x - (box.left + box.width / 2)) / window.innerWidth;
        const dy = (pointer.y - (box.top + box.height / 2)) / window.innerHeight;
        if (main) {
          target.y = rest + clamp(dx * 14, 7);
          target.x = 5 + clamp(dy * 8, 4);
        } else {
          target.y = clamp(dx * 70, 32);
          target.x = 9 + clamp(dy * 22, 9);
        }
      }
      // Muelle críticamente amortiguado y lento: sigue al ratón con calma, sin tirones.
      const omega = main ? 1.6 : 1.9;
      ['y', 'x'].forEach((k) => {
        disc.vel[k] += (omega * omega * (target[k] - disc.cur[k]) - 2 * omega * disc.vel[k]) * dt;
        disc.cur[k] += disc.vel[k] * dt;
      });
      el.style.setProperty('--disc-ry', `${disc.cur.y.toFixed(3)}deg`);
      el.style.setProperty('--disc-rx', `${disc.cur.x.toFixed(3)}deg`);
      el.classList.toggle('is-flipped', Math.cos((disc.cur.y * Math.PI) / 180) < 0);
      el.style.setProperty('--fx', `${(wave(t, seed, 5.2, 3.4) * 7 * amp).toFixed(2)}px`);
      el.style.setProperty('--fy', `${(wave(t, seed + 1, 4.1, 2.6) * 11 * amp).toFixed(2)}px`);
      el.style.setProperty('--fr', `${(wave(t, seed + 2, 6.6, 4.3) * 2.2 * amp).toFixed(3)}deg`);
      el.style.setProperty('--idle-y', `${(wave(t, seed + 3, 5.6, 3.7) * 4 * amp).toFixed(3)}deg`);
      el.style.setProperty('--idle-x', `${(wave(t, seed + 4, 4.7, 3.1) * 3 * amp).toFixed(3)}deg`);
    });
    frame = window.requestAnimationFrame(tick);
  };
  const start = () => { if (!frame && !hero.hidden && !document.hidden) frame = window.requestAnimationFrame(tick); };
  document.addEventListener('visibilitychange', start);
  window.addEventListener('hashchange', start);
  window.addEventListener('popstate', start);
  new MutationObserver(start).observe(hero, { attributes: true, attributeFilter: ['hidden'] });
  start();
})();

// Móvil: los discos se inclinan y giran con el sensor de movimiento. En iPhone el permiso se pide
// con el primer toque en los discos; si se rechaza, todo sigue igual sin sensor.
(() => {
  const stage = document.querySelector('.project-disc-stage');
  if (!stage || !window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const raw = { beta: null, gamma: null };
  const base = { beta: null, gamma: null };
  const cur = { x: 0, y: 0, spin: 0 };
  let frame = 0;
  let listening = false;
  let wasOpen = false;
  let holdTimer = 0;
  const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));
  const tick = () => {
    frame = 0;
    if (raw.beta == null) return;
    if (base.beta == null) { base.beta = raw.beta; base.gamma = raw.gamma; }
    // La posición de reposo se adapta poco a poco a cómo sujetas el móvil.
    base.beta += (raw.beta - base.beta) * 0.006;
    base.gamma += (raw.gamma - base.gamma) * 0.006;
    const detailsOpen = document.querySelector('#inicio')?.classList.contains('project-details-open');
    if (detailsOpen !== wasOpen) {
      // Al abrir/cerrar la ficha se deja la transición larga de siempre durante un momento.
      wasOpen = detailsOpen;
      stage.classList.add('gyro-hold');
      window.clearTimeout(holdTimer);
      holdTimer = window.setTimeout(() => stage.classList.remove('gyro-hold'), 1000);
    }
    stage.classList.add('has-gyro');
    const tx = detailsOpen ? 0 : clamp((raw.beta - base.beta) * 0.55, 13);
    const ty = detailsOpen ? 0 : clamp((raw.gamma - base.gamma) * 0.7, 18);
    cur.x += (tx - cur.x) * 0.14;
    cur.y += (ty - cur.y) * 0.14;
    cur.spin += ((detailsOpen ? 0 : clamp(raw.gamma - base.gamma, 30) * 0.9) - cur.spin) * 0.08;
    stage.style.setProperty('--tilt-x', `${cur.x.toFixed(2)}deg`);
    stage.style.setProperty('--tilt-y', `${cur.y.toFixed(2)}deg`);
    stage.style.setProperty('--gyro-spin', `${cur.spin.toFixed(2)}deg`);
    if (!document.hidden) frame = window.requestAnimationFrame(tick);
  };
  const onOrientation = (event) => {
    if (event.beta == null || event.gamma == null) return;
    raw.beta = event.beta;
    raw.gamma = event.gamma;
    if (!frame) frame = window.requestAnimationFrame(tick);
  };
  const listen = () => {
    if (listening) return;
    listening = true;
    window.addEventListener('deviceorientation', onOrientation);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !frame) frame = window.requestAnimationFrame(tick); });
  };
  const needsPermission = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
  // Se escucha siempre (Android manda datos sin pedir nada); en iPhone llegan tras aceptar el permiso.
  listen();
  if (!needsPermission) return;
  let asked = false;
  const ask = () => {
    if (asked) return;
    asked = true;
    DeviceOrientationEvent.requestPermission()
      .then(() => { stage.removeEventListener('touchend', ask); })
      .catch(() => { asked = false; });
  };
  stage.addEventListener('touchend', ask, { passive: true });
})();

const singleCarousel = document.querySelector('#single-carousel');
const mediaPlayer = document.querySelector('.single-carousel-shell');
const mediaPanels = [...document.querySelectorAll('[data-media-panel]')];
const mediaModeButtons = [...document.querySelectorAll('[data-player-mode]')];
const playerTrackCount = document.querySelector('.player-track-count');
const mediaCarousels = [...document.querySelectorAll('.media-carousel')];
const setMediaMode = (mode) => {
  if (!mediaPlayer) return;
  mediaPlayer.dataset.mode = mode;
  mediaPanels.forEach((panel) => { panel.hidden = panel.dataset.mediaPanel !== mode; });
  mediaModeButtons.forEach((button) => {
    const active = button.dataset.playerMode === mode;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const activePanel = mediaPanels.find((panel) => panel.dataset.mediaPanel === mode);
  const activeCarousel = activePanel?.querySelector('.media-carousel');
  const cardSelector = mode === 'albums' ? '.album-tile' : '.single';
  const count = activeCarousel?.querySelectorAll(cardSelector).length ?? 0;
  if (playerTrackCount) playerTrackCount.textContent = `${mode.toUpperCase()} · ${String(count).padStart(2, '0')} ${mode === 'albums' ? 'ALBUMS' : 'TRACKS'}`;
  if (activeCarousel) { activeCarousel.scrollLeft = 0; activeCarousel.scrollTop = 0; }
};
if (mediaPlayer) {
  mediaModeButtons.forEach((button) => button.addEventListener('click', () => setMediaMode(button.dataset.playerMode)));
  setMediaMode('singles');
}
if (mediaCarousels.length) {
  document.querySelectorAll('[data-carousel-scroll]').forEach((button) => {
    button.addEventListener('click', () => {
      const activeCarousel = mediaPlayer?.querySelector('.media-view:not([hidden]) .media-carousel');
      if (!activeCarousel) return;
      const card = activeCarousel.querySelector('.single, .album-tile');
      const gap = Number.parseFloat(getComputedStyle(activeCarousel).gap) || 0;
      const step = (card?.getBoundingClientRect().width || 260) + gap;
      activeCarousel.scrollBy({ left: step * Number(button.dataset.carouselScroll), behavior: 'smooth' });
    });
  });
  let pointerStart = 0;
  let scrollStart = 0;
  let activePointer = null;
  let dragCarousel = null;
  let wasDragged = false;
  let suppressClick = false;
  let pendingDragLeft = 0;
  let dragFrame = 0;
  mediaCarousels.forEach((carousel) => carousel.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.target.closest('button')) return;
    if (mediaPlayer?.classList.contains('is-expanded')) return;
    dragCarousel = carousel;
    activePointer = event.pointerId;
    pointerStart = event.clientX;
    scrollStart = carousel.scrollLeft;
    wasDragged = false;
    carousel.classList.add('is-dragging');
  }));
  // En táctil dejamos el desplazamiento nativo del navegador (con inercia y
  // snap), que es mucho más fluido que mover scrollLeft a mano en touchmove.
  window.addEventListener('pointermove', (event) => {
    if (activePointer !== event.pointerId || !dragCarousel) return;
    const delta = event.clientX - pointerStart;
    if (Math.abs(delta) > 5) wasDragged = true;
    pendingDragLeft = scrollStart - delta;
    if (dragFrame) return;
    dragFrame = window.requestAnimationFrame(() => {
      dragFrame = 0;
      if (dragCarousel) dragCarousel.scrollLeft = pendingDragLeft;
    });
  });
  window.addEventListener('pointerup', (event) => {
    if (activePointer !== event.pointerId) return;
    activePointer = null;
    dragCarousel?.classList.remove('is-dragging');
    dragCarousel = null;
    if (wasDragged) {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
    }
  });
  window.addEventListener('pointercancel', () => {
    activePointer = null;
    dragCarousel?.classList.remove('is-dragging');
    dragCarousel = null;
  });
  mediaCarousels.forEach((carousel) => carousel.addEventListener('click', (event) => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick = false;
  }, true));
}

const coverViewer = document.querySelector('.cover-viewer');
if (coverViewer) {
  const viewerImage = coverViewer.querySelector('img');
  const viewerTitle = coverViewer.querySelector('p');
  document.querySelectorAll('.zoom-cover').forEach((button) => {
    button.addEventListener('click', () => {
      viewerImage.src = button.dataset.coverSrc;
      viewerImage.alt = `Portada de ${button.dataset.coverTitle}`;
      viewerTitle.textContent = button.dataset.coverTitle;
      coverViewer.showModal();
    });
  });
  coverViewer.querySelector('.cover-viewer-close').addEventListener('click', () => coverViewer.close());
  coverViewer.addEventListener('click', (event) => {
    if (event.target === coverViewer) coverViewer.close();
  });
}

const releasePromo = document.querySelector('.release-promo');
if (releasePromo) {
  const previewVideo = releasePromo.querySelector('.release-preview-video');
  const setPreviewOpen = (open) => {
    releasePromo.classList.toggle('is-preview-open', open);
    if (open) previewVideo.play().catch(() => {});
    else previewVideo.pause();
  };

  releasePromo.addEventListener('pointerenter', () => setPreviewOpen(true));
  releasePromo.addEventListener('pointerleave', () => setPreviewOpen(false));
  releasePromo.addEventListener('focusin', () => setPreviewOpen(true));
  releasePromo.addEventListener('focusout', (event) => {
    if (!releasePromo.contains(event.relatedTarget)) setPreviewOpen(false);
  });
}

// Reproductor de singles: ampliar a pantalla completa
const playerShell = document.querySelector('.single-carousel-shell');
const expandButton = playerShell?.querySelector('.player-expand');
if (playerShell && expandButton) {
  const expandLabel = expandButton.querySelector('.expand-label');
  const expandIcon = expandButton.querySelector('.expand-icon');
  const setExpanded = (open) => {
    playerShell.classList.toggle('is-expanded', open);
    document.documentElement.classList.toggle('player-open', open);
    expandButton.setAttribute('aria-expanded', String(open));
    expandButton.setAttribute('aria-label', open ? 'Cerrar el reproductor ampliado' : 'Ampliar el reproductor a pantalla completa');
    expandLabel.textContent = open ? 'CERRAR (ESC)' : 'AMPLIAR';
    expandIcon.textContent = open ? '✕' : '⤢';
    const activeCarousel = playerShell.querySelector('.media-view:not([hidden]) .media-carousel');
    if (activeCarousel) { activeCarousel.scrollLeft = 0; activeCarousel.scrollTop = 0; }
    expandButton.focus({ preventScroll: true });
  };
  expandButton.addEventListener('click', () => setExpanded(!playerShell.classList.contains('is-expanded')));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && playerShell.classList.contains('is-expanded') && !coverViewer?.open) setExpanded(false);
  });
}

// Videoclips: miniatura ligera hasta que se pulsa; solo entonces se carga YouTube.
document.querySelectorAll('.yt-facade').forEach((facade) => {
  const thumb = facade.querySelector('img');
  // YouTube devuelve una imagen de 120px si no existe la versión maxres.
  const fallback = () => {
    if (thumb.naturalWidth && thumb.naturalWidth <= 120 && !thumb.dataset.fallback) {
      thumb.dataset.fallback = '1';
      thumb.src = `https://i.ytimg.com/vi/${facade.dataset.ytId}/hqdefault.jpg`;
    }
  };
  thumb.addEventListener('load', fallback);
  if (thumb.complete) fallback();
  facade.addEventListener('click', () => {
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${facade.dataset.ytId}?autoplay=1`;
    iframe.title = facade.dataset.ytTitle || 'Videoclip';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    facade.replaceWith(iframe);
    iframe.focus();
  }, { once: true });
});
// La pila de discos sobresale por los lados: si el navegador intenta desplazar el inicio en
// horizontal (foco o scrollIntoView sobre un disco lejano) se devuelve a su sitio.
document.querySelector('#inicio')?.addEventListener('scroll', (event) => { if (event.currentTarget.scrollLeft) event.currentTarget.scrollLeft = 0; });
