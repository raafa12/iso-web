// Animaciones al hacer scroll en la home. Todo funciona con atributos en el HTML:
//   data-reveal[="up|fade|mask|left|scale"]  aparece al entrar en pantalla (data-delay="ms" para escalonar)
//   data-parallax="0.15"                      se desplaza más lento/rápido que la página
//   data-fill                                 escribe --fill (0→1) según pasa por la pantalla (texto que se rellena)
//   data-progress                             escribe --p (0→1) mientras la sección cruza la pantalla
//   data-count="300"                          cuenta desde 0 al aparecer
//   data-marquee="1|-1"                       se mueve en horizontal con el scroll (sentido)
// Además: --sv en <html> = velocidad del scroll (para inclinar cintas) y la barra de progreso [data-scrollbar].
// Sin JS o con "reducir movimiento" todo se ve quieto y en su sitio.

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function scrollFx(root: ParentNode = document) {
  const html = document.documentElement;
  if (reduce()) {
    html.classList.add("fx-off");
    root.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => (el.textContent = el.dataset.count ?? el.textContent));
    return;
  }
  html.classList.add("fx");
  (window as unknown as { __fxReady: boolean }).__fxReady = true;

  // ---------- Aparecer al entrar ----------
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        const d = Number(el.dataset.delay || 0);
        if (d) el.style.transitionDelay = `${d}ms`;
        el.classList.add("is-in");
        if (el.dataset.count) countUp(el);
        io.unobserve(el);
      }
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
  );
  // data-early: aparece en cuanto asoma (incluso un poco antes de entrar en pantalla)
  const ioEarly = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        const d = Number(el.dataset.delay || 0);
        if (d) el.style.transitionDelay = `${d}ms`;
        el.classList.add("is-in");
        ioEarly.unobserve(el);
      }
    },
    { rootMargin: "0px 0px 15% 0px", threshold: 0 },
  );
  root.querySelectorAll<HTMLElement>("[data-reveal], [data-count]").forEach((el) =>
    (el.hasAttribute("data-early") ? ioEarly : io).observe(el),
  );

  // ---------- Efectos ligados a la posición ----------
  const parallax = Array.from(root.querySelectorAll<HTMLElement>("[data-parallax]"));
  const fills = Array.from(root.querySelectorAll<HTMLElement>("[data-fill]"));
  const progress = Array.from(root.querySelectorAll<HTMLElement>("[data-progress]"));
  const marquees = Array.from(root.querySelectorAll<HTMLElement>("[data-marquee]"));
  const bar = root.querySelector<HTMLElement>("[data-scrollbar]");
  const small = window.matchMedia("(max-width: 760px)");

  let lastY = window.scrollY;
  let sv = 0; // velocidad suavizada
  let raf = 0;

  const frame = () => {
    raf = 0;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const dy = y - lastY;
    lastY = y;
    sv += (dy - sv) * 0.2;
    if (Math.abs(sv) < 0.05) sv = 0;
    html.style.setProperty("--sv", sv.toFixed(2));

    for (const el of parallax) {
      const r = (el.parentElement ?? el).getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const speed = Number(el.dataset.parallax) * (small.matches ? 0.6 : 1);
      const off = (r.top + r.height / 2 - vh / 2) * speed;
      el.style.transform = `translate3d(0, ${off.toFixed(1)}px, 0)`;
    }
    for (const el of fills) {
      const r = el.getBoundingClientRect();
      // empieza a rellenarse al entrar por abajo y termina cuando llega al 65 % de la pantalla
      const f = clamp((vh - r.top) / (vh * 0.35), 0, 1);
      el.style.setProperty("--fill", f.toFixed(3));
    }
    for (const el of progress) {
      const r = el.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height), 0, 1);
      el.style.setProperty("--p", p.toFixed(3));
    }
    for (const el of marquees) {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      const dir = Number(el.dataset.marquee || 1);
      const t = (vh - r.top) / (vh + r.height); // 0 → 1 mientras cruza la pantalla
      el.style.transform = `translate3d(${(dir * (t - 0.5) * -30).toFixed(2)}%, 0, 0)`;
      el.style.setProperty("--sy", String(Math.round(y * dir)));
    }
    if (bar) {
      const max = document.documentElement.scrollHeight - vh;
      bar.style.transform = `scaleX(${max > 0 ? (y / max).toFixed(4) : 0})`;
    }
    // sigue un poco más para que la velocidad vuelva a 0 con suavidad
    if (sv !== 0) raf = requestAnimationFrame(frame);
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", kick);
  frame();
}

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

function countUp(el: HTMLElement) {
  const to = Number(el.dataset.count);
  if (!Number.isFinite(to)) return;
  const dur = 1400;
  const t0 = performance.now();
  const step = (now: number) => {
    const k = clamp((now - t0) / dur, 0, 1);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = String(Math.round(to * e));
    if (k < 1) requestAnimationFrame(step);
  };
  el.textContent = "0";
  requestAnimationFrame(step);
}
