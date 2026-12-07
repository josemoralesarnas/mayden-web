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
projectAudio.volume = 0.3;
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
  projectAudio.src = `assets/previews/${encodeURIComponent(previewFile)}`;
  projectAudio.play().catch(() => {});
};
const previewKeyForTitle = (title) => title.toLocaleLowerCase('es')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');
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
 .sort((a, b) => b.year - a.year || a.title.localeCompare(b.title, 'es'));
const featuredIndex = projectEntries.findIndex((entry) => entry.title.toLocaleUpperCase('es') === 'PLEGARIA');
if (featuredIndex > 0) projectEntries.unshift(...projectEntries.splice(featuredIndex, 1));
let activeProject = 0;
const renderProject = (index, movement = 1, animateSides = true) => {
  if (!projectEntries.length || !projectTitle || !projectCover) return;
  const detailsWereOpen = projectHero?.classList.contains('project-details-open');
  stopProjectPreview();
  activeProject = (index + projectEntries.length) % projectEntries.length;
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
  projectCover.src = project.image;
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
  const sideDiscs = [
    { disc: document.querySelector('.project-side--left'), image: document.querySelector('.project-side--left img'), project: previous, label: 'Anterior' },
    { disc: document.querySelector('.project-side--right'), image: document.querySelector('.project-side--right img'), project: next, label: 'Siguiente' }
  ].filter((side) => side.disc && side.image);
  const updateSideArtwork = () => sideDiscs.forEach(({ image, project: sideProject, label }) => {
    image.src = sideProject.thumb || sideProject.image;
    image.alt = `${label}: ${sideProject.title}`;
  });
  sideDiscs.forEach(({ disc }) => {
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
  if (projectLink) {
    projectLink.dataset.direction = movement < 0 ? 'previous' : 'next';
    projectLink.classList.remove('is-changing');
    void projectLink.offsetWidth;
    projectLink.classList.add('is-changing');
  }
  if (detailsWereOpen) playProjectPreview(project);
};
document.querySelectorAll('[data-project-step]').forEach((button) => button.addEventListener('click', () => { const direction = Number(button.dataset.projectStep); renderProject(activeProject + direction, direction); }));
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
    const image = new Image();
    image.decoding = 'async';
    image.fetchPriority = track ? 'high' : 'low';
    let finished = false;
    const finish = async () => {
      if (finished) return;
      finished = true;
      if (image.decode) await image.decode().catch(() => {});
      if (track) {
        loadedCount += 1;
        const percent = Math.round((loadedCount / visible.length) * 100);
        if (preloadCounter) preloadCounter.textContent = String(loadedCount).padStart(2, '0');
        if (preloadPercent) preloadPercent.textContent = `${percent}%`;
        if (preloadProgress) preloadProgress.style.width = `${percent}%`;
      }
      resolve();
    };
    image.onload = finish;
    image.onerror = finish;
    image.src = src;
    if (image.complete) finish();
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

const setProjectDetailsOpen = (open) => {
  projectHero?.classList.toggle('project-details-open', open);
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
  let wheelLocked = false;
  let wheelTotal = 0;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchSwiping = false;
  projectStage.addEventListener('wheel', (event) => {
    if (document.querySelector('#inicio')?.hidden || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
    event.preventDefault();
    wheelTotal += event.deltaY;
    if (Math.abs(wheelTotal) < 38 || wheelLocked) return;
    const direction = wheelTotal > 0 ? 1 : -1;
    wheelTotal = 0;
    wheelLocked = true;
    renderProject(activeProject + direction, direction);
    window.setTimeout(() => { wheelLocked = false; }, 520);
  }, { passive: false });
  // Deslizar en móvil: el disco sigue al dedo, sale por el lado y entra el siguiente.
  let dragX = 0;
  const setDrag = (x, animate) => {
    dragX = x;
    interactiveDisc.classList.toggle('is-dragging', !animate);
    interactiveDisc.style.setProperty('--drag-x', `${x.toFixed(1)}px`);
  };
  projectStage.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1 || projectHero?.classList.contains('project-details-open')) return;
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
    touchSwiping = false;
  }, { passive: true });
  projectStage.addEventListener('touchmove', (event) => {
    if (event.touches.length !== 1 || projectHero?.classList.contains('project-details-open')) return;
    const deltaX = event.touches[0].clientX - touchStartX;
    const deltaY = event.touches[0].clientY - touchStartY;
    if (!touchSwiping && (Math.abs(deltaX) < 10 || Math.abs(deltaX) <= Math.abs(deltaY))) return;
    touchSwiping = true;
    event.preventDefault();
    setDrag(deltaX * 0.85, false);
  }, { passive: false });
  const endSwipe = (deltaX) => {
    if (Math.abs(deltaX) >= 48) {
      const direction = deltaX < 0 ? 1 : -1;
      setDrag(-direction * window.innerWidth * 0.55, true);
      const nextEntry = projectEntries[(activeProject + direction + projectEntries.length) % projectEntries.length];
      const nextArt = new Image();
      nextArt.src = nextEntry.image;
      const artReady = nextArt.decode ? nextArt.decode().catch(() => {}) : Promise.resolve();
      const wait = (ms) => new Promise((resolve) => { window.setTimeout(resolve, ms); });
      Promise.all([wait(170), Promise.race([artReady, wait(450)])]).then(() => {
        interactiveDisc.classList.add('is-dragging');
        interactiveDisc.style.setProperty('--drag-x', '0px');
        dragX = 0;
        renderProject(activeProject + direction, direction);
        window.requestAnimationFrame(() => interactiveDisc.classList.remove('is-dragging'));
      });
    } else {
      setDrag(0, true);
    }
  };
  projectStage.addEventListener('touchend', (event) => {
    if (!touchSwiping) return;
    touchSwiping = false;
    endSwipe(event.changedTouches[0].clientX - touchStartX);
  }, { passive: true });
  projectStage.addEventListener('touchcancel', () => { if (touchSwiping) { touchSwiping = false; setDrag(0, true); } }, { passive: true });

  trackDiscPointer(interactiveDisc, { translate: true });
}
document.querySelectorAll('.project-side').forEach((disc) => {
  trackDiscPointer(disc);
});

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

const copyEmailButton = document.querySelector('.copy-email');
if (copyEmailButton) {
  copyEmailButton.addEventListener('click', async () => {
    const email = 'mayden.prod@gmail.com';
    const status = document.querySelector('.copy-status');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email);
      } else {
        const helper = document.createElement('textarea');
        helper.value = email;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.append(helper);
        helper.select();
        document.execCommand('copy');
        helper.remove();
      }
      status.textContent = 'Copiado';
      copyEmailButton.setAttribute('aria-label', 'Correo copiado');
    } catch {
      status.textContent = 'Selecciona el email para copiarlo';
    }
  });
}

const contactForm = document.querySelector('#contact-form');
if (contactForm) {
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;
    const data = new FormData(contactForm);
    const subject = `Mensaje desde la web de MAYDEN: ${data.get('name')}`;
    const body = `Nombre: ${data.get('name')}\nEmail: ${data.get('email')}\n\nMensaje:\n${data.get('message')}`;
    const mailto = `mailto:mayden.prod@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    document.querySelector('.form-status').textContent = 'Abriendo tu aplicación de correo…';
    window.location.href = mailto;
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
