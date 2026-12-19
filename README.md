# DocVerify: Document Verification System

A full-stack web app where users upload identity documents (Aadhaar, PAN, Passport, Degree Certificate) and verification officers review them with OCR assistance.

**Stack:** React 19 (Vite, Tailwind CSS 4) · Django 6 + Django REST Framework · PostgreSQL · Tesseract OCR · JWT auth

---

## Features

**Users**
- Register with email OTP verification, log in, forgot/reset password with an emailed code
- Upload a document (JPG, PNG or PDF, up to 5 MB) with drag-and-drop, a live preview and a low-resolution warning
- Enter the details printed on the document (name, number, date of birth), checked against format rules per document type
- Track each document: Pending → Approved / Rejected, with the rejection reason
- Reupload a rejected document (OCR runs again and it goes back into the review queue)
- In-app notifications (bell with unread count, refreshed every 30 s)
- Profile page: photo, name, phone, change password

**Admins (verification officers)**
- Separate admin login and permissions
- Dashboard: users, documents, pending / approved / rejected, OCR processed / failed, low confidence, reuploaded
- Documents table with search, status / type / OCR filters, sorting and pagination
- Review page: zoomable, rotatable image viewer or PDF viewer, OCR text with matched words highlighted, automatic checks (*was the name / number / DOB found in the text?*), approve or reject with standard reasons, internal remarks, re-run OCR, per-document history
- Users list with document counts; block or unblock users
- Activity logs (audit trail) with user/admin filters, action, date range and search

**Security**
- Identity documents are stored in `private_media/`, which is never served by URL. They are streamed only through an authenticated API to the owner or an admin.
- Users never see OCR data (it is for officers only). Aadhaar numbers are masked for users (`XXXX XXXX 1234`).
- Uploads are checked by content, not just extension (real image / real PDF)
- OTPs are stored hashed, expire after 10 minutes, allow 5 attempts and have a 60 s resend cooldown
- Login and OTP endpoints are rate limited. A password reset signs out every existing session.

---

## Project structure

```
DOC VERIFY/
├── backend/                 Django project
│   ├── config/              settings, root urls, pagination
│   ├── users/               custom User (email login, role), OTP, auth APIs, admin user APIs
│   ├── documents/           Document model, upload/reupload, OCR (ocr.py), field checks (matching.py), admin review APIs
│   ├── notifications/       in-app notifications + notify() helper
│   ├── activity_logs/       audit trail + log_activity() helper
│   └── requirements.txt
└── frontend/                React app
    └── src/
        ├── components/      ui/ (shared), layout/, admin/, user/, ProtectedRoute.jsx
        ├── pages/           auth/, user/, admin/, Home, Profile, Notifications
        ├── services/        axios instance (auto token refresh) + one file per API area
        ├── context/         AuthContext (who is logged in)
        ├── hooks/           useDocumentFile (loads protected files), useUnreadCount, …
        └── utils/           formatting, error parsing, constants
```

---

## Run it locally (Windows)

### Prerequisites
- Python 3.12+
- Node.js 20+
- PostgreSQL (running locally)
- [Tesseract OCR](https://github.com/UB-Mannheim/tesseract/wiki), installed to `C:\Program Files\Tesseract-OCR\`

### 1. Database
```bash
psql -U postgres -c "CREATE DATABASE docverify_db;"
```

### 2. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env          # then edit DB_PASSWORD and SECRET_KEY
python manage.py migrate
python manage.py createsuperuser   # this account becomes an admin
python manage.py runserver
```
The API runs at http://localhost:8000/api/ and Django's admin site at http://localhost:8000/django-admin/.

### 3. Frontend
```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```
Open http://localhost:5173. Admins sign in at http://localhost:5173/admin/login.

### Email OTP codes
With `EMAIL_MODE=console` (the default), emails are printed in the terminal running `runserver`, so you can copy the 6-digit code from there.
To send real emails with Gmail, set in `backend/.env`:
```
EMAIL_MODE=smtp
EMAIL_HOST_USER=you@gmail.com
EMAIL_HOST_PASSWORD=<16-character Google App Password>
DEFAULT_FROM_EMAIL=DocVerify <you@gmail.com>
```

### Tests
```bash
cd backend && venv\Scripts\python manage.py test     # 20 API tests, including real OCR
cd frontend && npm run lint && npm run build
```

---

## API reference

| Method | Endpoint | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/register/` | public | Create account, email OTP |
| POST | `/api/auth/verify-email/` | public | Verify OTP → returns JWT |
| POST | `/api/auth/resend-otp/` | public | New verification code |
| POST | `/api/auth/login/` | public | User login (JWT) |
| POST | `/api/auth/admin/login/` | public | Admin login (JWT) |
| POST | `/api/auth/token/refresh/` | public | New access token |
| POST | `/api/auth/logout/` | logged in | Blacklist refresh token |
| POST | `/api/auth/forgot-password/` · `/reset-password/` | public | Password reset by OTP |
| GET/PATCH | `/api/auth/me/` | logged in | Profile (multipart for photo) |
| POST | `/api/auth/change-password/` | logged in | Change password |
| GET | `/api/documents/types/` | logged in | Document types + field rules |
| POST | `/api/documents/upload/` | user | Upload (multipart) → OCR runs |
| GET | `/api/documents/list/` · `/summary/` | user | My documents / counts |
| GET/DELETE | `/api/documents/<id>/` | user | Detail / delete (not when approved) |
| POST | `/api/documents/<id>/reupload/` | user | Replace a rejected document |
| GET | `/api/documents/<id>/file/` | owner or admin | Stream the file |
| GET | `/api/notifications/` · `/unread-count/` | logged in | Notifications |
| POST | `/api/notifications/<id>/read/` · `/read-all/` | logged in | Mark read |
| GET | `/api/activity/` | logged in | My activity |
| GET | `/api/admin/dashboard/` | admin | Stats |
| GET | `/api/admin/documents/` | admin | List with `search`, `status`, `ocr_status`, `document_type`, `low_confidence`, `reuploaded`, `ordering`, `page` |
| GET | `/api/admin/documents/<id>/` | admin | Full detail with OCR text, checks, history |
| POST | `/api/admin/documents/<id>/review/` | admin | `{status, verification_notes, reject_reason}` |
| PATCH | `/api/admin/documents/<id>/notes/` | admin | Internal remarks |
| POST | `/api/admin/documents/<id>/rerun-ocr/` | admin | Run OCR again |
| GET | `/api/admin/users/` · PATCH `/users/<id>/status/` | admin | Users, block/unblock |
| GET | `/api/admin/activity-logs/` | admin | Audit trail |

---

## How a document moves through the system

```
User uploads document ──► OCR extracts text + confidence ──► Admin reviews (OCR checks help)
                                                                  │
                                              ┌───────────────────┴───────────────────┐
                                           Approve                                  Reject (reason)
                                              │                                        │
                                     User notified ✔                        User notified, reuploads
                                                                                       │
                                                                          OCR runs again → back to review
```

## Roadmap
- [ ] Verification fee payment with Razorpay
- [ ] Deployment (cloud PostgreSQL, backend hosting, frontend on Vercel/Netlify, cloud file storage)
