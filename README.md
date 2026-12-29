# Clinic Management API

Backend API for a clinic where patients manage their health profile, request doctor appointments and upload medical reports. Doctors manage appointment requests, add notes and can see a patient's profile only when they have an accepted or completed appointment with that patient.

**Stack:** Node.js 20+, Express 5, MySQL 8, Multer (uploads), JWT (auth), bcryptjs (password hashing), Nodemailer (emails).

## Setup

### Prerequisites
- Node.js 20 or newer
- MySQL 8

### 1. Install
```bash
cd clinic-api
npm install
```

### 2. Create the database
```bash
mysql -u root -p < db/schema.sql
```
This creates the `clinic` database and all five tables (users, patient_profiles, appointments, medical_reports, doctor_notes).

### 3. Configure environment
Copy `.env.example` to `.env` and fill in the values:

| Variable | Purpose |
|---|---|
| `PORT` | Server port (default 3000) |
| `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection (`DB_NAME=clinic`) |
| `JWT_SECRET` | Long random string used to sign tokens |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Optional. Real SMTP server for emails |

If the SMTP values are left empty, the app creates an [Ethereal](https://ethereal.email) test inbox automatically and prints a preview link for every email in the server log.

### 4. Run
```bash
npm start
```
The API runs at `http://localhost:3000/api`.

## Authentication
Register, then log in to get a JWT. Send it on every other request:
```
Authorization: Bearer <token>
```
Tokens expire after 1 day.

## API overview
Full details are in `clinic-api/docs/swagger.yaml`, and a ready-to-run Postman collection is in `clinic-api/postman/`.

| Method | Endpoint | Who | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register as PATIENT or DOCTOR (doctors give a specialization) |
| POST | `/api/auth/login` | Public | Log in and get a JWT |
| GET | `/api/doctors?specialization=` | Logged in | Search doctors by specialization (partial match) |
| GET | `/api/patients/me/profile` | Patient | View own profile |
| PUT | `/api/patients/me/profile` | Patient | Update date of birth, blood group and allergies |
| GET | `/api/patients/:id/profile` | Doctor | View a patient's profile (needs an ACCEPTED or COMPLETED appointment with them) |
| POST | `/api/appointments` | Patient | Request an appointment (doctor, date, reason) |
| GET | `/api/appointments` | Logged in | List own appointments |
| PATCH | `/api/appointments/:id/status` | Assigned doctor | Accept, reject or complete an appointment |
| POST | `/api/appointments/:id/notes` | Assigned doctor | Add a note |
| GET | `/api/appointments/:id/notes` | Patient or assigned doctor | Read notes |
| POST | `/api/reports` | Patient | Upload one report (multipart: `file`, `title`) |
| GET | `/api/reports` | Patient | List own reports |
| GET | `/api/reports/:id/download` | Patient | Download a report |
| DELETE | `/api/reports/:id` | Patient | Delete a report and its stored file |

## Business rules
- **Appointment statuses:** REQUESTED → ACCEPTED or REJECTED, and ACCEPTED → COMPLETED. Only the assigned doctor changes status; patients cannot.
- **Completion** is only allowed after the doctor has added at least one note.
- **Emails:** a new request emails the doctor, and an acceptance or rejection emails the patient. Emails are sent after the database change is saved, so an email failure is logged and never undoes a status update.
- **Reports:** PDF, JPG, JPEG or PNG only, at most 5 MB, one file per request, title required. Files are stored under random names in `uploads/`, and the original name is kept for download.
- **Concurrent status changes** are guarded: the update only applies if the status hasn't changed since it was read, so a second request gets 409.

## Assumptions
- Anyone can register as a doctor, since the brief allows self-registration as PATIENT or DOCTOR.
- An "authorized doctor" is the doctor assigned to the appointment.
- Doctors can add notes to ACCEPTED or COMPLETED appointments.
- Medical reports are visible only to the patient who uploaded them.
- Appointment dates use the format `YYYY-MM-DD HH:MM` and must be in the future.
- Requests for another user's appointment, note or report return 404 rather than 403, so they don't reveal that the record exists.
- Profile updates are partial: fields left out keep their current values.

## Project structure
```
clinic-api/
  src/
    app.js            Express app and route mounting
    server.js         Starts the server
    db.js             MySQL connection pool
    middleware/       auth (JWT), requireRole, upload (Multer), errorHandler
    routes/           URL definitions per feature
    controllers/      Request handling and business logic
    services/         mailer (Nodemailer)
    utils/            Date validation helper
  db/schema.sql       Database schema
  docs/swagger.yaml   API documentation
  postman/            Postman collection
  uploads/            Stored report files (not in git)
```