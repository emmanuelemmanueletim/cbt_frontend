(function () {
  'use strict';

  const apiOrigin = String(window.API_BASE_URL || 'https://cbt-unitechhub.vercel.app').replace(/\/$/, '');
  const frontendOrigin = window.location.origin === 'null' ? '' : window.location.origin;

  const pages = {
    '/': './index.html',
    '/login': './index.html',
    '/signup': './signup.html',
    '/dashboard': './dashboard.html',
    '/performance': './performance.html',
    '/profile': './profile.html',
    '/submission-success': './submission_success.html',
    '/admin/login': './admin_login.html',
    '/admin': './admin_dashboard.html',
    '/admin/settings': './admin_settings.html',
    '/admin/questions': './admin_course_select.html',
    '/admin/exams': './admin_exam_list.html',
    '/admin/exams/create': './admin_exam_form.html',
  };

  function apiUrl(path) {
    if (/^https?:\/\//i.test(path)) return path;
    return `${apiOrigin}${path.startsWith('/') ? path : `/${path}`}`;
  }

  function pageUrl(path) {
    if (/^https?:\/\//i.test(path)) return path;
    const cleanPath = (path || '/').split('?')[0].split('#')[0].replace(/\/$/, '') || '/';
    const mapped = pages[cleanPath];
    if (mapped) {
      const query = (path || '').includes('?') ? path.slice(path.indexOf('?')) : '';
      const hash = (path || '').includes('#') ? path.slice(path.indexOf('#')) : '';
      return `${mapped}${query}${hash}`;
    }
    const examQuestions = cleanPath.match(/^\/exam\/(\d+)$/);
    if (examQuestions) return `./exam.html?exam=${examQuestions[1]}`;
    const examResult = cleanPath.match(/^\/exam\/(\d+)\/result\/(\d+)$/);
    if (examResult) return `./result.html?exam=${examResult[1]}&attempt=${examResult[2]}`;
    const adminEdit = cleanPath.match(/^\/admin\/exams\/(\d+)\/edit$/);
    if (adminEdit) return `./admin_exam_form.html?exam=${adminEdit[1]}`;
    const adminQuestions = cleanPath.match(/^\/admin\/exams\/(\d+)\/questions$/);
    if (adminQuestions) return `./admin_questions.html?exam=${adminQuestions[1]}`;
    return path || './index.html';
  }

  function csrfToken() {
    const match = document.cookie.match(/(?:^|; )csrf_token=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
  }

  async function apiFetch(path, options) {
    const requestOptions = { credentials: 'include', ...(options || {}) };
    const method = String(requestOptions.method || 'GET').toUpperCase();
    const headers = new Headers(requestOptions.headers || {});
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      const token = csrfToken();
      if (token) headers.set('X-CSRF-Token', token);
    }
    requestOptions.headers = headers;
    return fetch(apiUrl(path), requestOptions);
  }

  async function json(response) {
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success === false) {
      const error = new Error(data.message || data.detail || 'The request could not be completed.');
      error.status = response.status;
      error.data = data;
      throw error;
    }
    return data;
  }

  async function request(path, options) {
    return json(await apiFetch(path, options));
  }

  async function adminRequest(path, options) {
    const initialOptions = { ...(options || {}) };
    let response = await apiFetch(path, initialOptions);
    if (response.status !== 403) return response;

    const details = await response.clone().json().catch(() => ({}));
    if (details.detail !== 'Admin password confirmation required') return response;

    const password = window.prompt('Confirm your administrator password to continue.');
    if (!password) return response;
    const confirm = await request('/api/admin/verify-password', {
      method: 'POST',
      body: formData({ password }),
    });
    if (!confirm.success) return response;
    response = await apiFetch(path, initialOptions);
    return response;
  }

  function formData(values) {
    const data = new FormData();
    Object.entries(values || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null) data.append(key, value);
    });
    return data;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
    }[character]));
  }

  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(undefined, {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  }

  function showMessage(element, message, isError) {
    if (!element) return;
    element.textContent = message || '';
    element.hidden = !message;
    element.classList.toggle('form-error', Boolean(isError));
    element.classList.toggle('form-success', Boolean(message && !isError));
  }

  function navigate(path) {
    window.location.href = pageUrl(path);
  }

  async function logout() {
    try { await apiFetch('/api/logout', { method: 'POST' }); } finally { navigate('/login'); }
  }

  document.addEventListener('click', (event) => {
    const logoutLink = event.target.closest('[data-action="logout"]');
    if (logoutLink) {
      event.preventDefault();
      logout();
    }
  });

  window.CBT = {
    API_BASE_URL: apiOrigin,
    apiUrl,
    apiFetch,
    request,
    adminRequest,
    formData,
    json,
    escapeHtml,
    formatDate,
    showMessage,
    navigate,
    pageUrl,
    logout,
    frontendOrigin,
  };
}());
