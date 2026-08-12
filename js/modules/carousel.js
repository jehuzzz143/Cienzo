function pad(n) {
  return String(n + 1).padStart(2, '0');
}

function setupCarousel(group) {
  const carousel = group.querySelector('[data-carousel]');
  const track = group.querySelector('[data-track]');
  const slides = Array.from(group.querySelectorAll('[data-slide]'));
  const prevBtn = group.querySelector('[data-prev]');
  const nextBtn = group.querySelector('[data-next]');
  const currentEl = group.querySelector('[data-current]');
  const totalEl = group.querySelector('[data-total]');
  const dotsWrap = group.querySelector('[data-dots]');
  if (!carousel || !track || !slides.length) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const DRAG_ENGAGE_PX = 6;

  let index = 0;
  let pointerId = null;
  let dragging = false;
  let dragStartX = 0;
  let dragDelta = 0;

  if (totalEl) totalEl.textContent = String(slides.length).padStart(2, '0');

  const dots = slides.map((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel__dot';
    dot.setAttribute('aria-label', `Go to project ${i + 1}`);
    dot.addEventListener('click', () => goTo(i));
    dotsWrap?.appendChild(dot);
    return dot;
  });

  function render(withTransition = true) {
    track.style.transition = withTransition && !reducedMotion ? '' : 'none';
    track.style.transform = `translateX(-${index * 100}%)`;

    slides.forEach((slide, i) => {
      slide.setAttribute('aria-hidden', String(i !== index));
    });

    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
    if (currentEl) currentEl.textContent = pad(index);
  }

  function goTo(i) {
    index = (i + slides.length) % slides.length;
    render();
  }

  prevBtn?.addEventListener('click', () => goTo(index - 1));
  nextBtn?.addEventListener('click', () => goTo(index + 1));

  carousel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
  });

  // Only engage drag once the pointer has actually moved past a small
  // threshold. Capturing the pointer (and blocking) on every press would
  // stop the browser from ever firing `click` on links/buttons inside the
  // slide — a plain tap must pass through untouched.
  carousel.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    pointerId = e.pointerId;
    dragging = false;
    dragStartX = e.clientX;
    dragDelta = 0;
  });

  carousel.addEventListener('pointermove', (e) => {
    if (pointerId === null || e.pointerId !== pointerId) return;
    dragDelta = e.clientX - dragStartX;

    if (!dragging) {
      if (Math.abs(dragDelta) < DRAG_ENGAGE_PX) return;
      dragging = true;
      track.style.transition = 'none';
      carousel.setPointerCapture(pointerId);
    }

    const percent = (dragDelta / carousel.clientWidth) * 100;
    track.style.transform = `translateX(calc(-${index * 100}% + ${percent}%))`;
  });

  function endDrag(e) {
    if (pointerId === null || (e && e.pointerId !== pointerId)) return;
    const wasDragging = dragging;
    pointerId = null;
    dragging = false;

    if (!wasDragging) return;

    const threshold = carousel.clientWidth * 0.15;
    if (dragDelta > threshold) {
      goTo(index - 1);
    } else if (dragDelta < -threshold) {
      goTo(index + 1);
    } else {
      render();
    }
  }

  carousel.addEventListener('pointerup', endDrag);
  carousel.addEventListener('pointercancel', endDrag);
  carousel.addEventListener('pointerleave', (e) => { if (dragging) endDrag(e); });

  window.addEventListener('resize', () => render(false));

  render(false);
}

export function initCarousels() {
  document.querySelectorAll('[data-carousel-group]').forEach(setupCarousel);
}
