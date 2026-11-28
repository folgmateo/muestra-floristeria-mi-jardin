(() => {
  const root = document.documentElement;
  root.classList.add('js');

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // Reveal: una sola vez, con escalonado por hermanos.
  const reveals = [...document.querySelectorAll('[data-reveal]')];
  reveals.forEach((el) => {
    const siblings = el.parentElement ? [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal')) : [];
    el.style.setProperty('--d', `${Math.max(0, siblings.indexOf(el)) * 90}ms`);
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  // Parallax y anillo: un solo listener pasivo, leído con requestAnimationFrame.
  // Parallax escribe `translate`; el anillo escribe `transform` directo en su elemento
  // (no en una variable CSS: una variable en el padre recalcula estilos de todos los hijos).
  const depthEls = [...document.querySelectorAll('[data-depth]')];
  const ring = document.getElementById('ring');
  const productsSection = document.getElementById('productos');
  const isMobile = window.matchMedia('(max-width: 759px)');
  let manual = 0;      // giro manual con botones (grados)
  let ticking = false;
  let pageVisible = !document.hidden;

  function frame() {
    ticking = false;
    const vh = window.innerHeight;

    if (!reduce.matches) {
      const y = window.scrollY;
      const depthScale = isMobile.matches ? 0.5 : 1; // menos capas en móvil
      depthEls.forEach((el) => {
        const d = parseFloat(el.dataset.depth) * depthScale;
        // hero/blobs: el desplazamiento se mide desde el inicio de la página
        el.style.translate = `0 ${(y * d).toFixed(1)}px`;
      });
    }

    if (ring && productsSection && !reduce.matches) {
      const r = productsSection.getBoundingClientRect();
      const p = clamp((vh - r.top) / (vh + r.height), 0, 1); // 0 al entrar, 1 al salir
      ring.style.transform = `rotateY(${(p * 180 + manual).toFixed(1)}deg)`;
    }
  }

  function requestFrame() {
    if (!ticking && pageVisible) {
      ticking = true;
      requestAnimationFrame(frame);
    }
  }

  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame, { passive: true });
  frame();

  // Pausa cuando la pestaña no está visible.
  document.addEventListener('visibilitychange', () => {
    pageVisible = !document.hidden;
    document.body.classList.toggle('is-hidden', document.hidden);
    if (pageVisible) requestFrame();
  });

  // Botones del anillo: giran un arreglo (90 grados) con transición.
  if (ring) {
    const step = (dir) => {
      manual += dir * 90;
      ring.classList.add('is-snapping');
      requestFrame();
      clearTimeout(step.t);
      step.t = setTimeout(() => ring.classList.remove('is-snapping'), 850);
    };
    document.getElementById('ring-prev')?.addEventListener('click', () => step(1));
    document.getElementById('ring-next')?.addEventListener('click', () => step(-1));

    // Swipe horizontal en táctil; el scroll vertical no se bloquea.
    let x0 = null;
    ring.parentElement.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    ring.parentElement.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) step(dx > 0 ? 1 : -1);
      x0 = null;
    }, { passive: true });
  }

  // Inclinación de la foto del hero con el puntero (solo escritorio).
  const visual = document.getElementById('hero-visual');
  const heroPhoto = visual?.querySelector('.hero-photo');
  if (heroPhoto && fine.matches && !reduce.matches) {
    visual.addEventListener('pointermove', (e) => {
      const b = visual.getBoundingClientRect();
      const tx = (e.clientX - b.left) / b.width - 0.5;
      const ty = (e.clientY - b.top) / b.height - 0.5;
      heroPhoto.style.transform = `perspective(900px) rotateX(${(-ty * 5).toFixed(2)}deg) rotateY(${(tx * 6).toFixed(2)}deg)`;
    }, { passive: true });
    visual.addEventListener('pointerleave', () => { heroPhoto.style.transform = ''; });
  }

  // Horarios: resalta el día actual en hora de Guatemala (UTC-6, sin cambio de horario).
  const hoy = new Intl.DateTimeFormat('es-GT', { weekday: 'long', timeZone: 'America/Guatemala' })
    .format(new Date()).toLowerCase();
  document.querySelectorAll('[data-day]').forEach((row) => {
    if (row.dataset.day === hoy) row.classList.add('is-today');
  });

  // Movimiento reducido: sin transiciones JS, todo visible.
  const syncReduce = () => {
    root.classList.toggle('reduce', reduce.matches);
    if (reduce.matches) {
      depthEls.forEach((el) => { el.style.translate = ''; });
      if (ring) ring.style.transform = '';
      reveals.forEach((el) => el.classList.add('in'));
    }
  };
  syncReduce();
  reduce.addEventListener?.('change', syncReduce);
})();
