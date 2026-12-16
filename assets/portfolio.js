'use strict';

// External players load only after a deliberate visitor action.
document.querySelectorAll('.youtube-player[data-video]').forEach((container) => {
  const button = container.querySelector('button');
  if (!button) return;
  button.addEventListener('click', () => {
    const videoId = container.dataset.video;
    if (!/^[\w-]{11}$/.test(videoId)) return;
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`;
    frame.title = button.getAttribute('aria-label') || 'YouTube-Video';
    frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allowFullscreen = true;
    container.replaceChildren(frame);
    frame.focus();
  }, { once: true });
});

// Native dialog supplies focus handling and Escape support; image links work
// independently when JavaScript or the dialog API is unavailable.
const lightbox = document.querySelector('.lightbox');
if (lightbox && typeof lightbox.showModal === 'function') {
  const image = lightbox.querySelector('img');
  const caption = lightbox.querySelector('.lightbox-caption');
  const close = lightbox.querySelector('.lightbox-close');
  document.querySelectorAll('a.enlarge').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      image.src = link.href;
      image.alt = link.querySelector('img')?.alt || '';
      caption.textContent = link.dataset.caption || image.alt;
      lightbox.showModal();
    });
  });
  close.addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', (event) => {
    if (event.target !== lightbox) return;
    const rect = lightbox.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) lightbox.close();
  });
}
