'use strict';

// Keep a local preview; the external Instagram player loads on request only.
document.querySelectorAll('.social-player[data-instagram]').forEach((container) => {
  const button = container.querySelector('button');
  const id = container.dataset.instagram;
  if (!button || !/^[A-Za-z0-9_-]+$/.test(id)) return;
  button.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = `https://www.instagram.com/reel/${id}/embed/`;
    frame.title = button.getAttribute('aria-label') || 'Instagram-Beitrag';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.setAttribute('allowfullscreen', '');
    container.replaceChildren(frame);
    frame.focus();
  }, { once: true });
});

// Illustrative bookings only: no customer data or connection to a live calendar.
const demo = document.querySelector('.booking-demo');
if (demo) {
  const filters = [...demo.querySelectorAll('[data-room-filter]')];
  const rows = [...demo.querySelectorAll('[data-room]')];
  const slots = [...demo.querySelectorAll('.booking-slot')];
  const detail = demo.querySelector('.booking-detail');
  filters.forEach((button) => {
    button.addEventListener('click', () => {
      const selected = button.dataset.roomFilter;
      filters.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      rows.forEach((row) => { row.hidden = selected !== 'alle' && row.dataset.room !== selected; });
      slots.forEach((item) => item.setAttribute('aria-pressed', 'false'));
      detail.textContent = selected === 'alle'
        ? 'Alle drei Räume im Überblick. Wähle eine Beispielbuchung für einen Einblick in meine Aufgaben.'
        : `${button.textContent.trim()} ausgewählt. Wähle eine Beispielbuchung für einen Einblick in meine Aufgaben.`;
    });
  });
  slots.forEach((button) => {
    button.addEventListener('click', () => {
      slots.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      detail.textContent = button.dataset.description;
    });
  });
}
