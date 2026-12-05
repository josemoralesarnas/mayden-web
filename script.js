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
const routeCurtain = document.querySelector('.page-transition-curtain');
let routeTimer = null;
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
  clearTimeout(routeTimer);
  if (instant || !routeCurtain) { commit(); return; }
  document.body.classList.add('route-transitioning');
  routeCurtain.classList.remove('play');
  void routeCurtain.offsetWidth;
  routeCurtain.classList.add('play');
  routeTimer = setTimeout(() => {
    commit();
    routeTimer = setTimeout(() => {
      document.body.classList.remove('route-transitioning');
      routeCurtain.classList.remove('play');
    }, 300);
  }, 270);
};
routeLinks.forEach((link) => link.addEventListener('click', (event) => {
  const route = link.getAttribute('href')?.slice(1);
  if (!route || !routeViews.some((view) => view.dataset.route === route)) return;
  event.preventDefault();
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
const projectDiscTraces = [...document.querySelectorAll('.project-disc-traces path')];
const randomizeProjectDiscTraces = () => projectDiscTraces.forEach((path) => {
  const duration = 7 + Math.random() * 13;
  path.style.setProperty('--trace-duration', `${duration.toFixed(2)}s`);
  path.style.setProperty('--trace-delay', `${(-Math.random() * duration).toFixed(2)}s`);
  path.style.setProperty('--trace-offset', `${Math.round(Math.random() * 150)}`);
});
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
    note: card.querySelector('.single-note')?.textContent.trim() || '',
    year: Number(card.querySelector('.single-note')?.textContent.match(/20\d{2}/)?.[0] || 0),
    kind: 'SINGLE',
    previewKey: previewKeyForTitle(card.querySelector('.single-title')?.textContent.trim() || '')
  })),
  ...[...document.querySelectorAll('#album-carousel .album-tile')].map((card) => ({
    title: card.querySelector('h3')?.textContent.trim() || '',
    image: card.querySelector('img')?.getAttribute('src') || '',
    href: card.querySelector('.album-tile-hitarea')?.getAttribute('href') || '#',
    note: card.querySelector('.album-tile-info span')?.textContent.trim() || '',
    year: Number(card.querySelector('.album-tile-info span')?.textContent.match(/20\d{2}/)?.[0] || 0),
    kind: 'ÁLBUM',
    previewKey: previewKeyForTitle(card.querySelector('h3')?.textContent.trim() || '')
  }))
].filter((entry) => entry.title && entry.image && entry.href !== '#')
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
  randomizeProjectDiscTraces();
  const previous = projectEntries[(activeProject - 1 + projectEntries.length) % projectEntries.length];
  const next = projectEntries[(activeProject + 1) % projectEntries.length];
  projectTitle.textContent = project.title;
  projectCover.src = project.image;
  projectCover.alt = `Portada de ${project.title}`;
  if (projectLink) { projectLink.href = project.href; projectLink.setAttribute('aria-label', `Abrir ${project.title} en Listen`); }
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
    image.src = sideProject.image;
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
  let loadedCount = 0;
  if (preloadTotal) preloadTotal.textContent = String(images.length).padStart(2, '0');
  if (preloadCounter) preloadCounter.textContent = '00';
  const loadImage = (src) => new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.fetchPriority = 'low';
    let finished = false;
    const finish = async () => {
      if (finished) return;
      finished = true;
      if (image.decode) await image.decode().catch(() => {});
      loadedCount += 1;
      const percent = Math.round((loadedCount / images.length) * 100);
      if (preloadCounter) preloadCounter.textContent = String(loadedCount).padStart(2, '0');
      if (preloadPercent) preloadPercent.textContent = `${percent}%`;
      if (preloadProgress) preloadProgress.style.width = `${percent}%`;
      resolve();
    };
    image.onload = finish;
    image.onerror = finish;
    image.src = src;
    if (image.complete) finish();
  });
  for (let offset = 0; offset < images.length; offset += 3) {
    await Promise.all(images.slice(offset, offset + 3).map(loadImage));
  }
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
const interactiveDisc = document.querySelector('.project-disc-link');
const trackDiscPointer = (disc, { translate = false } = {}) => {
  let pointerBounds = null;
  let pendingPointer = null;
  let pointerFrame = 0;
  disc.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'touch') pointerBounds = disc.getBoundingClientRect();
  });
  disc.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    pendingPointer = event;
    if (pointerFrame) return;
    pointerFrame = window.requestAnimationFrame(() => {
      pointerFrame = 0;
      if (!pendingPointer) return;
      pointerBounds ||= disc.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (pendingPointer.clientX - pointerBounds.left) / pointerBounds.width));
      const y = Math.max(0, Math.min(1, (pendingPointer.clientY - pointerBounds.top) / pointerBounds.height));
      disc.style.setProperty('--tilt-x', `${((.5 - y) * 9).toFixed(2)}deg`);
      disc.style.setProperty('--tilt-y', `${((x - .5) * 13).toFixed(2)}deg`);
      if (translate) {
        disc.style.setProperty('--hover-x', `${((x - .5) * 14).toFixed(1)}px`);
        disc.style.setProperty('--hover-y', `${((y - .5) * -10).toFixed(1)}px`);
      }
      pendingPointer = null;
    });
  });
  disc.addEventListener('pointerleave', () => {
    if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    pendingPointer = null;
    pointerBounds = null;
    disc.style.setProperty('--tilt-x', '0deg');
    disc.style.setProperty('--tilt-y', '0deg');
    if (translate) {
      disc.style.setProperty('--hover-x', '0px');
      disc.style.setProperty('--hover-y', '0px');
    }
  });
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
  projectStage.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1) return;
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
    touchSwiping = false;
  }, { passive: true });
  projectStage.addEventListener('touchmove', (event) => {
    if (event.touches.length !== 1) return;
    const deltaX = event.touches[0].clientX - touchStartX;
    const deltaY = event.touches[0].clientY - touchStartY;
    if (Math.abs(deltaX) < 10 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    touchSwiping = true;
    event.preventDefault();
  }, { passive: false });
  projectStage.addEventListener('touchend', (event) => {
    if (!touchSwiping) return;
    const deltaX = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(deltaX) >= 48) {
      const direction = deltaX < 0 ? 1 : -1;
      renderProject(activeProject + direction, direction);
    }
    touchSwiping = false;
  }, { passive: true });
  projectStage.addEventListener('touchcancel', () => { touchSwiping = false; }, { passive: true });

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
  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartScroll = 0;
  let touchCarousel = null;
  let touchHorizontalDrag = false;
  const finishTouchCarousel = () => {
    if (!touchCarousel) return;
    touchCarousel.classList.remove('is-dragging');
    if (touchHorizontalDrag) {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 300);
    }
    touchCarousel = null;
    touchHorizontalDrag = false;
  };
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
  mediaCarousels.forEach((carousel) => {
    carousel.addEventListener('touchstart', (event) => {
      if (event.touches.length !== 1 || mediaPlayer?.classList.contains('is-expanded') || carousel.scrollWidth <= carousel.clientWidth || event.target.closest('button')) return;
      touchCarousel = carousel;
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
      touchStartScroll = carousel.scrollLeft;
      touchHorizontalDrag = false;
    }, { passive: true });
    carousel.addEventListener('touchmove', (event) => {
      if (touchCarousel !== carousel || event.touches.length !== 1) return;
      const deltaX = event.touches[0].clientX - touchStartX;
      const deltaY = event.touches[0].clientY - touchStartY;
      if (!touchHorizontalDrag && Math.abs(deltaX) > 8 && Math.abs(deltaX) > Math.abs(deltaY)) {
        touchHorizontalDrag = true;
        carousel.classList.add('is-dragging');
      }
      if (!touchHorizontalDrag) return;
      event.preventDefault();
      carousel.scrollLeft = touchStartScroll - deltaX;
    }, { passive: false });
    carousel.addEventListener('touchend', finishTouchCarousel, { passive: true });
    carousel.addEventListener('touchcancel', finishTouchCarousel, { passive: true });
  });
  window.addEventListener('pointermove', (event) => {
    if (activePointer !== event.pointerId || !dragCarousel) return;
    const delta = event.clientX - pointerStart;
    if (Math.abs(delta) > 5) wasDragged = true;
    dragCarousel.scrollLeft = scrollStart - delta;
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
