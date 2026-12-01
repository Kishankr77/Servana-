# SERVANA Phase 6 — Django REST backend

PostgreSQL-backed Django REST API for SERVANA. See `../README.md` for the full-stack overview; this file focuses on the backend.

All application records live in PostgreSQL: users and profiles, jobs, applications, hiring requests, service listings, bookings, reviews, rentals, payments and transactions, conversations, messages and notifications.

## 1. Install dependencies

```powershell
cd E:\Servana1\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

`requirements.txt` pins Django 6.0.2 and includes DRF, Simple JWT with token blacklist, django-cors-headers, `psycopg[binary]`, Pillow, python-dotenv, Gunicorn, WhiteNoise and the Razorpay SDK.

Linux/macOS:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## 2. Environment and database

Copy the checked-in template and edit the copy (`.env` is gitignored):

```powershell
Copy-Item .env.example .env
# Linux/macOS: cp .env.example .env
```

| Variable | Purpose |
| --- | --- |
| `SECRET_KEY` | Django signing key; a strong unique value is required when `DEBUG=False` (placeholder values are rejected). |
| `DEBUG` | `True` for local development only. |
| `ALLOWED_HOSTS` | Comma-separated hosts, e.g. `localhost,127.0.0.1,testserver`. |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | PostgreSQL connection values. |
| `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS` | Frontend origins for the Vite dev server. |
| `COOKIE_SECURE`, `COOKIE_SAMESITE` | Refresh-cookie flags; `False`/`Lax` locally, `True`/`None` for cross-site production. |
| `ACCESS_TOKEN_LIFETIME_MINUTES`, `REFRESH_TOKEN_LIFETIME_DAYS` | JWT lifetimes (defaults 60 / 7). |
| `RAZORPAY_MODE`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_CURRENCY` | Payment gateway configuration. |
| `SECURE_*`, `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE`, `X_FRAME_OPTIONS` | Production HTTPS/hardening flags; see `.env.example`. |

Local demo PostgreSQL defaults (**not production credentials**): database `servana_db`, user `servana_user`, password `servana_password`, host `127.0.0.1`, port `5432`.

```sql
CREATE USER servana_user WITH PASSWORD 'servana_password';
CREATE DATABASE servana_db OWNER servana_user;
GRANT ALL PRIVILEGES ON DATABASE servana_db TO servana_user;
GRANT ALL ON SCHEMA public TO servana_user;
```

Payments are opt-in: `RAZORPAY_MODE` defaults to `TEST` (and falls back to TEST when credentials are absent). TEST mode creates `TEST_MODE` order drafts, disables verification and **never represents a successful real-world payment**. LIVE requires both `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` plus signed gateway verification. `GET /api/payments/gateway-status/` reports the mode.

## 3. Migrations and demo seed

Migration files are committed in each app's `migrations/` folder. From `E:\Servana1\backend` with the virtual environment active:

```powershell
python manage.py makemigrations    # only when models change
python manage.py migrate           # apply to servana_db
python manage.py seed_demo         # optional: idempotent demo data
python manage.py createsuperuser   # optional: Django Admin
```

## 4. Run locally

```powershell
python manage.py runserver 0.0.0.0:8000 --noreload
```

This is the known-working development command. `GET http://localhost:8000/api/` is a public DRF discovery endpoint listing links to every API section (`health`, `accounts`, `jobs`, `services`, `bookings`, `rentals`, `payments`). `backend/config/urls.py` registers those app subpaths and the health probe directly.

Liveness: `GET /api/health/` returns `{"status": "ok"}`. There is no `/health` endpoint. Django Admin is at `/admin/`.

Run the Vite frontend directly from `E:\Servana1\frontend`:

```powershell
node .\node_modules\vite\bin\vite.js --host 0.0.0.0
```

`npm run dev -- --host` can strip the host argument here and lead to 404s. The frontend defaults to `http://localhost:8000/api`; override with `frontend/.env` containing `VITE_API_BASE_URL=http://localhost:8000/api`.

## 5. Authentication and roles

1. `POST /api/accounts/register/employer/` or `/api/accounts/register/employee/`.
2. `POST /api/accounts/login/` with `{"identifier": "email-or-phone", "password": "..."}`.
3. The response returns `access`; Django sets the `servana_refresh_token` httpOnly cookie. The frontend keeps the access token in memory only — never in `localStorage`.
4. `POST /api/accounts/token/refresh/` rotates the refresh token and blacklists the previous one.
5. `POST /api/accounts/logout/` blacklists the refresh token and clears the cookie.

The database role is authoritative. Client-supplied `role`, `is_staff` and `is_superuser` are ignored at registration, and DRF `IsEmployer` / `IsEmployee` / participant permissions reject unauthorized roles with HTTP 403/400. The frontend role toggle is only a UI hint.

## 6. API surface

Pagination is `PageNumberPagination` with `PAGE_SIZE=12`; `?page=` selects a page and `?page_size=` is supported up to `100`. List responses contain `count`, `next`, `previous` and `results`.

| Area | Endpoints |
| --- | --- |
| Accounts | `register/employer/`, `register/employee/`, `login/`, `token/refresh/`, `logout/`, `profile/`, `profile/update/`, `workers/`, `workers/{uuid}/`, `employer-dashboard/`, `employee-dashboard/` |
| Jobs | `jobs/`, `jobs/{id}/`, `jobs/{id}/status/`, `applications/`, `applications/{id}/`, `hiring-requests/`, `hiring-requests/{id}/`, `saved-jobs/`, `saved-jobs/{id}/`, `notifications/` (+ `unread-count/`, `read-all/`, `{id}/`) |
| Services | `categories/`, `listings/`, `listings/{id}/` |
| Bookings | `/api/bookings/`, `/api/bookings/{id}/`, `/api/bookings/{id}/status/`, `/api/bookings/{id}/cancel/`, `/api/bookings/service-requests/`, `/api/bookings/reviews/`, `/api/bookings/reviews/{id}/` |
| Rentals | `/api/rentals/`, `/api/rentals/{id}/`, `/api/rentals/requests/`, `/api/rentals/requests/{id}/` |
| Payments | `/api/payments/`, `/api/payments/history/`, `/api/payments/gateway-status/`, `/api/payments/orders/`, `/api/payments/verify/`, `/api/payments/{id}/`, `/api/payments/{id}/status/` |
| Messaging | `conversations/`, `conversations/{id}/messages/`, `messages/{id}/`, `messages/unread-count/` (under `/api/accounts/`) |

Fixed values:

- Service categories exactly: Cleaning, Plumbing, Electrical, Painting, Carpentry, AC Repair, Photography, Tutoring, Graphic Design, Other Professional Services.
- Booking statuses exactly: Pending, Confirmed, In Progress, Completed, Cancelled (`PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`). Employees confirm/start/complete; employers may cancel; both may cancel from Pending or Confirmed.
- Rental categories exactly: Construction Equipment, Tools, Machinery, Event Equipment, Other Rental Items.

Payment verification is employer-only and gateway-only; `/api/payments/{id}/status/` is for employer failure/retry bookkeeping, never for marking a TEST payment paid.

## 7. Demo accounts

`python manage.py seed_demo` creates these local demo accounts and sample workflow data:

| Role | Identifier | Password |
| --- | --- | --- |
| Employer | `demo@servana.in` | `Demo@12345` |
| Employee | `9876543210` | `Demo@12345` |

Use them only for local/manual testing; do not deploy these credentials.

Optional verification commands (not run as part of this document): `python manage.py check`, `python manage.py check --deploy` for a production-like env, and `python manage.py test accounts.tests --verbosity 2`.

## 8. Deployment notes

No deployment has been performed here. Intended production approach:

- Use production PostgreSQL credentials, `DEBUG=False`, a strong unique `SECRET_KEY`, and correct `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `COOKIE_SECURE=True` and `COOKIE_SAMESITE=None` (for cross-site frontends).
- Set the `SECURE_*` env flags (`SECURE_SSL_REDIRECT`, `SECURE_HSTS_SECONDS`, `SECURE_HSTS_INCLUDE_SUBDOMAINS`, `SECURE_HSTS_PRELOAD`, `SECURE_PROXY_SSL_HEADER` when behind a trusted proxy), plus `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE` and `X_FRAME_OPTIONS`.
- Run `python manage.py migrate` and `python manage.py collectstatic --noinput` (static files go to `backend/staticfiles/`).
- Serve with Gunicorn: `gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers 3`.
- Use nginx to serve `/static/` from `backend/staticfiles/` and `/media/` from `backend/media/`, proxying other requests (including `/api/health/`) to Gunicorn.
- Build the frontend separately with `npm ci` / `npm run build` and serve `frontend/dist/` as static files.
- Keep Razorpay in TEST mode until real keys are provisioned; TEST mode never represents a successful real-world payment.
