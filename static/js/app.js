(function () {
  'use strict';

  const apiOrigin = String(window.API_BASE_URL || 'https://api.unitechhub.com.ng').replace(/\/$/, '');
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

  function humanizeField(field) {
    return String(field || '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (character) => character.toUpperCase());
  }

  function errorText(value) {
    if (!value) return '';
    if (typeof value === 'string') return value.trim();
    if (Array.isArray(value)) {
      return value.map((item) => errorText(item)).filter(Boolean).join(' ');
    }
    if (typeof value === 'object') {
      const direct = errorText(value.message) || errorText(value.msg) || errorText(value.detail) || errorText(value.error);
      if (direct) {
        const location = Array.isArray(value.loc) ? value.loc.filter((part) => !['body', 'query', 'path'].includes(String(part))).pop() : '';
        return location ? `${humanizeField(location)}: ${direct}` : direct;
      }
      return Object.entries(value)
        .map(([field, message]) => `${humanizeField(field)}: ${errorText(message)}`)
        .filter((message) => !message.endsWith(': '))
        .join(' ');
    }
    return '';
  }

  function requestFallback(path, status) {
    if (/\/login$/.test(path) && [400, 401].includes(status)) return 'The email or password is incorrect.';
    if (/\/signup\/verify$/.test(path) && [400, 401, 404, 422].includes(status)) return 'The verification code is invalid or has expired.';
    if (/\/signup$/.test(path) && status === 409) return 'An account with this email already exists. Try signing in instead.';
    if (/\/signup$/.test(path) && [400, 422].includes(status)) return 'We could not create the account. Check the information and try again.';
    if (status === 401) return 'Your details could not be verified. Please check them and try again.';
    if (status === 403) return 'You do not have permission to complete this action.';
    if (status === 404) return 'The requested resource could not be found.';
    if (status === 409) return 'This request conflicts with an existing account or record.';
    if (status === 422) return 'Please check the information you entered and try again.';
    if (status === 429) return 'Too many attempts. Please wait a moment and try again.';
    if (status >= 500) return 'The service is temporarily unavailable. Please try again shortly.';
    return 'The request could not be completed.';
  }

  async function json(response, fallbackMessage) {
    const raw = await response.text().catch(() => '');
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch (_) { data = { message: raw }; }
    if (!response.ok || data.success === false) {
      const message = errorText(data.message) || errorText(data.detail) || errorText(data.error) || errorText(data.errors) || fallbackMessage || requestFallback('', response.status);
      const error = new Error(message);
      error.status = response.status;
      error.data = data;
      throw error;
    }
    return data;
  }

  async function request(path, options) {
    const response = await apiFetch(path, options);
    return json(response, requestFallback(path, response.status));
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

  function pendingExamAfterLogin() {
    const id = localStorage.getItem('pendingExamId');
    if (!id) return false;
    localStorage.removeItem('pendingExamId'); localStorage.removeItem('pendingExamName');
    sessionStorage.setItem('sharedExamId', id); return true;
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
    pendingExamAfterLogin,
    pageUrl,
    logout,
    frontendOrigin,
  };
}());
