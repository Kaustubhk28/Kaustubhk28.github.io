// Shows one section at a time, as if each were its own page. Without JavaScript it is one long page,
// and links such as #projects work either way.
(function () {
  'use strict';

  const html = document.documentElement;
  html.classList.add('paged');
  html.dataset.page = location.hash ? 'finding' : 'home'; // style.css hides the rest until the page is ready
  history.scrollRestoration = 'manual';

  function start() {
    const home = document.getElementById('home');
    const footer = document.getElementById('contact');
    const sections = [...document.querySelectorAll('main > section')];
    const links = [...document.querySelectorAll('.top nav a')];
    const name = document.title;
    const seen = new Map(); // how far down each page was, for the Back button
    let current = null;
    let clicked = false;

    function show() {
      const id = location.hash.slice(1);
      const target = id ? document.getElementById(id) : null;
      const section = target?.closest('main > section') || home;
      if (current !== null) seen.set(current, window.scrollY);
      current = id;

      for (const one of sections) one.hidden = one !== section;
      html.dataset.page = section.id;
      for (const link of links) {
        if (link.getAttribute('href') === `#${section.id}`) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
      const heading = section.querySelector('h1, h2');
      document.title = section === home ? name : `${heading.textContent}, Kaustubh Sunil Khedekar`;
      if (section === home) window.dispatchEvent(new Event('resize')); // the star chart can't draw while it's hidden

      window.scrollTo({ top: clicked ? 0 : seen.get(id) || 0, behavior: 'instant' });
      if (target === footer || (target && section !== home && target !== section)) target.scrollIntoView({ behavior: 'instant' });
      if (clicked) focus(heading);
      clicked = false;
    }

    // Moves a screen reader or keyboard to the new page.
    function focus(node) {
      node.tabIndex = -1;
      node.focus({ preventScroll: true });
    }

    document.addEventListener('click', (event) => {
      const href = event.target.closest('a[href^="#"]')?.getAttribute('href');
      if (!href || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (href === '#contact' || href === '#main') { // these stay on the page you're on
        event.preventDefault();
        if (href === '#contact') footer.scrollIntoView();
        focus(href === '#contact' ? footer.querySelector('h2') : document.getElementById('main'));
        return;
      }
      clicked = true;
      if (href === location.hash) show();
    });
    window.addEventListener('hashchange', show);
    show();
  }

  document.addEventListener('DOMContentLoaded', start);
})();
