<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Category public-menu location allowlists apply to the category, descendants and offers without restricting shared underlying treatments. Why: location-specific edits must not hide unrelated services.
- Room-rental invoice payment choices are independent of booking mode and reuse profiles.invoice_* details; bank-only delivery never creates Stripe checkout. Why: saved invoice settings must stay consistent without changing how renters book.
 - Calendar appointment cards and all their descendants disable native text selection, touch callouts and browser dragging so long presses remain available for rescheduling.
 - Patient PDF leaflets use browser-only PDF.js rendering of all pages at container width rather than native iframe viewers, because mobile in-app browsers can crop documents and omit later pages.
- Scheduled hooks under /api/public/hooks authenticate with the x-cron-secret header checked by isAuthorizedCron (secret lives in private.cron_secret); never accept the publishable key — it is public.

- Public bookings never silently replace the patient's chosen practitioner, and "required" clinics refuse bookings with no choice (validateChosenPractitioner); the chosen practitioner travels in the booking link (?practitionerId). Why: the practitioner decides which Stripe account receives the deposit.
- Payment links tied to an appointment are created on the treating practitioner's payout account (payoutAccountForAppointment). Why: a team member on their own Stripe must receive that booking's money.
- Stripe confirmation searches clinic and retained staff accounts even without a clinic connection, using confirmationAccountIds. Why: successful practitioner-account payments must not be rejected before verification.
- Model-slot claims are released by an appointment cancellation database trigger, scoped to the still-linked appointment and clinic. Why: every cancellation path, including abandoned checkout, must reopen the slot without freeing a replacement booking.
- Public model-slot sections share modelSlotMatchesLocation before treatment eligibility checks. Why: counts and lists must use the same selected-location restriction.
- Booking duration helpers preserve explicit zero duration and enforce a positive time-grid step. Why: calendar gap checks must not impose a minimum treatment duration or let slot loops stall.
- Public booking prices are recomputed server-side (src/lib/booking-price.server.ts) from treatment/practitioner/location/model-slot/add-on/package data plus re-validated codes and credit; requestBooking and requestMultiBooking reject mismatches and charge the server value. Why: the browser must never set what a patient pays.
- Service payment overrides use the shared service-payment calculator with authoritative booking line prices; full-payment services cannot use split plans or bypass upfront payment with cash/card capture. Why: service requirements must agree between public checkout and server charging without changing legacy clinic defaults.
- Training course server functions enforce the Collective plan via assertTrainingAccess, not just the menu. Why: hiding a menu item never stops direct calls.
- Consent-form emails always go to the patient's email on file, never a caller-chosen address. Why: a caller-supplied recipient would leak signing links.
- Signed-consent notifications resolve names from same-clinic appointments or clients before signature fallback and route via the consent's clinic. Why: named alerts must also work for standalone forms without leaking another clinic's patient.
- Course option lists filter shared descriptions per option via courseOptionDescription, and new editor options start with blank descriptions. Why: editing one option must not reveal inherited copy on its siblings; existing stored wording remains intact.
- record_appointment_payment dedupes on the payments history (appointment + payment intent), never on appointments.stripe_payment_intent_id, and records amounts excluding passed-on Stripe fees. Why: the booking flow stores the intent before payment, which previously made every embedded card deposit skip recording.
- Public inserts into tables visitors cannot read (e.g. training_bookings) mint the id server-side and never chain .select() after insert. Why: RETURNING needs SELECT permission, so the insert is rejected as an RLS violation.
- Practitioner referral rewards are driven by paid MODO invoices in referral-rewards.server.ts (joiner discount removed after N paid invoices; referrer free months applied one at a time as a once-coupon). Why: Stripe repeating coupons start counting during the trial.
- Dynamic WhatsApp chat buttons use whatsappLink from src/lib/whatsapp-link.ts. Why: UK local numbers need country-code normalization, while invalid phone fields must not become chat handles.
- Server-only modules that are reachable from a server-function module must read request cookies through createServerOnlyFn (with the @tanstack/react-start/server import inside its body), never as a static top-level import. Why: the dev server's import guard denies that specifier in the client environment, and one such import breaks the whole preview bundle so no page hydrates.
- Clinic discount codes may carry an appointment-date window (discount_codes.appointment_starts_on/ends_on) checked by validate_discount_code with the booking date, both in the browser and in server price verification. Why: campaign codes are entered now but must only apply to appointments in a later period.
- Membership checkout completion runs syncMembershipCredits, and the plan editor defaults blank pot credit to the price for plans with no included treatments. Why: invoice.paid can arrive before the membership row exists and was dropped, leaving paid members at £0.
- Patient-form RPCs use existing is_clinic_member checks (owner or active linked staff); never activate invitations or infer access from the practitioner roster. Why: completed forms must load for activated staff without granting pending accounts access.
- Clinic data export (Settings → Export) is owner-only, scopes every query to the caller's clinic profile id and re-signs only files under that clinic's own clinic-assets folder; the ZIP is assembled in the browser. Why: exports must never contain another clinic's data.

- Online payments add no MODO platform fee; platformFeeCents is a no-op and clinics bear standard Stripe fees. Why: Ryan removed the pass-on fee option (Dec 2026).
- Individual subscription locks reuse practitioner_billing_status and PlatformBillingGate, retaining the existing plan and keeping billing reachable. Why: renewal must not change other clinics or remove patient records.
- Payment access uses shared database functions and the first failed invoice timestamp; public page and both booking submission paths check the same boolean. Why: retries, reconciliation and direct checkout links must not bypass the lock or restart grace.
- Subscription cancellation access is evaluated against current_period_end in both shared access functions, after dashboard failure checks; scheduled cancellation expires even with stale active status. Why: paid time remains usable without delayed Stripe events extending access.
- Designated subscription-recovery invoices supply the saved card to their replacement subscription only after verified same-customer collection; billing reads and paid webhooks share the recovery helper. Why: paying an old invoice must not leave the next renewal using a declined card.
- Billing reconciliation scans accessible and locked clinics, paginates Stripe subscriptions/invoices, verifies subscription ownership and mirrors invoices before status through the injectable reconciliation core. Why: missed failure/cancellation/recovery events must not bypass locks or let replacement subscriptions erase arrears.
- Gift-card checkout uses giftCardPaymentMethods and disables adaptive currency conversion. Why: Stripe can hide GBP-only Clearpay when checkout converts to the visitor's local currency.
- SMS blast tests use persisted blast IDs and a service-only atomic test ledger before sending. Why: reloads, concurrent clicks and client edits must not reset the one-test allowance.
- Sign-up legal review shares PrivacyPolicyContent with the public policy page and uses legalReviewReducer for explicit acceptance. Why: both views must show identical wording and dismissal must never tick the box.
- Patient-details photo uploads use uploadFileBatch and unique storage paths per file. Why: multiple selections must save every photo without collisions or stopping after one failure.
- Patient photo galleries share PatientPhotoCard for viewing and confirmed deletion with always-visible touch controls. Why: both screens must stay usable without hover.
- Platform subscription failure emails resolve recipients from user_roles admin entries and Auth emails in platform-payment-alert.server.ts, with invoice/attempt/admin message IDs. Why: all current platform admins receive independently deduplicated alerts, never clinic staff managers.
- Admin overview uses an exact server-side subscription count after its admin check, filtering active, non-comped Stripe subscriptions. Why: account suspension and row limits must not distort the paid subscription total.
- Discount-code days_of_week restrictions are checked against the appointment date (falling back to today in London only when no date is known). Why: weekend-only codes must be bookable on weekdays for weekend appointments.

- Clinical note templates are clinic-scoped, managed on their dedicated Services & forms page through authenticated owner-only functions, and selected via the shared NoteTemplatePicker with an explicit clinic id; active staff can read templates. Why: reusable wording must stay isolated and patient note-taking must not become template management.
- System note-template visibility is stored on profiles, changed only by the clinic owner, and applied through visibleNoteTemplates in every shared picker; custom templates stay visible. Why: the clinic's saved choice must agree across patient notes and consultations.
- Reminders and delayed confirmation texts send per visit via groupVisits. Why: one message, first time only.
- Campaign emails are fed to the queue via campaign-batching.ts, never bulk-queued. Why: queued emails expire.
- System medical forms change only through admin-checked functions (saveSystemForm/deleteSystemForm), and a database trigger refuses deleting one that is attached or sent. Why: patient answers cascade-delete with the template.
