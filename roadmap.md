## Admin system medical forms
- [x] Add admin-only shared form management, protect in-use forms from deletion, and verify creation, review and deletion in preview
- [x] Close the review's clinic-staff permission bypass with restrictive write policies; verify live definitions and regression tests
- [x] AI option for system forms with a detailed instructions box, full draft preview and change requests; browser verified generate, revise, save, open in editor and removal of the test form

## Email campaign batches
- [x] Campaigns reach up to 5,000 patients in batches of 500, one batch an hour, with pause, resume and stop
- [ ] Raise marketing speed to 500 an hour (email_send_state.marketing_hourly_cap) — waits on Ryan confirming the workspace email allowance is 1,000 an hour
- [ ] Patients missed by earlier large campaigns (Supreme, Form Clinic, ICosmetics) — waits on Ryan deciding whether to resend

## Custom clinical note templates
- [x] Move management out of Booking settings into a dedicated Clinical note templates page under Services & forms; browser verified menu navigation, dedicated heading, editor opening/cancellation, desktop sidebar and removal from Booking settings. Build OK; preview only.
- [x] Store clinic-private saved templates with owner-only management and active-staff read access
- [x] Dedicated-page template management and shared insertion in patient/consultation notes
- [x] Six permission/validation tests pass; browser verified creation/edit/reload, patient-note append and free editing, consultation Plan selection, mobile controls and confirmed deletion. Temporary template removed; no real patient note or consultation changed. Build OK; preview only.

## Admin active subscription count
- [x] Count paid active Stripe subscriptions, excluding trials and complimentary accounts; preserve account suspension controls
- [x] Five counting tests pass; signed-in admin card shows 31 before and after reload; build OK. Preview only, not published.

## Platform subscription failure alerts
- [x] Add Stripe payment-failure emails for all current platform admins, independent of clinic notices
- [x] Six tests pass for current/new/removed admins, stable per-invoice/attempt/admin IDs, recipient isolation, missing emails and empty admin lists; build OK. Both current admin emails are unsuppressed. No real failure or email send triggered; preview only.

## Patient photo controls
- [x] Share tap-to-open previews, full-size links and always-visible confirmed deletion on both photo screens
- [x] Verify both screens at desktop and phone widths; opening, delete confirmation and cancellation pass without deleting patient records

# Mobile redesign — practitioner dashboard

## Sign-up legal review
- [x] Open Terms & Conditions followed by the full shared Privacy Policy in one scrollable review; accept ticks the box and dismissal leaves it unticked
- [x] Four rule tests pass; desktop and phone review, cancellation, Escape, Close, label/keyboard acceptance, unticking and failed-load retry verified without creating accounts. Preview only.

## SMS blast tests
- [x] Persist unfinished blasts, claim one test atomically before sending, retain the claim through edits/reloads, and disable the test button after an attempt
- [x] Six tests pass for one provider call, simultaneous/repeated requests, clinic isolation, new blasts and claim failures; preview build OK, no live SMS sent or publishing performed
- [ ] Verify signed-in SMS sending and button state — test-account access was declined

## Subscription cancellation access
- [x] Keep dashboard and public booking access until the current subscription period ends; apply the cutoff to scheduled and recorded cancellations without changing payment-failure rules, prices or records
- [x] 26 billing tests pass, including exact cancellation cutoffs and failed-payment precedence; live definitions verified and signed-in billing page renders without errors. No real subscription canceled; cancellation journey is covered by tests, not a live account change.

## All-account billing enforcement
- [x] Synchronize the five verified canceled subscriptions without changing plans or patient records; all five live billing states return blocked
- [x] Reconcile accessible accounts as well as locked accounts, including failed and recovered invoices; hourly sweep and billing page share ownership-checked, paginated reconciliation
- [x] 20 tests pass for immediate locks, three-day grace, recovery, future sign-ups and isolation; preview build OK, signed-in billing page verified, three populated public pages show unavailable and two other links return not found; no payment collected
- [ ] Publish strengthened reconciliation only when Ryan authorizes publishing

## Skinworx By Louise November payment
- [x] Retried the saved card once for the £59.99 November invoice; Stripe declined it and the invoice remains open with £59.99 outstanding
- [x] Add November invoice to billing history and prominent payment button in preview
- [x] Configure live £59.99 monthly replacement subscription from 8 December 2026 at 18:59 UTC; creation invoice £0, no new payment taken
- [x] Verify live unpaid £59.99 invoice/link, renewal date/amount and continued lock; 12 recovery/isolation/payment-lock tests pass, preview build OK
- [ ] Verify Louise's signed-in payment screen — account access approval declined; prominent button and card-recovery changes await publishing

## NA Aesthetics subscription renewal
- [x] Enable the existing dashboard payment lock for NA Aesthetics only, retaining its legacy monthly plan; live status returns blocked
- [x] Test lock isolation and reopening after activation (2 tests passed); verify Stripe's active £29.99 GBP monthly price and absence of a live replacement subscription; no charge taken
- [ ] Verify the signed-in payment screen — NA Aesthetics sign-in approval declined

## Activated staff patient forms
- [x] Replace owner-only consent-list and form-request checks with existing active clinic-membership checks; leave clinic resolution and staff records unchanged
- [x] Verify owner/active staff access and deny pending/revoked/unlinked/other-clinic accounts; all six permission tests and three consent-notification tests pass, live definitions/privileges verified, preview build OK
- [ ] Verify through an activated staff session (sign-in approval declined)

## Service payment overrides
- [x] Add clinic-default, custom-deposit and full-payment choices to service editing without changing existing settings
- [x] Enforce service payment requirements in single and multi-service booking checkout
- [x] Test payment rules and verify service editing and public booking choices in preview; 20 tests pass, three choices saved/reloaded through the signed-in UI, inactive verification service deleted, real-clinic payment selector checked at desktop/mobile widths. No charged booking or publish performed.

## Read-only platform sweep — 10 November 2026
- [x] Check live health, sign-in logs, booking/payment records, email queues, SMS and Project monitoring; 40 rule tests pass.
- [x] Verify Ryan's signed-in preview calendar and SMS page plus live homepage and two public booking pages; no sends, payments or record changes.
- [x] Report exceptions: two expired unpaid holds; 1,056 marketing emails expired over seven days (queues currently empty); 13 historic consultation medical mirrors absent across five clinics, none updated in the last seven days; one stale model slot dated 2 October; referral wording and member-credit/add-on findings remain. Fresh Stripe reconciliation, new patient password-reset delivery and full paid booking journeys not exercised.

## WhatsApp chat buttons
- [x] Normalize UK numbers across patient, clinic, form and payment-link buttons without changing stored contact details
- [x] Four number-format tests pass; Jen's public WhatsApp button renders with an international chat address in preview; app build OK. External WhatsApp chat and signed-in patient/form/payment screens not exercised.

## Room-rental invoice options
- [x] Offer bank transfer or Stripe on room-rental invoices
- [x] Add editable saved details reused on future invoices
- [x] Verify payment choices and saved details in preview — signed in as Ryan, saved existing details and reloaded; both choices available; three rule tests pass. No invoice emails sent during verification.

## System-check corrections — 20 October 2026
- [x] Record Caitlin Finlayson's £25 deposit (Kerri Roma) against her confirmed 2 Nov booking + payment history
- [x] Save Abbie Maley's captured card (Mastercard 7245) to her client record; cancelled booking left cancelled
- [x] Cancel the 7 stuck unpaid pending booking attempts (no payments, no card capture, no notifications)
- [x] Add missing payment-history entries for Snatchural's Lisa Gall £220 and Lisa Sawers £140
- [x] Close booking-price tampering: server recomputes all prices (requestBooking + requestMultiBooking), 6 tests pass
- [x] Gate training course functions to Collective plan + own clinic; consent emails only to patient's email on file
- [x] Verify price check passes a real clinic's numbers (Three Areas £220, no overrides — server computes identically); full wizard submit not completed in browser
- [x] Snatchural room rental: no rental room exists under Snatchural Aesthetics, Ryan's account, or any Snatchural location — asked Ryan which account it should be under
- [ ] Await Ryan's go-live for the price/consent/training security fixes

## Full system audit — 20 October 2026
- [x] Check hosted service, email delivery and security findings — healthy; 149 expired campaign emails; legacy code-security and dependency warnings remain
- [x] Check live patient booking links and calendars with a real signed-in account — 60 URLs respond; three treatment/date/time journeys work; Ryan live diary, booking deep link, search and previous/next month verified
- [x] Audit successful Stripe payments and card capture against booking records — 37 accounts; 339 successful payments and 15 setups; no metadata-linked pending bookings; Caitlin deposit accounting missing and Abbie successful setup not persisted; metadata-free objects unresolved
- [x] Report exceptions and audit limitations without changing bookings or publishing — audit only; no fresh charged booking, no all-clinic signed-in calendar UI test; Supreme/Mr Skulpt unassigned bookings, historic routing differences and overlap/zero-price candidates need review

## Paid booking confirmation recovery
- [x] Check seven pending attempts directly against Stripe; six received zero, seventh has no metadata-matched payment
- [x] Check successful retained practitioner-account payments against MODO; all 17 linked appointments are confirmed
- [x] Remove clinic-account prerequisite in payment/card confirmation; three regression tests pass and browser invocation finds Mr Skulpt's practitioner-account intent without confirming its unpaid attempt; build OK
- [x] Check confirmation delivery for the successful practitioner-account bookings; sent confirmations found except Jordan Morrison (suppressed); Emma Tuck's two treatments share one sent confirmation

## Zero-minute booking availability
- [x] Fix zero-minute date/time availability; regression tests pass and Ryan's 0-minute Personalised Program shows selectable times on 6 November in preview

## Model-slot locations
- [x] Restrict assigned slots to the selected location in both public lists; both location-rule tests pass (Ryan's current treatment eligibility prevents a populated-slot browser check)

## Model-slot booking mismatch
- [x] Release cancelled appointment model-slot claims and repair Supreme's stale slots
- [x] Verify cancellation regression and preserve confirmed bookings
- [x] Hide other practitioners' model slots once a patient picks someone, and refuse mismatches server-side; published to modobook.uk 19 Oct (live check: Supreme badge 8 -> 7 for Rebecca; no clinic currently has an open practitioner-assigned slot, so that exact case is covered by tests only)

## Practitioner messages
- [x] List clinics with no recorded sign-in for four weeks and flag The Nursing Lab's seven upcoming bookings
- [x] Draft one-week account-deletion notice and send Ryan one test only; no clinic sends or deletion scheduled
- [x] Check founding-price messages within practitioner pages
- [x] Remove early-feature-access contact invitation and verify in preview

Goal: MODO runs in an app WebView; dashboard must feel native on phones.

- [x] Global mobile CSS: 44px tap targets, larger inputs, no horizontal overflow
- [x] Dialogs become bottom sheets on phones (safe-area aware, slide up)
- [x] Bottom tab bar: 5 tabs with centre "New" booking button
- [x] Dashboard home: tighter mobile spacing
- [x] Month calendar: compact cells on phones (count badge only)
- [ ] User to review on phone and flag any screens still cramped
- [x] Let configured prescribing-clinic windows override the clinic's normal closed-day message
- [x] Stop Kerri Roma's clinic emails while imported bookings are reviewed
- [x] Prevent temporary billing-check failures from locking paid clinics out
# Supreme patient CSV import

- [x] Load all active and archived patients beyond 1,000
- [x] Prevent repeat imports recreating archived or duplicate patients
- [x] Verify Supreme list and import behavior


# Desktop sidebar parity with phone menu

- [x] Shared menu data module (single source for phone Menu + desktop sidebar)
- [x] Desktop sidebar rebuilt from the phone Menu groups (same items, same order)
- [x] Mobile-only features now on desktop: Memberships, Workspace appearance, Find a prescriber, SMS Marketing, admin
- [x] Verify signed-in in the browser

## Products & stock section (done 23 Sep 2026)
- [x] products / product_purchases / treatment_products tables with owner+staff RLS
- [x] src/lib/products.functions.ts (list, upsert, delete, logPurchase, adjustStock, treatment links)
- [x] /dashboard/products page: totals strip, product cards, purchase log, treatment-link dialog
- [x] Menu item "Products & stock" under Payments (owner/admin only via staff-nav)
- [ ] Commission: deduct product cost before split (next step, awaiting go-ahead)

# Email design system
- [x] Modern clinic-branded booking confirmation and optional clinic imagery
- [x] Appointment, payment, manage-booking and calendar details
- [x] Clinic-name-only sender and clinic-contact Reply-To handling
- [x] Apply the shared design to all patient appointment emails
- [x] Apply the shared design to clinic and staff emails
- [x] Apply the shared design to marketing emails with unsubscribe links
- [x] Apply an appropriate MODO-branded version to account emails
- [x] Add preparation notes, cancellation policy, directions and social links where relevant
- [x] Verify every template in HTML and plain text
- [x] Group all booking medical and consent forms into one patient email
- [x] Booking confirmation buttons: manage appointment, Google Calendar and Apple Calendar
- [ ] Switch delivery to Resend (connection was skipped)

# Clinic-wide rebook reminders
- [x] Add an optional clinic-wide reminder after 90 days without a visit
- [x] Exclude patients who already have an upcoming booking
- [x] Send one follow-up 30 days later, then stop until another completed visit
- [x] Keep treatment-specific rebook and top-up reminders available
- [x] Verify the settings screen and reminder email in preview

- [x] Room rental: Saturdays (shorter opening hours) were greyed out for full-day bookings — fixed month availability so a full-day booking means the whole open day; verified Sat 24/31 Oct bookable on Snatchural page. PREVIEW ONLY until go live.

## Failed subscription payments
- [x] Lock dashboards immediately and preserve billing access; open preview sessions recheck every 10 seconds
- [x] Pause public booking after three days from first failure; enforce single/multi checkout and direct links
- [x] 83 tests pass; verified signed-in billing and overdue public page/direct treatment link; no actual payment collected or locked-owner session tested. Database rules live; page/checkout updates preview-only until publish.

## System note template switch
- [x] Save clinic-level system template preference and add the switch
- [x] Apply preference to shared patient and consultation pickers; 15 tests passed, desktop/mobile checked, off/on exercised with mocked responses (no live setting changed)

## Patient Personal details two-column grid
- [x] Personal details fields arranged in a responsive two-column grid (single column on phones), all nine fields kept including Preferred contact
- [x] Desktop (1280px) and phone (390px) verified as the clinic owner; build OK, preview only
- [x] County moved to sit after Postcode in the Personal details grid; order checked on desktop and phone

## Patient profile four-tab consolidation
- [x] Move Membership terms agreed and Invoices from Overview to the bottom of Photos & Docs, preserving their contents and actions
- [x] Desktop (1280px) and phone (390px) checks passed: both sections absent from Overview, saved Tox Plan agreement wording opens, invoice creator/history opens in Photos & Docs; build OK. No records changed or invoices sent.
- [x] Group existing sections into Overview, Clinical, Appointments & History and Photos & Docs; preserve old deep links and records
- [x] Desktop (1280px) and phone (390px) browser checks pass for all four tabs, field order, invoices, new-note cancellation, cancelled appointments, manual-event cancellation, document chooser, medication-editor cancellation and old deep-link redirects; 17 template/upload tests pass; build OK. No records changed, sends, charges or publish performed.

## Notes header mobile layout
- [x] Phone: Notes title with PDF export on row one, New note beside Treatment diagram as two equal buttons on row two; wide screens unchanged
- [x] Phone (393px) and desktop (1280px) checks passed: both editors open and close, PDF enabled for a patient with notes, Appointments header untouched, no horizontal overflow; build OK, preview only

## Patient quick action buttons equal size
- [x] All buttons in the patient quick actions bar made the same size (160px wide; 44px tall on phones, 32px on desktop); desktop wraps onto extra rows so none are hidden
- [x] Measured in the browser at 393px and 1280px: all eight buttons equal width and height; build OK; preview only

## Patient Appointments tab cleanup
- [x] Remove the Activity timeline feed and its Add event button from the Appointments tab; appointments, communications, notes/forms, prescriptions and documents stay in their own cards
- [x] Browser check at phone width: Activity timeline and Add event gone, appointments card and Communications card intact, all four tabs present; build OK. Preview only, nothing published
