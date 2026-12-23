# SAP-4. Check in from the phone

**As a** patient, **I want** to check in on my phone, **so that** I skip the reception queue.

**Layers:** mobile (main), API. **Endpoint:** `POST /appointments/{id}/check-in`.
**Ids (`testID` on mobile):** `server-url-input`, `server-url-save`, `login-*`, `nav-appointments`, `appointment-<id>`, `appointment-status-<id>`, `check-in-<id>`, `book-error`.

The app never has a server address baked in. On first launch it asks for one (Android emulator: `http://10.0.2.2:8787`), or you open `sapphire://config?server=http://host:8787`.

## Acceptance criteria

- **Given** an appointment starting in 30 minutes, **when** the patient taps "Check in", **then** the status is `CHECKED_IN` on the phone and in the clinic day view on web.
- **Given** an appointment starting in more than 60 minutes, **when** they tap it, **then** the app shows "Check-in opens 60 minutes before the appointment" (API `422 CHECKIN_WINDOW_CLOSED`).
- **Given** the connection drops after the tap, **when** the app retries, **then** there is one check-in: repeating the request on a checked-in appointment answers `200` with the same state.
- **Given** an appointment created through the API, **when** the patient pulls to refresh, **then** it appears (the hybrid API + mobile lab).
- **Given** the server URL is changed in settings, **then** the next request goes to the new server and the user must sign in again.
- The same flow passes on Android and iOS with one page object, because `testID` is exposed on both.

## Open questions for the three amigos

- Is check-in allowed after the appointment has started? The app allows it until the end time.
- Should the phone use device location or a QR code at the clinic?
- What does the app show offline?
