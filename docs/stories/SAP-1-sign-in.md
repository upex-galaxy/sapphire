# SAP-1. Sign in on web and phone

**As a** patient, **I want** one account for web and phone, **so that** I see the same information on both.

**Layers:** UI (main), API, mobile. **Endpoints:** `POST /auth/login`, `GET /auth/me`, `GET /appointments/{id}`.
**Ids:** `login-email`, `login-password`, `login-submit`, `login-error`, `demo-account-<role>`, `role-switch`, `sign-out`.

## Acceptance criteria

- **Given** a seeded patient, **when** they enter valid credentials on web or mobile, **then** home shows their name and next appointment.
- **Given** a wrong password, **when** they submit, **then** they see "Email or password is incorrect" (`Correo o contraseña incorrectos` in Spanish) and stay signed out.
- **Given** an unknown email, **when** they submit, **then** the message is identical to the wrong-password case, so it does not reveal who has an account.
- **Given** a patient's token, **when** it asks for another patient's appointment, **then** the API answers `404`, never `403` and never the data.
- **Given** the language toggle (ES/EN) and theme toggle (light/dark), **when** they change, **then** every label, badge and error follows, and the choice survives a reload.

## Open questions for the three amigos

- How long should a session last, and what happens on the next call after it expires?
- Is there a lockout after repeated failures? Not specified, so there is none.
- Should the role switcher exist in a real product, or only in this practice app?
