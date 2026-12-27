(() => {
  const language = document.querySelector('.locale select');
  language?.addEventListener('change', () => {
    location.assign(language.value + location.search + location.hash);
  });
  window.addEventListener('pageshow', () => {
    if (language) language.value = language.querySelector('[selected]').value;
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = ['#79dccc', '#ffbd61', '#f78761', '#56afcb'];
  // Use the click position, never a pointerdown, so scrolling on a phone stays quiet.
  document.addEventListener('click', event => {
    if (reduced.matches || !event.detail || event.button !== 0 || !Element.prototype.animate ||
        event.target.closest('input, textarea, select, .locale, [contenteditable]')) return;
    const layer = document.createElement('div');
    layer.className = 'click-sparks';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;overflow:hidden;z-index:2147483001;pointer-events:none';
    document.body.append(layer);
    const phase = Math.random() * Math.PI;
    for (let i = 0; i < 10; i++) {
      const pixel = document.createElement('i');
      const angle = i * Math.PI / 5 + phase;
      const radius = 22 + Math.random() * 22;
      const dx = Math.round(Math.cos(angle) * radius);
      const dy = Math.round(Math.sin(angle) * radius);
      const size = i % 3 ? 4 : 6;
      pixel.style.cssText = 'position:absolute;background:' + colors[i % colors.length] +
        ';width:' + size + 'px;height:' + size + 'px;left:' + (event.clientX - size / 2) +
        'px;top:' + (event.clientY - size / 2) + 'px';
      layer.append(pixel);
      pixel.animate([
        { transform: 'translate(0,0)' },
        { transform: 'translate(' + dx + 'px,' + dy + 'px)', offset: 0.65, opacity: 1 },
        { transform: 'translate(' + dx * 1.1 + 'px,' + (dy + 10) + 'px) scale(.25)', opacity: 0 }
      ], { duration: 460, easing: 'cubic-bezier(.22,.7,.36,1)', fill: 'forwards' });
    }
    setTimeout(() => layer.remove(), 490);
  }, { passive: true });
})();
