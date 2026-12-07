// Videoclips: un monitor con miniatura ligera (YouTube solo se carga al pulsar) y cintas para cambiar de canal
(() => {
  const root = document.querySelector('[data-vc]');
  if (!root) return;
  const screen = root.querySelector('[data-vc-screen]');
  const facadeTemplate = root.querySelector('[data-vc-facade]').cloneNode(true);
  const info = root.querySelector('.vc-info');
  const titleEl = root.querySelector('[data-vc-title]');
  const descEl = root.querySelector('[data-vc-desc]');
  const chEl = root.querySelector('[data-vc-ch]');
  const tapes = [...root.querySelectorAll('[data-vc-tape]')];

  const thumbFallback = (img, id) => {
    const check = () => {
      if (img.naturalWidth && img.naturalWidth <= 120 && !img.dataset.fallback) {
        img.dataset.fallback = '1';
        img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
      }
    };
    img.addEventListener('load', check);
    if (img.complete) check();
  };

  const play = (facade) => {
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${facade.dataset.ytId}?autoplay=1`;
    iframe.title = facade.dataset.ytTitle || 'Videoclip';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    facade.replaceWith(iframe);
    iframe.focus();
  };

  const wire = (facade) => {
    thumbFallback(facade.querySelector('img'), facade.dataset.ytId);
    facade.addEventListener('click', () => play(facade), { once: true });
  };
  wire(root.querySelector('[data-vc-facade]'));

  const select = (tape) => {
    if (tape.classList.contains('is-active')) return;
    const { ytId: id, title, desc, ch } = tape.dataset;
    tapes.forEach((t) => {
      const on = t === tape;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-pressed', String(on));
    });
    const facade = facadeTemplate.cloneNode(true);
    facade.dataset.ytId = id;
    facade.dataset.ytTitle = `${title} — videoclip`;
    facade.setAttribute('aria-label', `Reproducir el videoclip de ${title}`);
    facade.querySelector('img').src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
    facade.querySelector('[data-vc-osd-ch]').textContent = `CH ${ch}`;
    const current = screen.querySelector('[data-vc-facade], iframe');
    current.replaceWith(facade);
    wire(facade);
    chEl.textContent = `CH ${ch}`;
    titleEl.textContent = title;
    descEl.textContent = desc;
    [screen, info].forEach((el) => {
      const cls = el === screen ? 'is-switching' : 'is-changing';
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    });
    if (matchMedia('(max-width: 980px)').matches) screen.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  tapes.forEach((tape) => tape.addEventListener('click', () => select(tape)));
})();
