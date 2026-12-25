// Sends data through the pipeline diagrams, in the order the real thing runs:
// once when a diagram first comes into view, and again when it's pointed at or tapped.
(function () {
  'use strict';

  const SVG = 'http://www.w3.org/2000/svg';
  const STEP = 750;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  function run(svg) {
    if (still.matches || svg.dataset.running) return;
    svg.dataset.running = 'yes';
    const dots = [...svg.querySelectorAll('[data-step]')].map((path) => {
      const dot = document.createElementNS(SVG, 'circle');
      dot.setAttribute('class', 'record');
      dot.setAttribute('r', '4.5');
      dot.setAttribute('visibility', 'hidden');
      svg.append(dot);
      return { dot, path, length: path.getTotalLength(), from: (path.dataset.step - 1) * STEP };
    });
    const end = Math.max(...dots.map((d) => d.from)) + STEP;
    let start;

    requestAnimationFrame(function frame(now) {
      start ??= now;
      const passed = now - start;
      for (const { dot, path, length, from } of dots) {
        const t = (passed - from) / STEP;
        const moving = t >= 0 && t <= 1;
        dot.setAttribute('visibility', moving ? 'visible' : 'hidden');
        if (!moving) continue;
        const at = path.getPointAtLength(length * (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2));
        dot.setAttribute('cx', at.x);
        dot.setAttribute('cy', at.y);
      }
      if (passed < end) return requestAnimationFrame(frame);
      dots.forEach(({ dot }) => dot.remove());
      delete svg.dataset.running;
    });
  }

  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      seen.unobserve(target);
      run(target);
    }
  }, { threshold: 0.8 });

  for (const svg of document.querySelectorAll('.plate svg')) {
    seen.observe(svg);
    svg.addEventListener('pointerenter', () => run(svg));
    svg.addEventListener('click', () => run(svg));
  }
})();
