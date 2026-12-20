(function () {
  'use strict';
  const activePage = document.body.dataset.adminPage || '';
  const sidebar = document.getElementById('adminSidebar');
  const toggle = document.getElementById('adminMenuToggle');
  const backdrop = document.getElementById('adminSidebarBackdrop');
  const close = document.getElementById('adminSidebarClose');

  if (sidebar) {
    const active = sidebar.querySelector(`[data-admin-page="${activePage}"]`);
    if (active) active.classList.add('is-active');
  }

  function setMenu(open) {
    sidebar?.classList.toggle('is-open', open);
    backdrop?.classList.toggle('is-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('admin-sidebar-open', open);
  }
  toggle?.addEventListener('click', () => setMenu(!sidebar?.classList.contains('is-open')));
  close?.addEventListener('click', () => setMenu(false));
  backdrop?.addEventListener('click', () => setMenu(false));

  async function loadAdmin() {
    try {
      const data = await CBT.request('/api/me');
      if (data.role !== 'admin' && data.user?.role !== 'admin') throw new Error('Admin access required');
      const name = data.name || data.user?.name || 'Administrator';
      document.querySelectorAll('[data-user-name]').forEach((element) => { element.textContent = name; });
      document.querySelectorAll('[data-user-initial]').forEach((element) => { element.textContent = name.charAt(0).toUpperCase(); });
    } catch (error) {
      CBT.navigate('/admin/login');
    }
  }

  loadAdmin();
  window.AdminUI = { setMenu, activePage };
}());
