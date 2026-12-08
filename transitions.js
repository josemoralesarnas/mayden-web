// Transiciones temáticas entre páginas: cada destino tiene su propia escena cromada Y2K.
// La escena tapa la pantalla, se cambia de página por debajo (commit) y la escena se retira.
// script.js llama a window.maydenRouteFX(ruta, commit); si devuelve false usa la transición genérica.
(() => {
  const STAR = 'assets/logos/mayden-star-180.png';
  const list = (items, fn) => items.map(fn).join('');
  const dots = '<span class="rfx-dots"><i></i><i></i><i></i></span>';

  const scenes = {
    // Inicio: un CD con la portada actual entra rodando, gira y sigue deslizándose; al salir arrastra la nueva página.
    inicio: {
      cover: 520,
      out: 560,
      html: () => '<div class="rfx-disc"><div class="rfx-disc-spin"><img alt=""><i class="rfx-disc-grooves"></i></div><i class="rfx-disc-gloss"></i><i class="rfx-disc-hole"></i></div>',
      setup: (el) => {
        const cover = document.querySelector('[data-project-cover]');
        const img = el.querySelector('.rfx-disc-spin img');
        img.src = cover?.currentSrc || cover?.src || 'assets/web/PLEGARIA - cover.webp';
      }
    },
    // Producción: la pantalla del DAW abriendo la sesión, con pistas cargándose y barra de progreso.
    produccion: {
      cover: 860,
      out: 400,
      html: () => {
        const lanes = [
          ['KICK', [[2, 14], [22, 14], [42, 14], [62, 14], [82, 14]]],
          ['808', [[2, 36], [42, 36], [82, 16]]],
          ['VOX', [[12, 26], [44, 18], [68, 30]]],
          ['SYNTH', [[2, 56], [62, 34]]],
          ['FX', [[30, 8], [70, 10]]]
        ];
        const rows = list(lanes, ([name, clips], i) => `<div class="rfx-lane" style="--i:${i}"><b>${name}</b><span>${list(clips, ([l, w], j) => `<i style="--l:${l}%;--w:${w}%;--j:${i * 2 + j}"></i>`)}</span></div>`);
        return `<div class="rfx-win rfx-daw"><div class="rfx-bar">${dots}<span>MAYDEN.DAW — sesión.mdn</span><em>48 kHz · 24 bit</em></div><div class="rfx-daw-body"><div class="rfx-ruler">${list([1, 2, 3, 4, 5, 6, 7, 8], (n) => `<span>${n}</span>`)}</div>${rows}<i class="rfx-playhead"></i></div><div class="rfx-load"><span data-rfx-step>ABRIENDO SESIÓN…</span><b data-rfx-pct>0%</b><div class="rfx-load-bar"><i></i></div></div></div>`;
      },
      setup: (el, run) => {
        const pct = el.querySelector('[data-rfx-pct]');
        const step = el.querySelector('[data-rfx-step]');
        const steps = ['ABRIENDO SESIÓN…', 'CARGANDO PLUGINS…', 'RENDERIZANDO PISTAS…', 'LISTO ✓'];
        const total = run.cover * 0.86;
        const start = performance.now();
        const tick = (now) => {
          if (!el.isConnected) return;
          const t = Math.min(1, (now - start) / total);
          const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
          const value = Math.round(eased * 100);
          pct.textContent = `${value}%`;
          step.textContent = steps[Math.min(steps.length - 1, Math.floor(value / 34))];
          if (t < 1) run.frame = requestAnimationFrame(tick);
        };
        run.frame = requestAnimationFrame(tick);
      }
    },
    // Identidad: el carnet holográfico gira hacia la cámara, se escanea y queda verificado.
    identidad: {
      cover: 720,
      out: 440,
      html: () => `<div class="rfx-card"><div class="rfx-card-top"><img src="${STAR}" alt=""><span>MAYDEN · ARTIST ID</span><em>Nº 0001</em></div><div class="rfx-card-main"><div class="rfx-card-photo"><img src="${STAR}" alt=""></div><div class="rfx-card-lines"><b>MAYDEN</b><i></i><i></i><i></i></div></div><div class="rfx-card-code"></div><i class="rfx-card-holo"></i><i class="rfx-card-scan"></i></div><div class="rfx-stamp">IDENTIDAD VERIFICADA ✓</div>`
    },
    // Videoclips: la tele se enciende (línea CRT), estática con OSD de MAYDEN TV y se apaga revelando la página.
    videoclips: {
      cover: 640,
      out: 420,
      html: () => '<div class="rfx-tv"><i class="rfx-noise"></i><i class="rfx-tracking"></i><div class="rfx-osd"><span>CH 03</span><span>MAYDEN TV</span></div><div class="rfx-osd rfx-osd-play"><span>▶ PLAY</span><span>SP 0:00:00</span></div></div>'
    },
    // Merch: baja la persiana cromada de MAYDEN.STORE, se enciende el letrero OPEN y la persiana sube.
    merch: {
      cover: 600,
      out: 520,
      html: () => `<div class="rfx-shutter"><i class="rfx-shutter-handle"></i></div><div class="rfx-sign"><img src="${STAR}" alt=""><b>MAYDEN.STORE</b><span><i></i>OPEN</span></div>`
    },
    // Contacto: se abre la ventana MAYDEN.MSG, alguien escribe y el mensaje sale con doble check.
    contacto: {
      cover: 760,
      out: 400,
      html: () => `<div class="rfx-win rfx-msg"><div class="rfx-bar">${dots}<span>MAYDEN.MSG — Nuevo mensaje</span><img src="assets/logos/mayden-star-32.png" alt=""></div><div class="rfx-msg-body"><div class="rfx-bubble rfx-bubble-in"><span class="rfx-typing"><i></i><i></i><i></i></span></div><div class="rfx-bubble rfx-bubble-me"><i class="rfx-line"></i><i class="rfx-line rfx-line-short"></i></div><div class="rfx-msg-status">ENVIADO ✓✓</div></div></div>`
    }
  };
  scenes.discografia = scenes.inicio;

  let active = null;
  const finish = () => {
    if (!active) return;
    const run = active;
    active = null;
    run.timers.forEach(clearTimeout);
    cancelAnimationFrame(run.frame);
    if (!run.done) run.commit();
    run.el.remove();
  };

  window.maydenRouteFX = (route, commit) => {
    const scene = scenes[route];
    if (!scene) return false;
    finish();
    const el = document.createElement('div');
    el.className = 'route-fx';
    el.dataset.fx = route;
    el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--in', `${scene.cover}ms`);
    el.style.setProperty('--out', `${scene.out}ms`);
    el.innerHTML = `<i class="rfx-panel"></i>${scene.html()}`;
    const run = { el, commit, done: false, timers: [], frame: 0, cover: scene.cover };
    active = run;
    scene.setup?.(el, run);
    document.body.append(el);
    run.timers.push(setTimeout(() => {
      run.done = true;
      commit();
      el.classList.add('is-out');
    }, scene.cover));
    run.timers.push(setTimeout(() => { if (active === run) finish(); }, scene.cover + scene.out + 60));
    return true;
  };
})();
