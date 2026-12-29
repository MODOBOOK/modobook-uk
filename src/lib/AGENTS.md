# src/lib

- Consultation stages are read and saved through consultation-steps.ts, storing the legacy step number for each stage. Why: older eight-step records share the same column and must open on the right stage.
- System medical forms change only through admin-checked functions (saveSystemForm/deleteSystemForm), and a database trigger refuses deleting one that is attached or sent. Why: patient answers cascade-delete with the template.
- Form answers reach a patient's contact fields only via the database's medical_form_contact_details + apply_medical_form_contact_details (fill-blank); detectProfileField in form-profile-fields.ts mirrors the wording rules. Why: submission, edits and the builder hint must agree, and nothing on file is overwritten.
