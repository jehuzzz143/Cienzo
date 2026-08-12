export function initTilt() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  const frames = document.querySelectorAll('[data-tilt]');
  const maxTilt = 6;

  frames.forEach((frame) => {
    let raf = null;

    frame.addEventListener('mousemove', (e) => {
      const rect = frame.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;

      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        frame.style.transform = `perspective(900px) rotateX(${(-py * maxTilt).toFixed(2)}deg) rotateY(${(px * maxTilt).toFixed(2)}deg)`;
      });
    });

    frame.addEventListener('mouseleave', () => {
      if (raf) cancelAnimationFrame(raf);
      frame.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
    });
  });
}
