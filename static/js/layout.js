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

  Promise.all([
    loadFragment('[data-site-header]', 'header.html'),
    loadFragment('[data-site-footer]', 'footer.html'),
  ]).catch((error) => console.error('Site layout error:', error));
}());
