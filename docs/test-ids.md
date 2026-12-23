# Test ids

One naming scheme for web (`data-testid`) and mobile (`testID`). The source of truth is [`apps/web/src/testids.ts`](../apps/web/src/testids.ts); a copy lives in `apps/mobile/src/testids.ts` and a unit test fails if they drift.

| Where | Id | Notes |
|---|---|---|
| Sign in | `login-email`, `login-password`, `login-submit`, `login-error`, `demo-account-<role>` | `<role>` is `patient`, `receptionist` or `claims_analyst` |
| Chrome | `nav-home`, `nav-book`, `nav-appointments`, `nav-insurance`, `nav-claims`, `sign-out`, `role-switch`, `lang-es`, `lang-en`, `theme-toggle` | web header; mobile has the same ids on its tab bar and toolbar |
| Booking | `doctor-<id>`, `slot-<id>`, `book-confirm`, `book-error`, `book-success` | |
| Appointments | `appointment-<id>`, `appointment-status-<id>`, `check-in-<id>`, `cancel-<id>`, `complete-<id>` | `complete-<id>` is web / receptionist only |
| Insurance | `eligibility-member`, `eligibility-date`, `eligibility-submit`, `eligibility-result` | web |
| Claims | `claim-<id>`, `claim-status-<id>`, `claim-filter`, `submit-claim-<id>`, `decide-claim-<id>`, `claim-patient-share`, `claim-payer-share` | |
| Mobile settings | `server-url-input`, `server-url-save`, `server-url-error` | the server address is set at runtime |

On Android, React Native's `testID` becomes the `resource-id`; on iOS it becomes the accessibility identifier. Locate by that id with Appium's accessibility id strategy on iOS and resource id on Android.
