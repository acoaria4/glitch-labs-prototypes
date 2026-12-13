// Touch browsers can defer :active until the link opens. Show the press
// immediately and leave scrolling and navigation entirely to the browser.
for (const link of document.querySelectorAll('.collection-velvett, .index-velvett, .studio-velvett')) {
  const clear = () => link.removeAttribute('data-pressed');
  link.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.pointerType === 'touch') link.setAttribute('data-pressed', '');
  }, { passive: true });
  link.addEventListener('pointerup', clear);
  link.addEventListener('pointercancel', clear);
  window.addEventListener('pagehide', clear);
  window.addEventListener('blur', clear);
}
