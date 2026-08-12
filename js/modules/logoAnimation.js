/**
 * Particle-based C logo motion graphic.
 * Particles scatter across the canvas, then assemble into the brand C mark
 * (a thick ring with a right-facing gap + a small dot inside the gap),
 * then idle with subtle jitter, cursor parallax/repel, and scroll drift.
 */

const COLORS = ['#F8FAFC', '#38BDF8', '#2563EB', '#8B5CF6'];
const COLOR_WEIGHTS = [0.55, 0.28, 0.12, 0.05]; // mostly white, cyan accents, rare purple sparkle

function pickColor() {
  const r = Math.random();
  let acc = 0;
  for (let i = 0; i < COLOR_WEIGHTS.length; i++) {
    acc += COLOR_WEIGHTS[i];
    if (r <= acc) return COLORS[i];
  }
  return COLORS[0];
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function initLogoAnimation() {
  const canvas = document.getElementById('logo-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let particles = [];
  let rafId = null;
  let running = false;
  let visible = true;
  let startTime = null;
  let pointer = { x: -9999, y: -9999, active: false };
  let scrollOffset = 0;

  const isSmall = () => window.innerWidth < 720;

  function buildTargets(cx, cy, ringRadius) {
    const targets = [];

    const strokeWidth = ringRadius * 0.34;
    const innerR = ringRadius - strokeWidth / 2;
    const outerR = ringRadius + strokeWidth / 2;
    const centerR = ringRadius;

    // Gap faces right, centered on angle 0. Gap half-width in degrees.
    const gapHalf = 34;
    const startDeg = gapHalf;
    const endDeg = 360 - gapHalf;

    const bodyCount = isSmall() ? 150 : 230;
    const capCount = isSmall() ? 14 : 22;
    const dotCount = isSmall() ? 26 : 40;
    const ambientCount = isSmall() ? 26 : 48;

    // Arc body
    for (let i = 0; i < bodyCount; i++) {
      const deg = startDeg + (Math.random() * (endDeg - startDeg));
      const rad = (deg * Math.PI) / 180;
      const r = innerR + Math.random() * (outerR - innerR);
      targets.push({
        x: cx + Math.cos(rad) * r,
        y: cy + Math.sin(rad) * r,
        kind: 'ring',
      });
    }

    // Rounded caps at both ends of the arc
    [startDeg, endDeg].forEach((deg) => {
      const rad = (deg * Math.PI) / 180;
      const capCx = cx + Math.cos(rad) * centerR;
      const capCy = cy + Math.sin(rad) * centerR;
      for (let i = 0; i < capCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * (strokeWidth / 2);
        targets.push({
          x: capCx + Math.cos(a) * r,
          y: capCy + Math.sin(a) * r,
          kind: 'ring',
        });
      }
    });

    // Dot, centered in the gap
    const dotR = strokeWidth * 0.46;
    const dotCx = cx + centerR;
    const dotCy = cy;
    for (let i = 0; i < dotCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * dotR;
      targets.push({
        x: dotCx + Math.cos(a) * r,
        y: dotCy + Math.sin(a) * r,
        kind: 'dot',
      });
    }

    return { targets, ambientCount };
  }

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    seedParticles();
  }

  function seedParticles() {
    const cx = width / 2;
    const cy = height / 2;
    const ringRadius = Math.min(width, height) * 0.37;

    const { targets, ambientCount } = buildTargets(cx, cy, ringRadius);

    particles = targets.map((t, i) => {
      const startX = Math.random() * width;
      const startY = Math.random() * height;
      return {
        x: startX,
        y: startY,
        startX,
        startY,
        tx: t.x,
        ty: t.y,
        kind: t.kind,
        size: t.kind === 'dot' ? rand(1.4, 2.6) : rand(1.1, 2.4),
        color: pickColor(),
        delay: Math.random() * 900,
        duration: rand(1400, 2400),
        idlePhase: Math.random() * Math.PI * 2,
        idleSpeed: rand(0.6, 1.4),
        idleAmp: rand(1.5, 4),
        driftPhase: Math.random() * Math.PI * 2,
        ambient: false,
      };
    });

    // Ambient stray particles that never join the mark — keeps the field alive.
    for (let i = 0; i < ambientCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        startX: Math.random() * width,
        startY: Math.random() * height,
        tx: 0,
        ty: 0,
        kind: 'ambient',
        size: rand(0.8, 1.8),
        color: pickColor(),
        delay: 0,
        duration: 0,
        idlePhase: Math.random() * Math.PI * 2,
        idleSpeed: rand(0.2, 0.5),
        idleAmp: rand(20, 60),
        driftPhase: Math.random() * Math.PI * 2,
        ambient: true,
        vx: rand(-8, 8),
        vy: rand(-8, 8),
      });
    }
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function draw(elapsed) {
    ctx.clearRect(0, 0, width, height);

    const px = pointer.active ? pointer.x : width / 2;
    const py = pointer.active ? pointer.y : height / 2;
    const parallaxX = pointer.active ? ((pointer.x - width / 2) / width) * 14 : 0;
    const parallaxY = pointer.active ? ((pointer.y - height / 2) / height) * 14 : 0;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      let x, y;

      if (p.ambient) {
        const t = elapsed / 1000;
        x = p.startX + Math.cos(p.driftPhase + t * p.idleSpeed) * p.idleAmp;
        y = p.startY + Math.sin(p.driftPhase + t * p.idleSpeed * 0.8) * p.idleAmp;
        x = (x + width) % width;
        y = (y + height) % height;
      } else {
        const localT = reducedMotion ? 1 : Math.min(1, Math.max(0, (elapsed - p.delay) / p.duration));
        const eased = easeOutCubic(localT);
        const bx = p.startX + (p.tx - p.startX) * eased;
        const by = p.startY + (p.ty - p.startY) * eased;

        // Idle jitter kicks in once mostly assembled
        const jitterMix = localT;
        const t = elapsed / 1000;
        const jx = Math.sin(t * p.idleSpeed + p.idlePhase) * p.idleAmp * jitterMix;
        const jy = Math.cos(t * p.idleSpeed * 0.9 + p.idlePhase) * p.idleAmp * jitterMix;

        x = bx + jx + parallaxX;
        y = by + jy + parallaxY;

        // Pointer repel for tactile distortion
        if (pointer.active) {
          const dx = x - px;
          const dy = y - py;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const radius = 90;
          if (dist < radius && dist > 0.001) {
            const force = (1 - dist / radius) * 18;
            x += (dx / dist) * force;
            y += (dy / dist) * force;
          }
        }
      }

      ctx.beginPath();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.ambient ? 0.35 : 0.9;
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(ts) {
    if (!running) return;
    if (startTime === null) startTime = ts;
    const elapsed = ts - startTime;
    draw(elapsed);
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (running) return;
    running = true;
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
  }

  function onPointerLeave() {
    pointer.active = false;
  }

  let resizeTimer;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  }

  resize();
  window.addEventListener('resize', onResize);
  canvas.parentElement.addEventListener('pointermove', onPointerMove);
  canvas.parentElement.addEventListener('pointerleave', onPointerLeave);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (visible) start();
  });

  const hero = document.getElementById('top');
  if (hero && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visible = entry.isIntersecting;
          if (visible && !document.hidden) start();
          else stop();
        });
      },
      { threshold: 0.05 }
    );
    io.observe(hero);
  } else {
    start();
  }

  start();
}
