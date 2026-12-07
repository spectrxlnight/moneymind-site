(() => {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const phone = matchMedia('(max-width: 700px)');
  const overlay = document.querySelector('#overlay');
  function syncSheetViewport() {
    if (phone.matches && viewport.scale === 1) {
      overlay.style.setProperty('--mm-sheet-top', `${Math.round(viewport.offsetTop)}px`);
      overlay.style.setProperty('--mm-sheet-height', `${Math.floor(viewport.height)}px`);
    } else {
      overlay.style.removeProperty('--mm-sheet-top');
      overlay.style.removeProperty('--mm-sheet-height');
    }
  }
  viewport.addEventListener('resize', syncSheetViewport);
  viewport.addEventListener('scroll', syncSheetViewport);
  phone.addEventListener('change', syncSheetViewport);
  syncSheetViewport();
})();
