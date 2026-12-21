(() => {
  const view = document.querySelector('.view');
  const layer = view.querySelector('canvas');
  const ctx = layer.getContext('2d');
  if (!ctx || !('IntersectionObserver' in window)) return;

  // Coordinates use the native pixel grid of each illustration.
  const portrait = matchMedia('(max-width: 640px)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let timer;

  function paint() {
    const t = performance.now() / 1000;
    const [moon, tower, roof] = portrait.matches ? [93, 242, 163] : [283, 556, 148];
    ctx.clearRect(0, 0, layer.width, layer.height);
    for (let i = 0; i < 104; i++) {
      const row = (i * 43) % 79;
      const phase = i * 7.61 + t * (0.9 + (i % 7) * 0.13);
      const spread = 12 + row * 0.19;
      const x = moon + Math.round(spread * Math.sin(i * 5.37) + 2 * Math.cos(phase));
      const y = 257 + row + Math.round(Math.sin(phase));
      ctx.globalAlpha = (0.16 + 0.16 * Math.sin(phase)) * (1 - row / 125);
      ctx.fillStyle = i % 3 ? '#ffe4a8' : '#1f2940';
      ctx.fillRect(x, y, 2 + i % 6, 1);
    }

    // One lamp, confined to the west-facing windows.
    ctx.globalAlpha = 0.09 + 0.05 * Math.sin(t * 0.91) + 0.025 * Math.sin(t * 1.77);
    ctx.fillStyle = '#fff4bd';
    for (const x of [-33, -22]) ctx.fillRect(tower + x, roof + 10, 9, 15);
  }

  function sync() {
    clearInterval(timer);
    layer.hidden = still.matches || !visible || document.hidden;
    if (layer.hidden) return;
    layer.width = portrait.matches ? 346 : 800;
    layer.height = 410;
    paint();
    timer = setInterval(paint, 100);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(view);
  portrait.addEventListener('change', sync);
  still.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
})();
