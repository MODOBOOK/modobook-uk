# src/lib

- Consultation stages are read and saved through consultation-steps.ts, storing the legacy step number for each stage. Why: older eight-step records share the same column and must open on the right stage.
- System medical forms change only through admin-checked functions (saveSystemForm/deleteSystemForm), and a database trigger refuses deleting one that is attached or sent. Why: patient answers cascade-delete with the template.
