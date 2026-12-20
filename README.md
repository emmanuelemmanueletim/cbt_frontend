# UNITECH HUB CBT frontend

This directory is the static, API-driven frontend. Pages are plain HTML and
JavaScript; they do not use Jinja or server-rendered user data.

The public backend origin is centralized in `static/js/config.js`. The shared
request helper in `static/js/app.js` sends authenticated requests with browser
credentials and the CSRF header required by same-origin deployments.

Student pages:

- `index.html` / `signup.html` — account access and email verification
- `dashboard.html` / `performance.html` / `profile.html` — student workspace
- `exam.html` / `submission_success.html` / `result.html` — exam lifecycle

Administrator pages:

- `admin_login.html`, `admin_dashboard.html`, `admin_exam_form.html`
- `admin_course_select.html`, `admin_questions.html`, `admin_exam_list.html`
- `admin_settings.html`

The old Jinja templates were migrated into these static pages and are no
longer part of the frontend runtime.

The backend must allow the deployed frontend origin in `FRONTEND_ORIGINS`, and
`API_ORIGIN` should point to the public API. Keep database, mail, signing, and
TOTP secrets out of this directory.
