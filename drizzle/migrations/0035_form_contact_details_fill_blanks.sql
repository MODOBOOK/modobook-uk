-- Patient contact details from medical forms: read the patient's own name, date of birth,
-- address, postcode, phone and email from any form's answers, and copy them to the patient
-- profile only where that detail is blank.

CREATE OR REPLACE FUNCTION public.medical_form_parse_dob(p_value text)
RETURNS date
LANGUAGE plpgsql
STABLE
SET search_path TO 'public'
AS $fn$
DECLARE
  v text := btrim(COALESCE(p_value, ''));
  m text[];
  d date;
BEGIN
  IF v = '' THEN RETURN NULL; END IF;
  BEGIN
    m := regexp_match(v, '^(\d{4})-(\d{1,2})-(\d{1,2})(T.*)?$');
    IF m IS NOT NULL THEN
      d := make_date(m[1]::int, m[2]::int, m[3]::int);
    ELSE
      -- UK order: day first
      m := regexp_match(v, '^(\d{1,2})\s*[/.\-]\s*(\d{1,2})\s*[/.\-]\s*(\d{4})$');
      IF m IS NOT NULL THEN
        d := make_date(m[3]::int, m[2]::int, m[1]::int);
      ELSIF v ~* '[a-z]{3,}' AND v ~ '\d{4}' THEN
        d := v::date;
      END IF;
    END IF;
  EXCEPTION WHEN others THEN
    RETURN NULL;
  END;
  IF d IS NULL OR d < DATE '1900-01-01' OR d > CURRENT_DATE THEN RETURN NULL; END IF;
  RETURN d;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.medical_form_clean_value(p_target text, p_value text)
RETURNS text
LANGUAGE plpgsql
STABLE
SET search_path TO 'public'
AS $fn$
DECLARE
  v text := btrim(COALESCE(p_value, ''));
  one_line text;
BEGIN
  IF v = '' THEN RETURN NULL; END IF;
  one_line := btrim(regexp_replace(v, '\s+', ' ', 'g'));
  CASE p_target
    WHEN 'full_name', 'first_name', 'last_name' THEN
      IF one_line ~ '[@{}\[\]<>]' OR length(one_line) > 120 THEN RETURN NULL; END IF;
      IF p_target = 'full_name' AND length(one_line) < 2 THEN RETURN NULL; END IF;
      RETURN one_line;
    WHEN 'email' THEN
      IF lower(one_line) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(one_line) > 254 THEN RETURN NULL; END IF;
      RETURN lower(one_line);
    WHEN 'phone' THEN
      IF one_line !~ '^[0-9+() .\-]{7,24}$' OR length(regexp_replace(one_line, '\D', '', 'g')) < 7 THEN RETURN NULL; END IF;
      RETURN one_line;
    WHEN 'dob' THEN
      RETURN to_char(public.medical_form_parse_dob(v), 'YYYY-MM-DD');
    WHEN 'postcode' THEN
      IF length(one_line) > 12 OR one_line !~ '[0-9A-Za-z]' THEN RETURN NULL; END IF;
      RETURN upper(one_line);
    WHEN 'address' THEN
      v := btrim(regexp_replace(regexp_replace(v, '\s*[\r\n]+\s*', ', ', 'g'), '[ \t]+', ' ', 'g'));
      v := btrim(regexp_replace(v, '(,\s*)+', ', ', 'g'), ', ');
      IF v = '' OR length(v) > 400 THEN RETURN NULL; END IF;
      RETURN v;
    WHEN 'address_line1', 'address_line2', 'city', 'county' THEN
      IF length(one_line) > 200 THEN RETURN NULL; END IF;
      RETURN one_line;
    ELSE
      RETURN NULL;
  END CASE;
END;
$fn$;

-- Which patient detail a question asks for, judged from its wording.
-- Mirrored by detectProfileField in src/lib/form-profile-fields.ts: change both together.
CREATE OR REPLACE FUNCTION public.medical_form_profile_field(p_label text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $fn$
DECLARE
  l text := btrim(regexp_replace(lower(COALESCE(p_label, '')), '[^a-z0-9]+', ' ', 'g'));
BEGIN
  IF l = '' OR array_length(string_to_array(l, ' '), 1) > 8 THEN RETURN NULL; END IF;
  -- Someone else's details (GP, next of kin, the clinic) never go on the patient profile.
  IF l ~ '\m(gp|doctor|doctors|surgery|practice|emergency|kin|clinic|practitioner|prescriber|pharmacy|guardian|parent|partner|witness|referrer|nurse|work|employer|business|company)\M' THEN RETURN NULL; END IF;
  IF l ~ '\m(email|e mail)\M' THEN
    IF l ~ '\m(phone|mobile|telephone|tel|number)\M' THEN RETURN 'phone_or_email'; END IF;
    RETURN 'email';
  END IF;
  IF l ~ '\m(phone|mobile|telephone|tel|cell|contact number|contact no)\M' THEN RETURN 'phone'; END IF;
  IF l ~ '\m(date of birth|dob|d o b|birth date|birthdate|birthday)\M' THEN RETURN 'dob'; END IF;
  IF l ~ '\maddress\M' THEN
    IF l ~ '\m(line 2|address 2|second line|line two)\M' THEN RETURN 'address_line2'; END IF;
    IF l ~ '\m(line 1|address 1|first line|line one)\M' THEN RETURN 'address_line1'; END IF;
    RETURN 'address';
  END IF;
  IF l ~ '\m(postcode|post code|postal code|zip|eircode)\M' THEN RETURN 'postcode'; END IF;
  IF l ~ '^(town|city|town city|city town|town or city|city or town)$' THEN RETURN 'city'; END IF;
  IF l = 'county' THEN RETURN 'county'; END IF;
  IF l ~ '^(your |patient |patients |patient s |client |clients |client s )?(full |legal )?name( of (the )?(patient|client))?$'
     OR l ~ '^(first and last name|first name and last name|first name and surname|name and surname)$' THEN RETURN 'full_name'; END IF;
  IF l ~ '^(your |patient |client )?(first|given) ?names?$' OR l = 'forename' THEN RETURN 'first_name'; END IF;
  IF l ~ '^(your |patient |client )?(surname|last ?name|family ?name)$' THEN RETURN 'last_name'; END IF;
  RETURN NULL;
END;
$fn$;

-- The patient's own contact details found in one form's answers, as
-- { full_name, email, phone, dob, address, address_line1, address_line2, city, county, postcode }.
-- A question's own "profileField" setting wins, then well-known answer keys, then the wording.
CREATE OR REPLACE FUNCTION public.medical_form_contact_details(p_schema jsonb, p_response jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path TO 'public'
AS $fn$
DECLARE
  r jsonb := CASE WHEN jsonb_typeof(p_response) = 'object' THEN p_response ELSE '{}'::jsonb END;
  v_has_steps boolean := p_schema IS NOT NULL AND jsonb_typeof(p_schema) = 'object' AND jsonb_typeof(p_schema->'steps') = 'array';
  v_pass int;
  v_step jsonb;
  v_el jsonb;
  v_id text;
  v_explicit text;
  v_target text;
  v_raw text;
  v_val text;
  v_key text;
  m text[];
  v_full text; v_first text; v_last text; v_email text; v_phone text; v_dob text;
  v_addr text; v_l1 text; v_l2 text; v_city text; v_county text; v_pc text;
BEGIN
  FOR v_pass IN 1..2 LOOP
    IF v_pass = 2 THEN
      -- Well-known answer keys used by the built-in forms.
      FOR v_target, v_key IN
        SELECT t, k FROM (VALUES
          (1, 'full_name', 'full_name'), (2, 'full_name', 'name'),
          (3, 'email', 'email'), (4, 'email', 'email_address'),
          (5, 'phone', 'phone'), (6, 'phone', 'mobile'), (7, 'phone', 'contact_number'), (8, 'phone', 'telephone'),
          (9, 'dob', 'dob'), (10, 'dob', 'date_of_birth'),
          (11, 'address_line1', 'address_line1'), (12, 'address_line1', 'address_1'), (13, 'address_line1', 'address1'),
          (14, 'address_line1', 'street'), (15, 'address_line1', 'street_address'),
          (16, 'address_line2', 'address_line2'), (17, 'address_line2', 'address_2'), (18, 'address_line2', 'address2'),
          (19, 'city', 'city'), (20, 'city', 'town'),
          (21, 'county', 'county'),
          (22, 'postcode', 'postcode'), (23, 'postcode', 'postal_code'), (24, 'postcode', 'zip'),
          (25, 'address', 'address'), (26, 'address', 'home_address')
        ) AS keys(o, t, k) ORDER BY o
      LOOP
        CONTINUE WHEN jsonb_typeof(r->v_key) IS DISTINCT FROM 'string';
        v_val := public.medical_form_clean_value(v_target, r->>v_key);
        CONTINUE WHEN v_val IS NULL;
        CASE v_target
          WHEN 'full_name' THEN v_full := COALESCE(v_full, v_val);
          WHEN 'email' THEN v_email := COALESCE(v_email, v_val);
          WHEN 'phone' THEN v_phone := COALESCE(v_phone, v_val);
          WHEN 'dob' THEN v_dob := COALESCE(v_dob, v_val);
          WHEN 'address' THEN v_addr := COALESCE(v_addr, v_val);
          WHEN 'address_line1' THEN v_l1 := COALESCE(v_l1, v_val);
          WHEN 'address_line2' THEN v_l2 := COALESCE(v_l2, v_val);
          WHEN 'city' THEN v_city := COALESCE(v_city, v_val);
          WHEN 'county' THEN v_county := COALESCE(v_county, v_val);
          WHEN 'postcode' THEN v_pc := COALESCE(v_pc, v_val);
          ELSE NULL;
        END CASE;
      END LOOP;
    END IF;

    CONTINUE WHEN NOT v_has_steps;
    FOR v_step IN SELECT * FROM jsonb_array_elements(p_schema->'steps') LOOP
      CONTINUE WHEN jsonb_typeof(v_step) IS DISTINCT FROM 'object' OR jsonb_typeof(v_step->'elements') IS DISTINCT FROM 'array';
      FOR v_el IN SELECT * FROM jsonb_array_elements(v_step->'elements') LOOP
        CONTINUE WHEN jsonb_typeof(v_el) IS DISTINCT FROM 'object';
        CONTINUE WHEN COALESCE(v_el->>'type', '') NOT IN ('field', 'text', 'email', 'tel', 'date', 'textarea');
        v_id := v_el->>'id';
        CONTINUE WHEN v_id IS NULL OR jsonb_typeof(r->v_id) IS DISTINCT FROM 'string';
        v_raw := r->>v_id;
        CONTINUE WHEN btrim(v_raw) = '';

        v_explicit := CASE WHEN jsonb_typeof(v_el->'profileField') = 'string' THEN lower(v_el->>'profileField') ELSE '' END;
        IF v_explicit NOT IN ('none', 'full_name', 'first_name', 'last_name', 'dob', 'phone', 'email',
                              'address', 'address_line1', 'address_line2', 'city', 'county', 'postcode') THEN
          v_explicit := '';
        END IF;
        IF v_pass = 1 THEN
          CONTINUE WHEN v_explicit IN ('', 'none');
          v_target := v_explicit;
        ELSE
          CONTINUE WHEN v_explicit <> '';
          v_target := public.medical_form_profile_field(COALESCE(v_el->>'label', v_el->>'text', ''));
          CONTINUE WHEN v_target IS NULL;
        END IF;

        IF v_target = 'phone_or_email' THEN
          v_target := CASE WHEN v_raw LIKE '%@%' THEN 'email' ELSE 'phone' END;
        END IF;
        v_val := public.medical_form_clean_value(v_target, v_raw);
        CONTINUE WHEN v_val IS NULL;
        CASE v_target
          WHEN 'full_name' THEN v_full := COALESCE(v_full, v_val);
          WHEN 'first_name' THEN v_first := COALESCE(v_first, v_val);
          WHEN 'last_name' THEN v_last := COALESCE(v_last, v_val);
          WHEN 'email' THEN v_email := COALESCE(v_email, v_val);
          WHEN 'phone' THEN v_phone := COALESCE(v_phone, v_val);
          WHEN 'dob' THEN v_dob := COALESCE(v_dob, v_val);
          WHEN 'address' THEN v_addr := COALESCE(v_addr, v_val);
          WHEN 'address_line1' THEN v_l1 := COALESCE(v_l1, v_val);
          WHEN 'address_line2' THEN v_l2 := COALESCE(v_l2, v_val);
          WHEN 'city' THEN v_city := COALESCE(v_city, v_val);
          WHEN 'county' THEN v_county := COALESCE(v_county, v_val);
          WHEN 'postcode' THEN v_pc := COALESCE(v_pc, v_val);
          ELSE NULL;
        END CASE;
      END LOOP;
    END LOOP;
  END LOOP;

  -- First name + surname asked separately.
  IF v_full IS NULL AND v_first IS NOT NULL AND v_last IS NOT NULL THEN
    v_full := v_first || ' ' || v_last;
  END IF;
  -- A postcode written at the end of a one-box address.
  IF v_pc IS NULL AND v_addr IS NOT NULL THEN
    m := regexp_match(upper(v_addr), '\m([A-Z]{1,2}[0-9][0-9A-Z]?) ?([0-9][A-Z]{2})[ ,.]*$');
    IF m IS NOT NULL THEN v_pc := m[1] || ' ' || m[2]; END IF;
  END IF;
  IF v_addr IS NULL AND v_l1 IS NOT NULL THEN
    v_addr := concat_ws(', ', v_l1, v_l2, v_city, v_county, v_pc);
  END IF;
  IF v_l1 IS NULL AND v_addr IS NOT NULL THEN
    v_l1 := v_addr;
  END IF;

  RETURN jsonb_strip_nulls(jsonb_build_object(
    'full_name', v_full, 'email', v_email, 'phone', v_phone, 'dob', v_dob,
    'address', v_addr, 'address_line1', v_l1, 'address_line2', v_l2,
    'city', v_city, 'county', v_county, 'postcode', v_pc));
END;
$fn$;

-- Copies those details onto one patient, only into fields that are blank.
-- Returns true when something was filled in.
CREATE OR REPLACE FUNCTION public.apply_medical_form_contact_details(p_client_id uuid, p_profile_id uuid, p_details jsonb)
RETURNS boolean
LANGUAGE plpgsql
SET search_path TO 'public'
AS $fn$
DECLARE
  c public.clinic_clients%ROWTYPE;
  d jsonb := CASE WHEN jsonb_typeof(p_details) = 'object' THEN p_details ELSE '{}'::jsonb END;
  n_name text; n_email text; n_phone text; n_dob date; n_pc text;
  n_l1 text; n_l2 text; n_city text; n_county text; n_addr text;
BEGIN
  IF p_client_id IS NULL OR p_profile_id IS NULL OR d = '{}'::jsonb THEN RETURN false; END IF;
  SELECT * INTO c FROM public.clinic_clients WHERE id = p_client_id AND profile_id = p_profile_id FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;

  -- Name: only when there is none, or only a stand-in the system wrote.
  IF btrim(COALESCE(c.full_name, '')) = ''
     OR lower(btrim(c.full_name)) IN ('patient', 'unnamed patient')
     OR (btrim(COALESCE(c.email, '')) <> '' AND lower(btrim(c.full_name)) = lower(btrim(c.email))) THEN
    n_name := public.medical_form_clean_value('full_name', d->>'full_name');
  END IF;

  -- Email: only when blank, and never one another patient of the same clinic already has.
  IF btrim(COALESCE(c.email, '')) = '' THEN
    n_email := public.medical_form_clean_value('email', d->>'email');
    IF n_email IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.clinic_clients o
      WHERE o.profile_id = c.profile_id AND o.id <> c.id AND lower(o.email) = n_email
    ) THEN
      n_email := NULL;
    END IF;
  END IF;

  IF btrim(COALESCE(c.phone, '')) = '' THEN
    n_phone := NULLIF(btrim(COALESCE(d->>'phone', '')), '');
  END IF;
  IF c.dob IS NULL THEN
    n_dob := public.medical_form_parse_dob(d->>'dob');
  END IF;
  IF btrim(COALESCE(c.postcode, '')) = '' THEN
    n_pc := public.medical_form_clean_value('postcode', d->>'postcode');
  END IF;

  -- Address: only when no address at all is on file, so two addresses are never mixed.
  IF btrim(COALESCE(c.address_line1, '')) = '' AND btrim(COALESCE(c.address, '')) = '' THEN
    n_l1 := NULLIF(btrim(COALESCE(d->>'address_line1', d->>'address', '')), '');
    n_addr := NULLIF(btrim(COALESCE(d->>'address', d->>'address_line1', '')), '');
    IF n_l1 IS NOT NULL THEN
      IF btrim(COALESCE(c.address_line2, '')) = '' THEN n_l2 := NULLIF(btrim(COALESCE(d->>'address_line2', '')), ''); END IF;
      IF btrim(COALESCE(c.city, '')) = '' THEN n_city := NULLIF(btrim(COALESCE(d->>'city', '')), ''); END IF;
      IF btrim(COALESCE(c.county, '')) = '' THEN n_county := NULLIF(btrim(COALESCE(d->>'county', '')), ''); END IF;
    END IF;
  END IF;

  IF COALESCE(n_name, n_email, n_phone, n_pc, n_l1, n_l2, n_city, n_county, n_addr) IS NULL AND n_dob IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.clinic_clients
     SET full_name     = COALESCE(n_name, full_name),
         email         = COALESCE(n_email, email),
         phone         = COALESCE(n_phone, phone),
         dob           = COALESCE(n_dob, dob),
         postcode      = COALESCE(n_pc, postcode),
         address_line1 = COALESCE(n_l1, address_line1),
         address_line2 = COALESCE(n_l2, address_line2),
         city          = COALESCE(n_city, city),
         county        = COALESCE(n_county, county),
         address       = COALESCE(n_addr, address),
         updated_at    = now()
   WHERE id = c.id AND profile_id = c.profile_id;
  RETURN true;
END;
$fn$;

-- Internal helpers: only the form-saving functions (which run as the owner) and the backend call them.
REVOKE ALL ON FUNCTION public.medical_form_parse_dob(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.medical_form_clean_value(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.medical_form_profile_field(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.medical_form_contact_details(jsonb, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.apply_medical_form_contact_details(uuid, uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.medical_form_parse_dob(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.medical_form_clean_value(text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.medical_form_profile_field(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.medical_form_contact_details(jsonb, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.apply_medical_form_contact_details(uuid, uuid, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.submit_medical_form(p_token text, p_response jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_form record;
  v_client_id uuid;
  v_email text;
  v_phone text;
  v_name text;
  v_dob date;
  v_address text;
  v_address_line1 text;
  v_address_line2 text;
  v_postcode text;
  v_city text;
  v_county text;
  v_gp_name text;
  v_gp_address text;
  v_emergency_name text;
  v_emergency_phone text;
  v_allergies text;
  v_schema jsonb;
  v_d jsonb;
BEGIN
  SELECT amf.*, a.patient_name, a.patient_email, a.patient_phone, a.patient_dob, a.patient_address
  INTO v_form
  FROM public.appointment_medical_forms amf
  LEFT JOIN public.appointments a ON a.id = amf.appointment_id
  WHERE amf.token = p_token
  LIMIT 1;

  IF v_form.id IS NULL THEN
    RETURN false;
  END IF;

  IF v_form.status = 'submitted' THEN
    RETURN true;
  END IF;

  -- The patient's own details, read from the form's questions (see medical_form_contact_details).
  BEGIN
    SELECT schema INTO v_schema FROM public.medical_form_templates WHERE id = v_form.template_id;
    v_d := public.medical_form_contact_details(v_schema, p_response);
  EXCEPTION WHEN others THEN
    RAISE WARNING 'medical_form_contact_details failed: %', SQLERRM;
    v_d := '{}'::jsonb;
  END;
  v_d := COALESCE(v_d, '{}'::jsonb);

  -- The address the form was sent to identifies the patient; a typed email only fills a gap.
  v_email := lower(NULLIF(trim(COALESCE(NULLIF(trim(v_form.recipient_email), ''), NULLIF(trim(v_form.patient_email), ''), v_d->>'email', '')), ''));
  v_phone := NULLIF(trim(COALESCE(v_d->>'phone', v_form.recipient_phone, v_form.patient_phone, '')), '');
  v_name := NULLIF(trim(COALESCE(v_d->>'full_name', v_form.patient_name, '')), '');
  v_address_line1 := v_d->>'address_line1';
  v_address_line2 := v_d->>'address_line2';
  v_postcode := v_d->>'postcode';
  v_city := v_d->>'city';
  v_county := v_d->>'county';
  v_address := NULLIF(trim(COALESCE(v_d->>'address',
    NULLIF(trim(concat_ws(', ',
      NULLIF(v_form.patient_address->>'line1',''),
      NULLIF(v_form.patient_address->>'line2',''),
      NULLIF(v_form.patient_address->>'city',''),
      NULLIF(v_form.patient_address->>'postcode',''),
      NULLIF(v_form.patient_address->>'country','')
    )), ''),
    '')), '');
  IF v_address IS NULL AND (v_address_line1 IS NOT NULL OR v_postcode IS NOT NULL) THEN
    v_address := NULLIF(trim(concat_ws(', ', v_address_line1, v_address_line2, v_city, v_county, v_postcode)), '');
  END IF;
  v_gp_name := NULLIF(trim(COALESCE(p_response->>'gp_name', p_response->>'doctor_name', '')), '');
  v_gp_address := NULLIF(trim(COALESCE(p_response->>'gp_address', p_response->>'gp_practice', p_response->>'gp_surgery', '')), '');
  v_emergency_name := NULLIF(trim(COALESCE(p_response->>'emergency_contact_name', p_response->>'next_of_kin_name', p_response->>'nok_name', '')), '');
  v_emergency_phone := NULLIF(trim(COALESCE(p_response->>'emergency_contact_phone', p_response->>'next_of_kin_phone', p_response->>'nok_phone', '')), '');
  v_allergies := NULLIF(trim(COALESCE(p_response->>'allergies_details', p_response->>'allergy_details', p_response->>'known_allergies', p_response->>'allergies', '')), '');

  BEGIN
    v_dob := COALESCE(NULLIF(v_d->>'dob', '')::date, v_form.patient_dob);
  EXCEPTION WHEN others THEN
    v_dob := v_form.patient_dob;
  END;

  IF v_form.client_id IS NOT NULL THEN
    v_client_id := v_form.client_id;
  ELSIF v_email IS NOT NULL THEN
    SELECT id INTO v_client_id
    FROM public.clinic_clients
    WHERE profile_id = v_form.profile_id AND lower(email) = v_email
    ORDER BY created_at DESC LIMIT 1;
  END IF;

  IF v_client_id IS NULL THEN
    INSERT INTO public.clinic_clients (
      profile_id, full_name, email, phone, dob, address,
      address_line1, address_line2, postcode, city, county,
      gp_name, gp_address, emergency_contact_name, emergency_contact_phone,
      allergies, has_allergies, medical_form_data, medical_form_updated_at
    ) VALUES (
      v_form.profile_id, COALESCE(v_name, v_email, 'Patient'), v_email, v_phone, v_dob, v_address,
      v_address_line1, v_address_line2, v_postcode, v_city, v_county,
      v_gp_name, v_gp_address, v_emergency_name, v_emergency_phone,
      v_allergies, v_allergies IS NOT NULL, p_response, now()
    )
    RETURNING id INTO v_client_id;
  ELSE
    UPDATE public.clinic_clients
    SET gp_name = COALESCE(v_gp_name, gp_name),
        gp_address = COALESCE(v_gp_address, gp_address),
        emergency_contact_name = COALESCE(v_emergency_name, emergency_contact_name),
        emergency_contact_phone = COALESCE(v_emergency_phone, emergency_contact_phone),
        allergies = COALESCE(v_allergies, allergies),
        has_allergies = has_allergies OR (v_allergies IS NOT NULL),
        medical_form_data = p_response,
        medical_form_updated_at = now(),
        updated_at = now()
    WHERE id = v_client_id AND profile_id = v_form.profile_id;

    -- Name, date of birth, address, postcode, phone and email only fill blanks; nothing on file is replaced.
    BEGIN
      PERFORM public.apply_medical_form_contact_details(v_client_id, v_form.profile_id, jsonb_strip_nulls(jsonb_build_object(
        'full_name', v_name, 'email', v_email, 'phone', v_phone, 'dob', v_dob,
        'address', v_address, 'address_line1', v_address_line1, 'address_line2', v_address_line2,
        'city', v_city, 'county', v_county, 'postcode', v_postcode)));
    EXCEPTION WHEN others THEN
      RAISE WARNING 'apply_medical_form_contact_details failed: %', SQLERRM;
    END;
  END IF;

  UPDATE public.appointment_medical_forms
  SET response = p_response, status = 'submitted', submitted_at = now(),
      client_id = COALESCE(client_id, v_client_id),
      recipient_email = COALESCE(recipient_email, v_email),
      recipient_phone = COALESCE(recipient_phone, v_phone)
  WHERE id = v_form.id;

  IF v_form.appointment_id IS NOT NULL THEN
    UPDATE public.appointments
    SET patient_user_id = COALESCE(patient_user_id, auth.uid()),
        patient_name = COALESCE(NULLIF(patient_name, ''), v_name, patient_name),
        patient_email = COALESCE(NULLIF(patient_email, ''), v_email, patient_email),
        patient_phone = COALESCE(NULLIF(patient_phone, ''), v_phone),
        patient_dob = COALESCE(patient_dob, v_dob),
        patient_address = COALESCE(patient_address, to_jsonb(v_address))
    WHERE id = v_form.appointment_id;

    UPDATE public.consultations
    SET patient_id = COALESCE(patient_id, v_client_id),
        medical = COALESCE(medical, '{}'::jsonb) || jsonb_build_object('medical_form', p_response, 'medical_form_id', v_form.id, 'submitted_at', now()),
        updated_at = now()
    WHERE appointment_id = v_form.appointment_id AND profile_id = v_form.profile_id;
  END IF;

  RETURN true;
END;
$function$;
CREATE OR REPLACE FUNCTION public.sync_medical_form_to_client()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_email text;
  v_name text;
  v_client_id uuid;
  v_resp jsonb;
  v_schema jsonb;
  v_step jsonb;
  v_el jsonb;
  v_label text;
  v_eid text;
  v_val text;
  v_allergies text;
  v_allergies_flag text;
  v_gp_name text;
  v_gp_address text;
  v_emerg_name text;
  v_emerg_phone text;
  v_dob date;
  v_has_allergies boolean;
  v_has_allergies_provided boolean;
  v_addr_line1 text;
  v_addr_line2 text;
  v_city text;
  v_postcode text;
  v_country text;
  v_phone text;
BEGIN
  IF NEW.status <> 'submitted' OR NEW.response IS NULL THEN
    RETURN NEW;
  END IF;

  v_resp := NEW.response;

  -- 1) Canonical keys (system forms / snake_case)
  v_allergies := NULLIF(trim(COALESCE(v_resp->>'allergies_details', v_resp->>'allergy_details', v_resp->>'known_allergies', v_resp->>'allergies', '')), '');
  IF v_allergies IS NOT NULL AND lower(v_allergies) IN ('yes','no','y','n','true','false') THEN
    v_allergies := NULLIF(trim(COALESCE(v_resp->>'allergies_details', v_resp->>'allergy_details', v_resp->>'known_allergies', '')), '');
  END IF;
  v_allergies_flag := lower(COALESCE(v_resp->>'has_allergies', v_resp->>'allergies', v_resp->>'any_allergies', ''));

  v_gp_name     := NULLIF(trim(COALESCE(v_resp->>'gp_name', v_resp->>'gp', v_resp->>'doctor_name', '')), '');
  v_gp_address  := NULLIF(trim(COALESCE(v_resp->>'gp_address', v_resp->>'gp_surgery', v_resp->>'gp_practice', '')), '');
  v_emerg_name  := NULLIF(trim(COALESCE(v_resp->>'emergency_contact_name', v_resp->>'emergency_name', v_resp->>'next_of_kin_name', v_resp->>'nok_name', '')), '');
  v_emerg_phone := NULLIF(trim(COALESCE(v_resp->>'emergency_contact_phone', v_resp->>'emergency_phone', v_resp->>'next_of_kin_phone', v_resp->>'nok_phone', '')), '');
  v_country     := NULLIF(trim(COALESCE(v_resp->>'country', '')), '');

  -- 2) Label-based fallback: practitioner-built forms key responses by element id.
  --    Walk the template schema and map field labels to the profile fields.
  IF NEW.template_id IS NOT NULL THEN
    SELECT schema INTO v_schema FROM public.medical_form_templates WHERE id = NEW.template_id;

    IF v_schema IS NOT NULL AND jsonb_typeof(v_schema->'steps') = 'array' THEN
      FOR v_step IN SELECT * FROM jsonb_array_elements(v_schema->'steps') LOOP
        IF jsonb_typeof(v_step->'elements') <> 'array' THEN CONTINUE; END IF;
        FOR v_el IN SELECT * FROM jsonb_array_elements(v_step->'elements') LOOP
          v_eid := v_el->>'id';
          v_label := lower(coalesce(v_el->>'label', v_el->>'text', ''));
          IF v_eid IS NULL OR v_label = '' THEN CONTINUE; END IF;
          v_val := NULLIF(trim(coalesce(v_resp->>v_eid, '')), '');
          IF v_val IS NULL THEN CONTINUE; END IF;

          -- Allergies detail
          IF v_allergies IS NULL AND (
               v_label LIKE '%allerg%' AND (v_label LIKE '%detail%' OR v_label LIKE '%list%' OR v_label LIKE '%which%' OR v_label LIKE '%specify%' OR v_label LIKE '%known%' OR v_label ~ 'what.*allerg')
             ) AND lower(v_val) NOT IN ('yes','no','y','n','true','false') THEN
            v_allergies := v_val;
          END IF;

          -- Allergies yes/no flag
          IF v_allergies_flag = '' AND (v_label ~ '(do you have|any).*allerg' OR v_label = 'allergies' OR v_label LIKE 'has allerg%') THEN
            v_allergies_flag := lower(v_val);
          END IF;

          -- GP name / practice
          IF v_gp_name IS NULL AND (v_label ~ '(gp|doctor|general practitioner).*(name)?' AND v_label NOT LIKE '%address%' AND v_label NOT LIKE '%surgery%' AND v_label NOT LIKE '%practice%') THEN
            v_gp_name := v_val;
          END IF;
          IF v_gp_address IS NULL AND (v_label LIKE '%gp%address%' OR v_label LIKE '%gp%surgery%' OR v_label LIKE '%gp%practice%' OR v_label LIKE '%doctor%address%' OR v_label LIKE '%surgery%address%') THEN
            v_gp_address := v_val;
          END IF;

          -- Emergency contact / next of kin
          IF v_emerg_name IS NULL AND (
              (v_label LIKE '%emergency%contact%' AND v_label LIKE '%name%')
              OR (v_label LIKE '%next of kin%' AND (v_label LIKE '%name%' OR v_label = 'next of kin'))
              OR v_label = 'emergency contact'
          ) THEN
            v_emerg_name := v_val;
          END IF;
          IF v_emerg_phone IS NULL AND (
              (v_label LIKE '%emergency%' AND (v_label LIKE '%phone%' OR v_label LIKE '%number%' OR v_label LIKE '%tel%' OR v_label LIKE '%mobile%'))
              OR (v_label LIKE '%next of kin%' AND (v_label LIKE '%phone%' OR v_label LIKE '%number%' OR v_label LIKE '%tel%' OR v_label LIKE '%mobile%'))
          ) THEN
            v_emerg_phone := v_val;
          END IF;

          -- Country (the patient's own address, phone and date of birth are handled by medical_form_contact_details)
          IF v_country IS NULL AND v_label = 'country' THEN
            v_country := v_val;
          END IF;
        END LOOP;
      END LOOP;
    END IF;
  END IF;

  v_has_allergies_provided := (v_allergies_flag <> '') OR (v_allergies IS NOT NULL);
  v_has_allergies := (v_allergies_flag IN ('yes','y','true'))
                     OR (v_allergies IS NOT NULL
                         AND lower(v_allergies) NOT IN ('no','none','n/a','na','nil','no known allergies','nka'));

  IF NEW.client_id IS NOT NULL THEN
    v_client_id := NEW.client_id;
  ELSIF NEW.appointment_id IS NOT NULL THEN
    SELECT patient_email, patient_name INTO v_email, v_name
      FROM public.appointments WHERE id = NEW.appointment_id;
    IF v_email IS NOT NULL THEN
      SELECT id INTO v_client_id FROM public.clinic_clients
        WHERE profile_id = NEW.profile_id AND lower(email) = lower(v_email) LIMIT 1;
    END IF;
    IF v_client_id IS NULL AND v_name IS NOT NULL THEN
      SELECT id INTO v_client_id FROM public.clinic_clients
        WHERE profile_id = NEW.profile_id AND lower(full_name) = lower(v_name) LIMIT 1;
    END IF;
  END IF;

  IF v_client_id IS NULL THEN
    RETURN NEW;
  END IF;

  UPDATE public.clinic_clients
     SET medical_form_data = v_resp,
         medical_form_updated_at = now(),
         allergies               = COALESCE(v_allergies,   allergies),
         has_allergies           = CASE WHEN v_has_allergies_provided THEN v_has_allergies
                                        ELSE COALESCE(has_allergies, false) END,
         gp_name                 = COALESCE(v_gp_name,     gp_name),
         gp_address              = COALESCE(v_gp_address,  gp_address),
         emergency_contact_name  = COALESCE(v_emerg_name,  emergency_contact_name),
         emergency_contact_phone = COALESCE(v_emerg_phone, emergency_contact_phone),
         country                 = COALESCE(v_country,     country),
         updated_at              = now()
   WHERE id = v_client_id AND profile_id = NEW.profile_id;

  -- Name, date of birth, address, postcode, phone and email only fill blanks; nothing on file is replaced.
  BEGIN
    PERFORM public.apply_medical_form_contact_details(
      v_client_id, NEW.profile_id, public.medical_form_contact_details(v_schema, v_resp));
  EXCEPTION WHEN others THEN
    RAISE WARNING 'medical form contact details not copied: %', SQLERRM;
  END;

  RETURN NEW;
END; $function$;
