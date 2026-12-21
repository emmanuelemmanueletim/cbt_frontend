(function () {
  'use strict';

  const script = document.currentScript;
  const baseUrl = script ? new URL('../../', script.src) : new URL('./', window.location.href);

  async function loadFragment(selector, file) {
    const target = document.querySelector(selector);
    if (!target) return;

    const response = await fetch(new URL(file, baseUrl));
    if (!response.ok) throw new Error(`Unable to load ${file}`);
    target.innerHTML = await response.text();
  }

  document.body.classList.add('site-layout-body');

  Promise.all([
    loadFragment('[data-site-header]', 'header.html'),
    loadFragment('[data-site-footer]', 'footer.html'),
  ]).then(() => {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('[data-site-nav]').forEach((link) => {
      const page = link.dataset.siteNav === 'home' ? 'index.html' : `${link.dataset.siteNav}.html`;
      if (page === currentPage) link.setAttribute('aria-current', 'page');
    });
  }).catch((error) => console.error('Site layout error:', error));
}());
