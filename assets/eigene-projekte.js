'use strict';

// The thumbnails are ordinary links, including when JavaScript is unavailable.
(() => {
  const viewer = document.querySelector('.personal-viewer');
  if (!viewer || typeof viewer.showModal !== 'function') return;
  const count = viewer.querySelector('.personal-count');
  const media = viewer.querySelector('.personal-media');
  const original = viewer.querySelector('.personal-original');
  const instagramLabel = original.firstChild;
  let group = [];
  let current = 0;

  function clearMedia() {
    const video = media.querySelector('video');
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    media.replaceChildren();
  }

  function display(index) {
    clearMedia();
    current = (index + group.length) % group.length;
    const link = group[current];
    count.textContent = (current + 1) + ' / ' + group.length;
    viewer.classList.toggle('show-carousel', link.hasAttribute('data-carousel'));

    // Some reels only offer “Watch on Instagram”. Keep those covers in their
    // original aspect ratio and link straight to the reel.
    if (link.hasAttribute('data-external')) {
      const profile = link.closest('.channel').querySelector('.personal-profile');
      original.href = profile.href;
      original.setAttribute('aria-label', profile.getAttribute('aria-label'));
      instagramLabel.textContent = profile.textContent.trim();
      const cover = document.createElement('a');
      cover.href = link.href;
      cover.rel = 'noopener noreferrer';
      cover.target = '_blank';
      cover.className = 'personal-cover';
      cover.setAttribute('aria-label', link.getAttribute('aria-label'));
      const image = link.querySelector('img').cloneNode();
      image.loading = 'eager';
      const play = document.createElement('span');
      play.append(link.querySelector('svg').cloneNode(true), 'Reel auf Instagram ansehen');
      cover.append(image, play);
      media.replaceChildren(cover);
      return;
    }

    original.href = link.href;
    instagramLabel.textContent = 'Instagram';
    original.setAttribute('aria-label', 'Originalbeitrag auf Instagram öffnen');
    if (link.dataset.video) {
      const video = document.createElement('video');
      video.setAttribute('aria-label', link.dataset.title);
      video.poster = link.querySelector('img').src;
      video.controls = true;
      video.playsInline = true;
      video.src = link.dataset.video;
      media.append(video);
      // Play only after a click or keyboard selection. Keep the controls
      // visible on browsers that require another tap to start playback.
      video.play().catch(() => {});
      return;
    }

    const frame = document.createElement('iframe');
    frame.title = link.dataset.title + ' – Instagram';
    frame.src = new URL('embed/', link.href).href;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    media.replaceChildren(frame);
  }

  for (const strip of document.querySelectorAll('.personal-posts')) {
    const posts = [...strip.querySelectorAll('.personal-post')];
    posts.forEach((post, index) => {
      if (post.hasAttribute('data-external')) return;
      post.setAttribute('aria-haspopup', 'dialog');
      post.setAttribute('aria-controls', viewer.id);
      post.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
        event.preventDefault();
        group = posts;
        viewer.showModal();
        display(index);
      });
    });
  }

  viewer.querySelector('.personal-previous').addEventListener('click', () => display(current - 1));
  viewer.querySelector('.personal-next').addEventListener('click', () => display(current + 1));
  viewer.querySelector('.personal-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('keydown', event => {
    if (event.target.tagName === 'VIDEO' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'ArrowLeft') display(current - 1);
    if (event.key === 'ArrowRight') display(current + 1);
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const b = viewer.getBoundingClientRect();
    if (event.clientX < b.left || event.clientX > b.right ||
        event.clientY < b.top || event.clientY > b.bottom) viewer.close();
  });
  viewer.addEventListener('close', clearMedia);
})();
