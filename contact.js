// Contacto: ventana MAYDEN.MSG. Envía por FormSubmit (AJAX) y, si falla, ofrece abrir el correo
(() => {
  const root = document.querySelector('[data-cnt]');
  if (!root) return;
  const EMAIL = 'mayden.prod@gmail.com';
  // Clave pública de Web3Forms (web3forms.com). Sin clave se usa FormSubmit como alternativa
  const WEB3FORMS_KEY = '3275a77f-a37b-4b06-9047-0680cc832d84';
  const ENDPOINT = WEB3FORMS_KEY ? 'https://api.web3forms.com/submit' : `https://formsubmit.co/ajax/${EMAIL}`;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Copiar email
  const copyBtn = root.querySelector('[data-cnt-copy]');
  const copyStatus = root.querySelector('[data-cnt-copy-status]');
  copyBtn?.addEventListener('click', async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(EMAIL);
      } else {
        const helper = Object.assign(document.createElement('textarea'), { value: EMAIL });
        helper.style.cssText = 'position:fixed;opacity:0';
        document.body.append(helper);
        helper.select();
        document.execCommand('copy');
        helper.remove();
      }
      copyStatus.textContent = 'Copiado';
      copyBtn.classList.add('is-copied');
      setTimeout(() => { copyStatus.textContent = 'Copiar'; copyBtn.classList.remove('is-copied'); }, 2200);
    } catch {
      copyStatus.textContent = 'Selecciónalo';
    }
  });

  const form = root.querySelector('#contact-form');
  const win = root.querySelector('.cnt-window');
  const status = root.querySelector('[data-cnt-status]');
  const button = form.querySelector('.cnt-button');
  const label = form.querySelector('.cnt-button-label');
  const done = root.querySelector('[data-cnt-done]');
  const doneText = root.querySelector('[data-cnt-done-text]');
  const count = root.querySelector('[data-cnt-count]');
  const textarea = form.elements.message;
  const defaultStatus = status.textContent;

  const updateCount = () => { count.textContent = `${textarea.value.length} / ${textarea.maxLength}`; };
  textarea.addEventListener('input', updateCount);
  updateCount();

  const setStatus = (html, kind = '') => {
    status.innerHTML = html;
    status.dataset.kind = kind;
  };

  // Validación propia (mensajes en español, campo marcado)
  const messages = {
    name: 'Escribe tu nombre.',
    email: 'Revisa tu email: lo necesito para responderte.',
    message: 'El mensaje es un poco corto (mínimo 10 caracteres).',
  };
  const validate = () => {
    let first = null;
    ['name', 'email', 'message'].forEach((key) => {
      const field = form.elements[key];
      field.value = field.value.trimStart();
      const ok = field.checkValidity() && field.value.trim().length > 0;
      field.closest('.cnt-field').classList.toggle('is-invalid', !ok);
      field.setAttribute('aria-invalid', String(!ok));
      if (!ok && !first) first = key;
    });
    if (first) {
      setStatus(messages[first], 'error');
      form.elements[first].focus();
      return false;
    }
    return true;
  };
  form.addEventListener('input', (event) => {
    const wrap = event.target.closest('.cnt-field');
    if (wrap?.classList.contains('is-invalid') && event.target.checkValidity()) {
      wrap.classList.remove('is-invalid');
      event.target.setAttribute('aria-invalid', 'false');
      if (status.dataset.kind === 'error') setStatus(defaultStatus);
    }
  });

  const mailtoLink = (data) => {
    const subject = `[${data.motivo}] Mensaje desde la web de MAYDEN: ${data.name}`;
    const body = `Nombre: ${data.name}\nEmail: ${data.email}\nMotivo: ${data.motivo}\n\n${data.message}`;
    return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const setBusy = (busy) => {
    win.classList.toggle('is-sending', busy);
    button.disabled = busy;
    label.textContent = busy ? 'Enviando…' : 'Enviar mensaje';
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validate()) return;
    const raw = Object.fromEntries(new FormData(form));
    if (raw._honey) return; // bot
    const data = {
      name: raw.name.trim(),
      email: raw.email.trim(),
      motivo: raw.motivo || 'Otro',
      message: raw.message.trim(),
    };

    setBusy(true);
    setStatus('Transmitiendo mensaje…');
    const started = performance.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          ...(WEB3FORMS_KEY ? { access_key: WEB3FORMS_KEY, from_name: 'Web MAYDEN', botcheck: '' } : { _replyto: data.email, _template: 'table', _captcha: 'false', _honey: '' }),
          Nombre: data.name,
          email: data.email,
          Motivo: data.motivo,
          Mensaje: data.message,
          [WEB3FORMS_KEY ? 'subject' : '_subject']: `[${data.motivo}] Nuevo mensaje de ${data.name} · web MAYDEN`,
        }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      const json = await res.json().catch(() => ({}));
      if (!res.ok || String(json.success) !== 'true') throw new Error(json.message || `HTTP ${res.status}`);

      // Deja ver la barra de progreso completa un instante
      const wait = reduced ? 0 : Math.max(0, 900 - (performance.now() - started));
      await new Promise((r) => setTimeout(r, wait));
      done.style.minHeight = `${form.offsetHeight}px`;
      win.classList.add('is-done');
      doneText.textContent = `Gracias, ${data.name}. Te responderé a ${data.email} lo antes posible.`;
      form.hidden = true;
      done.hidden = false;
      done.focus({ preventScroll: true });
      form.reset();
      updateCount();
    } catch (error) {
      console.warn('[contacto] envío fallido:', error);
      const link = mailtoLink(data);
      const pending = /activ/i.test(error.message);
      setStatus(`${pending ? 'El formulario se está activando.' : 'No se ha podido enviar ahora mismo.'} <a href="${link}">Ábrelo en tu app de correo</a> (ya va relleno) o escribe a ${EMAIL}.`, 'error');
    } finally {
      setBusy(false);
    }
  });

  root.querySelector('[data-cnt-again]')?.addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    win.classList.remove('is-done');
    setStatus(defaultStatus);
    form.elements.name.focus();
  });

  // Entrada suave al hacer scroll
  const items = root.querySelectorAll('.cnt-intro, .cnt-window');
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => { el.dataset.reveal = ''; io.observe(el); });
  }
})();
