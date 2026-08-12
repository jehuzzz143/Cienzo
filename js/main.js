import { initLogoAnimation } from './modules/logoAnimation.js';
import { initNav } from './modules/nav.js';
import { initReveal } from './modules/reveal.js';
import { initMagnetic } from './modules/magnetic.js';
import { initTilt } from './modules/tilt.js';
import { initContactForm } from './modules/contactForm.js';
import { initCarousels } from './modules/carousel.js';

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initReveal();
  initMagnetic();
  initTilt();
  initContactForm();
  initLogoAnimation();
  initCarousels();
});
