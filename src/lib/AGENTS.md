# src/lib

- Consultation stages are read and saved through consultation-steps.ts, storing the legacy step number for each stage. Why: older eight-step records share the same column and must open on the right stage.
- System medical forms change only through admin-checked functions (saveSystemForm/deleteSystemForm), and a database trigger refuses deleting one that is attached or sent. Why: patient answers cascade-delete with the template.
- Form answers reach a patient's contact fields only via the database's medical_form_contact_details + apply_medical_form_contact_details (fill-blank); detectProfileField in form-profile-fields.ts mirrors the wording rules. Why: submission, edits and the builder hint must agree, and nothing on file is overwritten.
- Limited-time category windows are decided only by limited-category.ts (state of the category and its ancestors); ended categories are archived, never purged, and public booking paths refuse them via assertOfferStillOpen. Why: the menu, direct links and booking submission must agree, and expiry must not destroy treatments.
- Prescriber clinic-day start times are decided only by clinicDayOpenTimes in clinic-visit-slots.ts, used by the multi-booking page and by clinicVisitStartOpen on the server. Why: offered times and accepted bookings must agree; places are taken by that day's bookings, not by one practitioner's diary.
