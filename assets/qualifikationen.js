'use strict';

// Old CV links may point directly into collapsed additional evidence.
function showLinkedEvidence() {
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const target = id && document.getElementById(id);
  if (!target) return;
  let node = target;
  while (node) {
    if (node.tagName === 'DETAILS') node.open = true;
    node = node.parentElement;
  }
  target.scrollIntoView({ behavior: 'instant', block: 'start' });
}
showLinkedEvidence();
window.addEventListener('hashchange', showLinkedEvidence);
