// Placeholder handler: validates client-side and confirms receipt in the UI.
// Wire `action`/fetch to a real endpoint (e.g. Formspree, a serverless function,
// or Supabase) before launch — no submissions are sent anywhere yet.
export function initContactForm() {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  if (!form || !status) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const submitBtn = form.querySelector('.form-submit');
    submitBtn.disabled = true;
    status.textContent = 'Sending…';

    window.setTimeout(() => {
      status.textContent = "Thanks — this form isn't connected to a live inbox yet. Email hello@cienzo.dev directly for now.";
      submitBtn.disabled = false;
      form.reset();
    }, 600);
  });
}
