export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      addon_links: {
        Row: {
          addon_id: string
          category_id: string | null
          created_at: string
          discount_amount: number | null
          discount_percent: number | null
          id: string
          treatment_id: string | null
        }
        ComputedFields: never
        Insert: {
          addon_id: string
          category_id?: string | null
          created_at?: string
          discount_amount?: number | null
          discount_percent?: number | null
          id?: string
          treatment_id?: string | null
        }
        Update: {
          addon_id?: string
          category_id?: string | null
          created_at?: string
          discount_amount?: number | null
          discount_percent?: number | null
          id?: string
          treatment_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "addon_links_addon_id_fkey"
            columns: ["addon_id"]
            isOneToOne: false
            referencedRelation: "addons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "addon_links_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "treatment_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "addon_links_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      addons: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          discount_amount: number | null
          discount_percent: number | null
          duration_min: number
          id: string
          name: string
          price_cents: number
          profile_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          discount_amount?: number | null
          discount_percent?: number | null
          duration_min?: number
          id?: string
          name: string
          price_cents?: number
          profile_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          discount_amount?: number | null
          discount_percent?: number | null
          duration_min?: number
          id?: string
          name?: string
          price_cents?: number
          profile_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "addons_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_log: {
        Row: {
          action: string
          actor_user_id: string
          created_at: string
          diff: Json | null
          id: string
          ip_hash: string | null
          reason: string | null
          target_profile_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id: string
          created_at?: string
          diff?: Json | null
          id?: string
          ip_hash?: string | null
          reason?: string | null
          target_profile_id?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string
          created_at?: string
          diff?: Json | null
          id?: string
          ip_hash?: string | null
          reason?: string | null
          target_profile_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_log_target_profile_id_fkey"
            columns: ["target_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_broadcasts: {
        Row: {
          audience: string
          blocks: Json | null
          created_at: string
          cta_text: string | null
          cta_url: string | null
          id: string
          message: string
          recipient_count: number
          recipient_email: string | null
          sent_by: string | null
          subject: string
          template_key: string | null
        }
        ComputedFields: never
        Insert: {
          audience: string
          blocks?: Json | null
          created_at?: string
          cta_text?: string | null
          cta_url?: string | null
          id?: string
          message: string
          recipient_count?: number
          recipient_email?: string | null
          sent_by?: string | null
          subject: string
          template_key?: string | null
        }
        Update: {
          audience?: string
          blocks?: Json | null
          created_at?: string
          cta_text?: string | null
          cta_url?: string | null
          id?: string
          message?: string
          recipient_count?: number
          recipient_email?: string | null
          sent_by?: string | null
          subject?: string
          template_key?: string | null
        }
        Relationships: []
      }
      admin_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          id: string
          invited_by: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
        }
        Relationships: []
      }
      aftercare_templates: {
        Row: {
          body_html: string
          category: string | null
          created_at: string
          delay_hours: number
          id: string
          is_system: boolean
          name: string
          profile_id: string | null
          show_on_public: boolean
          summary: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_html?: string
          category?: string | null
          created_at?: string
          delay_hours?: number
          id?: string
          is_system?: boolean
          name: string
          profile_id?: string | null
          show_on_public?: boolean
          summary?: string | null
          updated_at?: string
        }
        Update: {
          body_html?: string
          category?: string | null
          created_at?: string
          delay_hours?: number
          id?: string
          is_system?: boolean
          name?: string
          profile_id?: string | null
          show_on_public?: boolean
          summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "aftercare_templates_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_aftercare: {
        Row: {
          appointment_id: string
          body_html: string | null
          created_at: string
          id: string
          profile_id: string
          recipient_email: string | null
          recipient_phone: string | null
          send_at: string
          sent_at: string | null
          sent_via: NonNullable<Json>
          status: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          body_html?: string | null
          created_at?: string
          id?: string
          profile_id: string
          recipient_email?: string | null
          recipient_phone?: string | null
          send_at: string
          sent_at?: string | null
          sent_via?: NonNullable<Json>
          status?: string
          token?: string
          updated_at?: string
        }
        Update: {
          appointment_id?: string
          body_html?: string | null
          created_at?: string
          id?: string
          profile_id?: string
          recipient_email?: string | null
          recipient_phone?: string | null
          send_at?: string
          sent_at?: string | null
          sent_via?: NonNullable<Json>
          status?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_aftercare_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_aftercare_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_consents: {
        Row: {
          appointment_id: string | null
          client_id: string | null
          consent_template_id: string
          created_at: string
          id: string
          profile_id: string
          referral_id: string | null
          signature_data: string | null
          signature_name: string | null
          signed_at: string | null
          signed_url: string | null
          status: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          client_id?: string | null
          consent_template_id: string
          created_at?: string
          id?: string
          profile_id: string
          referral_id?: string | null
          signature_data?: string | null
          signature_name?: string | null
          signed_at?: string | null
          signed_url?: string | null
          status?: string
          token?: string
          updated_at?: string
        }
        Update: {
          appointment_id?: string | null
          client_id?: string | null
          consent_template_id?: string
          created_at?: string
          id?: string
          profile_id?: string
          referral_id?: string | null
          signature_data?: string | null
          signature_name?: string | null
          signed_at?: string | null
          signed_url?: string | null
          status?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_consents_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_consents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_consents_consent_template_id_fkey"
            columns: ["consent_template_id"]
            isOneToOne: false
            referencedRelation: "consent_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_consents_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_consents_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "prescriber_referrals"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_extras: {
        Row: {
          appointment_id: string
          created_at: string
          id: string
          name: string
          profile_id: string
          quantity: number
          treatment_id: string | null
          unit_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          created_at?: string
          id?: string
          name: string
          profile_id: string
          quantity?: number
          treatment_id?: string | null
          unit_price?: number
          updated_at?: string
        }
        Update: {
          appointment_id?: string
          created_at?: string
          id?: string
          name?: string
          profile_id?: string
          quantity?: number
          treatment_id?: string | null
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_extras_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_extras_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_extras_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_medical_forms: {
        Row: {
          appointment_id: string | null
          client_id: string | null
          created_at: string
          id: string
          last_reminder_at: string | null
          profile_id: string
          recipient_email: string | null
          recipient_phone: string | null
          reminder_count: number
          response: Json | null
          sent_via: NonNullable<Json>
          status: string
          submitted_at: string | null
          template_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          last_reminder_at?: string | null
          profile_id: string
          recipient_email?: string | null
          recipient_phone?: string | null
          reminder_count?: number
          response?: Json | null
          sent_via?: NonNullable<Json>
          status?: string
          submitted_at?: string | null
          template_id: string
          token?: string
        }
        Update: {
          appointment_id?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          last_reminder_at?: string | null
          profile_id?: string
          recipient_email?: string | null
          recipient_phone?: string | null
          reminder_count?: number
          response?: Json | null
          sent_via?: NonNullable<Json>
          status?: string
          submitted_at?: string | null
          template_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_medical_forms_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_medical_forms_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_medical_forms_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_medical_forms_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "medical_form_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_rebook_reminders_sent: {
        Row: {
          appointment_id: string
          kind: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          kind: string
          sent_at?: string
        }
        Update: {
          appointment_id?: string
          kind?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_rebook_reminders_sent_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_reminder_rules: {
        Row: {
          closing: string | null
          created_at: string
          enabled: boolean
          hours_before: number
          id: string
          intro: string | null
          profile_id: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          closing?: string | null
          created_at?: string
          enabled?: boolean
          hours_before: number
          id?: string
          intro?: string | null
          profile_id: string
          subject?: string | null
        }
        Update: {
          closing?: string | null
          created_at?: string
          enabled?: boolean
          hours_before?: number
          id?: string
          intro?: string | null
          profile_id?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointment_reminder_rules_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_reminders_sent: {
        Row: {
          appointment_id: string
          rule_id: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          rule_id: string
          sent_at?: string
        }
        Update: {
          appointment_id?: string
          rule_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_reminders_sent_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_reminders_sent_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "appointment_reminder_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          addon_ids: string[] | null
          aftercare_html: string | null
          aftercare_sent_at: string | null
          allergies_text: string | null
          amount_paid_cents: number
          amount_refunded_cents: number
          base_amount: number | null
          card_capture_agreed_at: string | null
          card_capture_policy_text: string | null
          card_captured_at: string | null
          checked_out_at: string | null
          checkout_completed_at: string | null
          checkout_discount_cents: number | null
          checkout_method: string | null
          checkout_notes: string | null
          clinic_visit_id: string | null
          consent_signed_url: string | null
          created_at: string
          created_by_practitioner: boolean | null
          deposit_due_at: string | null
          deposit_paid_at: string | null
          deposit_payment_link_id: string | null
          deposit_required_cents: number | null
          discount_amount: number | null
          discount_code_id: string | null
          end_time: string
          has_allergies: boolean
          id: string
          is_demo: boolean
          location_id: string | null
          manage_token: string | null
          model_slot_id: string | null
          notes: string | null
          package_purchase_id: string | null
          patient_address: Json | null
          patient_dob: string | null
          patient_email: string
          patient_name: string
          patient_phone: string | null
          patient_user_id: string | null
          payment_hold_expires_at: string | null
          payment_method: string | null
          payment_status: Database["public"]["Enums"]["payment_status"] | null
          practitioner_id: string | null
          practitioner_notes: string | null
          profile_id: string
          reschedule_count: number
          scheduled_date: string
          start_time: string
          status: Database["public"]["Enums"]["appointment_status"] | null
          stripe_payment_intent_id: string | null
          surcharge_amount: number | null
          total_amount: number | null
          treatment_id: string | null
          treatment_name_snapshot: string | null
          treatment_price_snapshot: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          addon_ids?: string[] | null
          aftercare_html?: string | null
          aftercare_sent_at?: string | null
          allergies_text?: string | null
          amount_paid_cents?: number
          amount_refunded_cents?: number
          base_amount?: number | null
          card_capture_agreed_at?: string | null
          card_capture_policy_text?: string | null
          card_captured_at?: string | null
          checked_out_at?: string | null
          checkout_completed_at?: string | null
          checkout_discount_cents?: number | null
          checkout_method?: string | null
          checkout_notes?: string | null
          clinic_visit_id?: string | null
          consent_signed_url?: string | null
          created_at?: string
          created_by_practitioner?: boolean | null
          deposit_due_at?: string | null
          deposit_paid_at?: string | null
          deposit_payment_link_id?: string | null
          deposit_required_cents?: number | null
          discount_amount?: number | null
          discount_code_id?: string | null
          end_time: string
          has_allergies?: boolean
          id?: string
          is_demo?: boolean
          location_id?: string | null
          manage_token?: string | null
          model_slot_id?: string | null
          notes?: string | null
          package_purchase_id?: string | null
          patient_address?: Json | null
          patient_dob?: string | null
          patient_email: string
          patient_name: string
          patient_phone?: string | null
          patient_user_id?: string | null
          payment_hold_expires_at?: string | null
          payment_method?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"] | null
          practitioner_id?: string | null
          practitioner_notes?: string | null
          profile_id: string
          reschedule_count?: number
          scheduled_date: string
          start_time: string
          status?: Database["public"]["Enums"]["appointment_status"] | null
          stripe_payment_intent_id?: string | null
          surcharge_amount?: number | null
          total_amount?: number | null
          treatment_id?: string | null
          treatment_name_snapshot?: string | null
          treatment_price_snapshot?: number | null
          updated_at?: string
        }
        Update: {
          addon_ids?: string[] | null
          aftercare_html?: string | null
          aftercare_sent_at?: string | null
          allergies_text?: string | null
          amount_paid_cents?: number
          amount_refunded_cents?: number
          base_amount?: number | null
          card_capture_agreed_at?: string | null
          card_capture_policy_text?: string | null
          card_captured_at?: string | null
          checked_out_at?: string | null
          checkout_completed_at?: string | null
          checkout_discount_cents?: number | null
          checkout_method?: string | null
          checkout_notes?: string | null
          clinic_visit_id?: string | null
          consent_signed_url?: string | null
          created_at?: string
          created_by_practitioner?: boolean | null
          deposit_due_at?: string | null
          deposit_paid_at?: string | null
          deposit_payment_link_id?: string | null
          deposit_required_cents?: number | null
          discount_amount?: number | null
          discount_code_id?: string | null
          end_time?: string
          has_allergies?: boolean
          id?: string
          is_demo?: boolean
          location_id?: string | null
          manage_token?: string | null
          model_slot_id?: string | null
          notes?: string | null
          package_purchase_id?: string | null
          patient_address?: Json | null
          patient_dob?: string | null
          patient_email?: string
          patient_name?: string
          patient_phone?: string | null
          patient_user_id?: string | null
          payment_hold_expires_at?: string | null
          payment_method?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"] | null
          practitioner_id?: string | null
          practitioner_notes?: string | null
          profile_id?: string
          reschedule_count?: number
          scheduled_date?: string
          start_time?: string
          status?: Database["public"]["Enums"]["appointment_status"] | null
          stripe_payment_intent_id?: string | null
          surcharge_amount?: number | null
          total_amount?: number | null
          treatment_id?: string | null
          treatment_name_snapshot?: string | null
          treatment_price_snapshot?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_clinic_visit_id_fkey"
            columns: ["clinic_visit_id"]
            isOneToOne: false
            referencedRelation: "prescriber_clinic_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_deposit_payment_link_id_fkey"
            columns: ["deposit_payment_link_id"]
            isOneToOne: false
            referencedRelation: "payment_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_discount_code_id_fkey"
            columns: ["discount_code_id"]
            isOneToOne: false
            referencedRelation: "discount_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_model_slot_id_fkey"
            columns: ["model_slot_id"]
            isOneToOne: false
            referencedRelation: "model_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_package_purchase_id_fkey"
            columns: ["package_purchase_id"]
            isOneToOne: false
            referencedRelation: "package_purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "practitioners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      associate_access_log: {
        Row: {
          action: string
          actor_name: string | null
          actor_user_id: string | null
          associate_profile_id: string | null
          client_id: string | null
          client_name: string | null
          clinic_profile_id: string
          consent_clinical: boolean
          consent_logged: boolean
          consent_minimum: boolean
          created_at: string
          id: string
          lawful_basis: string | null
          link_id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string
          actor_name?: string | null
          actor_user_id?: string | null
          associate_profile_id?: string | null
          client_id?: string | null
          client_name?: string | null
          clinic_profile_id: string
          consent_clinical?: boolean
          consent_logged?: boolean
          consent_minimum?: boolean
          created_at?: string
          id?: string
          lawful_basis?: string | null
          link_id: string
          reason?: string | null
        }
        Update: {
          action?: string
          actor_name?: string | null
          actor_user_id?: string | null
          associate_profile_id?: string | null
          client_id?: string | null
          client_name?: string | null
          clinic_profile_id?: string
          consent_clinical?: boolean
          consent_logged?: boolean
          consent_minimum?: boolean
          created_at?: string
          id?: string
          lawful_basis?: string | null
          link_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "associate_access_log_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "clinic_associates"
            referencedColumns: ["id"]
          },
        ]
      }
      associate_documents: {
        Row: {
          associate_profile_id: string | null
          clinic_profile_id: string
          created_at: string
          created_by: string | null
          expires_on: string | null
          file_name: string | null
          file_path: string | null
          id: string
          issued_on: string | null
          kind: string
          link_id: string
          notes: string | null
          outcome: string | null
          reference_number: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          associate_profile_id?: string | null
          clinic_profile_id: string
          created_at?: string
          created_by?: string | null
          expires_on?: string | null
          file_name?: string | null
          file_path?: string | null
          id?: string
          issued_on?: string | null
          kind?: string
          link_id: string
          notes?: string | null
          outcome?: string | null
          reference_number?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          associate_profile_id?: string | null
          clinic_profile_id?: string
          created_at?: string
          created_by?: string | null
          expires_on?: string | null
          file_name?: string | null
          file_path?: string | null
          id?: string
          issued_on?: string | null
          kind?: string
          link_id?: string
          notes?: string | null
          outcome?: string | null
          reference_number?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "associate_documents_associate_profile_id_fkey"
            columns: ["associate_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "associate_documents_clinic_profile_id_fkey"
            columns: ["clinic_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "associate_documents_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "clinic_associates"
            referencedColumns: ["id"]
          },
        ]
      }
      associate_incidents: {
        Row: {
          action_taken: string | null
          appointment_id: string | null
          associate_profile_id: string | null
          client_id: string | null
          clinic_profile_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          link_id: string
          occurred_at: string
          resolved_at: string | null
          severity: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_taken?: string | null
          appointment_id?: string | null
          associate_profile_id?: string | null
          client_id?: string | null
          clinic_profile_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          link_id: string
          occurred_at?: string
          resolved_at?: string | null
          severity?: string
          title: string
          updated_at?: string
        }
        Update: {
          action_taken?: string | null
          appointment_id?: string | null
          associate_profile_id?: string | null
          client_id?: string | null
          clinic_profile_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          link_id?: string
          occurred_at?: string
          resolved_at?: string | null
          severity?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "associate_incidents_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "associate_incidents_associate_profile_id_fkey"
            columns: ["associate_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "associate_incidents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "associate_incidents_clinic_profile_id_fkey"
            columns: ["clinic_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "associate_incidents_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "clinic_associates"
            referencedColumns: ["id"]
          },
        ]
      }
      associate_meetings: {
        Row: {
          actions: string | null
          associate_profile_id: string | null
          attendees: string | null
          clinic_profile_id: string
          created_at: string
          created_by: string | null
          id: string
          link_id: string
          met_at: string
          next_meeting_on: string | null
          notes: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actions?: string | null
          associate_profile_id?: string | null
          attendees?: string | null
          clinic_profile_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          link_id: string
          met_at?: string
          next_meeting_on?: string | null
          notes?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          actions?: string | null
          associate_profile_id?: string | null
          attendees?: string | null
          clinic_profile_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          link_id?: string
          met_at?: string
          next_meeting_on?: string | null
          notes?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "associate_meetings_associate_profile_id_fkey"
            columns: ["associate_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "associate_meetings_clinic_profile_id_fkey"
            columns: ["clinic_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "associate_meetings_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "clinic_associates"
            referencedColumns: ["id"]
          },
        ]
      }
      availability_overrides: {
        Row: {
          created_at: string
          date: string
          end_time: string
          id: string
          location_id: string | null
          practitioner_id: string | null
          profile_id: string
          publish_at: string | null
          slot_interval: number
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          end_time: string
          id?: string
          location_id?: string | null
          practitioner_id?: string | null
          profile_id: string
          publish_at?: string | null
          slot_interval?: number
          start_time: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          end_time?: string
          id?: string
          location_id?: string | null
          practitioner_id?: string | null
          profile_id?: string
          publish_at?: string | null
          slot_interval?: number
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_overrides_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "availability_overrides_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "practitioners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "availability_overrides_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      availability_rules: {
        Row: {
          created_at: string
          cycle_length: number
          day_of_week: number
          effective_from: string | null
          effective_to: string | null
          end_time: string
          id: string
          location_id: string | null
          practitioner_id: string | null
          profile_id: string
          slot_interval: number
          start_time: string
          updated_at: string
          weeks_mask: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cycle_length?: number
          day_of_week: number
          effective_from?: string | null
          effective_to?: string | null
          end_time: string
          id?: string
          location_id?: string | null
          practitioner_id?: string | null
          profile_id: string
          slot_interval?: number
          start_time: string
          updated_at?: string
          weeks_mask?: number
        }
        Update: {
          created_at?: string
          cycle_length?: number
          day_of_week?: number
          effective_from?: string | null
          effective_to?: string | null
          end_time?: string
          id?: string
          location_id?: string | null
          practitioner_id?: string | null
          profile_id?: string
          slot_interval?: number
          start_time?: string
          updated_at?: string
          weeks_mask?: number
        }
        Relationships: [
          {
            foreignKeyName: "availability_rules_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "availability_rules_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "practitioners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "availability_rules_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_dates: {
        Row: {
          created_at: string
          date: string
          id: string
          location_id: string | null
          practitioner_id: string | null
          profile_id: string
          reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          location_id?: string | null
          practitioner_id?: string | null
          profile_id: string
          reason?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          location_id?: string | null
          practitioner_id?: string | null
          profile_id?: string
          reason?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocked_dates_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_dates_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "practitioners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_dates_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_times: {
        Row: {
          created_at: string
          date: string
          end_time: string
          id: string
          location_id: string | null
          practitioner_id: string | null
          profile_id: string
          reason: string | null
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          end_time: string
          id?: string
          location_id?: string | null
          practitioner_id?: string | null
          profile_id: string
          reason?: string | null
          start_time: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          end_time?: string
          id?: string
          location_id?: string | null
          practitioner_id?: string | null
          profile_id?: string
          reason?: string | null
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocked_times_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_times_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "practitioners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_times_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_expenses: {
        Row: {
          amount_cents: number
          category: string
          created_at: string
          end_date: string | null
          frequency: string
          id: string
          name: string
          notes: string | null
          profile_id: string
          start_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          category?: string
          created_at?: string
          end_date?: string | null
          frequency?: string
          id?: string
          name: string
          notes?: string | null
          profile_id: string
          start_date?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          category?: string
          created_at?: string
          end_date?: string | null
          frequency?: string
          id?: string
          name?: string
          notes?: string | null
          profile_id?: string
          start_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_expenses_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_income: {
        Row: {
          amount_cents: number
          category: string
          created_at: string
          end_date: string | null
          frequency: string
          id: string
          name: string
          notes: string | null
          profile_id: string
          start_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          category?: string
          created_at?: string
          end_date?: string | null
          frequency?: string
          id?: string
          name: string
          notes?: string | null
          profile_id: string
          start_date?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          category?: string
          created_at?: string
          end_date?: string | null
          frequency?: string
          id?: string
          name?: string
          notes?: string | null
          profile_id?: string
          start_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_income_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      care_plans: {
        Row: {
          appointment_id: string | null
          assessment: string | null
          created_at: string
          follow_up: string | null
          id: string
          notes: string | null
          plan: string | null
          practitioner_profile_id: string
          prescriber_user_id: string
          referral_id: string
          sent_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          assessment?: string | null
          created_at?: string
          follow_up?: string | null
          id?: string
          notes?: string | null
          plan?: string | null
          practitioner_profile_id: string
          prescriber_user_id: string
          referral_id: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          appointment_id?: string | null
          assessment?: string | null
          created_at?: string
          follow_up?: string | null
          id?: string
          notes?: string | null
          plan?: string | null
          practitioner_profile_id?: string
          prescriber_user_id?: string
          referral_id?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "care_plans_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_plans_practitioner_profile_id_fkey"
            columns: ["practitioner_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_plans_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "prescriber_referrals"
            referencedColumns: ["id"]
          },
        ]
      }
      client_communications: {
        Row: {
          body: string | null
          channel: string
          client_id: string
          created_at: string
          direction: string
          id: string
          meta: NonNullable<Json>
          profile_id: string
          status: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          channel: string
          client_id: string
          created_at?: string
          direction?: string
          id?: string
          meta?: NonNullable<Json>
          profile_id: string
          status?: string
          subject?: string | null
        }
        Update: {
          body?: string | null
          channel?: string
          client_id?: string
          created_at?: string
          direction?: string
          id?: string
          meta?: NonNullable<Json>
          profile_id?: string
          status?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_communications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_communications_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_concerns: {
        Row: {
          client_id: string
          created_at: string
          id: string
          label: string
          notes: string | null
          profile_id: string
          resolved: boolean
          severity: string
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          label: string
          notes?: string | null
          profile_id: string
          resolved?: boolean
          severity?: string
          source?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          label?: string
          notes?: string | null
          profile_id?: string
          resolved?: boolean
          severity?: string
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_concerns_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_concerns_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_files: {
        Row: {
          client_id: string
          created_at: string
          filename: string | null
          id: string
          kind: string
          profile_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          filename?: string | null
          id?: string
          kind: string
          profile_id: string
          url: string
        }
        Update: {
          client_id?: string
          created_at?: string
          filename?: string | null
          id?: string
          kind?: string
          profile_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_files_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_files_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_medications: {
        Row: {
          client_id: string
          created_at: string
          dose: string | null
          drug: string
          frequency: string | null
          id: string
          is_current: boolean
          notes: string | null
          prescriber: string | null
          profile_id: string
          route: string | null
          started_on: string | null
          stopped_on: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          dose?: string | null
          drug: string
          frequency?: string | null
          id?: string
          is_current?: boolean
          notes?: string | null
          prescriber?: string | null
          profile_id: string
          route?: string | null
          started_on?: string | null
          stopped_on?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          dose?: string | null
          drug?: string
          frequency?: string | null
          id?: string
          is_current?: boolean
          notes?: string | null
          prescriber?: string | null
          profile_id?: string
          route?: string | null
          started_on?: string | null
          stopped_on?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_medications_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_notes: {
        Row: {
          body: string
          client_id: string
          created_at: string
          face_map: Json | null
          id: string
          profile_id: string
          shared_at: string | null
          updated_at: string
          visible_to_patient: boolean
        }
        ComputedFields: never
        Insert: {
          body: string
          client_id: string
          created_at?: string
          face_map?: Json | null
          id?: string
          profile_id: string
          shared_at?: string | null
          updated_at?: string
          visible_to_patient?: boolean
        }
        Update: {
          body?: string
          client_id?: string
          created_at?: string
          face_map?: Json | null
          id?: string
          profile_id?: string
          shared_at?: string | null
          updated_at?: string
          visible_to_patient?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "client_notes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_notes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_prescriptions: {
        Row: {
          client_id: string
          created_at: string
          directions: string | null
          dose: string | null
          form: string | null
          id: string
          notes: string | null
          patient_address_snapshot: string | null
          patient_dob: string | null
          pdf_url: string | null
          prescribed_on: string | null
          prescriber_address: string | null
          prescriber_name: string | null
          prescriber_reg_number: string | null
          product: string
          profile_id: string
          quantity: string | null
          route: string | null
          signature_url: string | null
          signed_at: string | null
          strength: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          directions?: string | null
          dose?: string | null
          form?: string | null
          id?: string
          notes?: string | null
          patient_address_snapshot?: string | null
          patient_dob?: string | null
          pdf_url?: string | null
          prescribed_on?: string | null
          prescriber_address?: string | null
          prescriber_name?: string | null
          prescriber_reg_number?: string | null
          product: string
          profile_id: string
          quantity?: string | null
          route?: string | null
          signature_url?: string | null
          signed_at?: string | null
          strength?: string | null
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          directions?: string | null
          dose?: string | null
          form?: string | null
          id?: string
          notes?: string | null
          patient_address_snapshot?: string | null
          patient_dob?: string | null
          pdf_url?: string | null
          prescribed_on?: string | null
          prescriber_address?: string | null
          prescriber_name?: string | null
          prescriber_reg_number?: string | null
          product?: string
          profile_id?: string
          quantity?: string | null
          route?: string | null
          signature_url?: string | null
          signed_at?: string | null
          strength?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_prescriptions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_prescriptions_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_associates: {
        Row: {
          accepted_at: string | null
          associate_profile_id: string | null
          block_when_no_room: boolean
          charge_room_rent: boolean
          clinic_profile_id: string
          created_at: string
          id: string
          invite_expires_at: string | null
          invite_token: string | null
          invited_email: string
          invited_name: string
          location_id: string | null
          notes: string | null
          oversight_appointments: boolean
          oversight_incidents: boolean
          oversight_records: boolean
          room_allocation_enabled: boolean
          room_id: string | null
          seat_sponsored: boolean
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          associate_profile_id?: string | null
          block_when_no_room?: boolean
          charge_room_rent?: boolean
          clinic_profile_id: string
          created_at?: string
          id?: string
          invite_expires_at?: string | null
          invite_token?: string | null
          invited_email: string
          invited_name: string
          location_id?: string | null
          notes?: string | null
          oversight_appointments?: boolean
          oversight_incidents?: boolean
          oversight_records?: boolean
          room_allocation_enabled?: boolean
          room_id?: string | null
          seat_sponsored?: boolean
          status?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          associate_profile_id?: string | null
          block_when_no_room?: boolean
          charge_room_rent?: boolean
          clinic_profile_id?: string
          created_at?: string
          id?: string
          invite_expires_at?: string | null
          invite_token?: string | null
          invited_email?: string
          invited_name?: string
          location_id?: string | null
          notes?: string | null
          oversight_appointments?: boolean
          oversight_incidents?: boolean
          oversight_records?: boolean
          room_allocation_enabled?: boolean
          room_id?: string | null
          seat_sponsored?: boolean
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_associates_associate_profile_id_fkey"
            columns: ["associate_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinic_associates_clinic_profile_id_fkey"
            columns: ["clinic_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinic_associates_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinic_associates_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rental_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_clients: {
        Row: {
          address: string | null
          address_line1: string | null
          address_line2: string | null
          allergies: string | null
          archived: boolean
          avatar_url: string | null
          block_reason: string | null
          blocked_at: string | null
          card_brand: string | null
          card_exp_month: number | null
          card_exp_year: number | null
          card_last4: string | null
          card_save_consent_at: string | null
          card_saved_at: string | null
          city: string | null
          country: string | null
          county: string | null
          created_at: string
          dob: string | null
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          erasure_reason: string | null
          erasure_requested_at: string | null
          full_name: string
          gender: string | null
          gp_address: string | null
          gp_details: Json | null
          gp_name: string | null
          group_name: string | null
          has_allergies: boolean
          how_heard: string | null
          id: string
          is_blocked: boolean
          is_demo: boolean
          marketing_opt_in: boolean
          marketing_opt_in_at: string | null
          marketing_opt_in_source: string | null
          medical_form_data: Json | null
          medical_form_updated_at: string | null
          no_show_count: number
          notes: string | null
          phone: string | null
          postcode: string | null
          preferred_contact: string | null
          profile_id: string
          safeguarding_flag: boolean
          safeguarding_note: string | null
          stripe_customer_id: string | null
          stripe_payment_method_id: string | null
          updated_at: string
          whatsapp_opt_out: boolean
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          address_line1?: string | null
          address_line2?: string | null
          allergies?: string | null
          archived?: boolean
          avatar_url?: string | null
          block_reason?: string | null
          blocked_at?: string | null
          card_brand?: string | null
          card_exp_month?: number | null
          card_exp_year?: number | null
          card_last4?: string | null
          card_save_consent_at?: string | null
          card_saved_at?: string | null
          city?: string | null
          country?: string | null
          county?: string | null
          created_at?: string
          dob?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          erasure_reason?: string | null
          erasure_requested_at?: string | null
          full_name: string
          gender?: string | null
          gp_address?: string | null
          gp_details?: Json | null
          gp_name?: string | null
          group_name?: string | null
          has_allergies?: boolean
          how_heard?: string | null
          id?: string
          is_blocked?: boolean
          is_demo?: boolean
          marketing_opt_in?: boolean
          marketing_opt_in_at?: string | null
          marketing_opt_in_source?: string | null
          medical_form_data?: Json | null
          medical_form_updated_at?: string | null
          no_show_count?: number
          notes?: string | null
          phone?: string | null
          postcode?: string | null
          preferred_contact?: string | null
          profile_id: string
          safeguarding_flag?: boolean
          safeguarding_note?: string | null
          stripe_customer_id?: string | null
          stripe_payment_method_id?: string | null
          updated_at?: string
          whatsapp_opt_out?: boolean
        }
        Update: {
          address?: string | null
          address_line1?: string | null
          address_line2?: string | null
          allergies?: string | null
          archived?: boolean
          avatar_url?: string | null
          block_reason?: string | null
          blocked_at?: string | null
          card_brand?: string | null
          card_exp_month?: number | null
          card_exp_year?: number | null
          card_last4?: string | null
          card_save_consent_at?: string | null
          card_saved_at?: string | null
          city?: string | null
          country?: string | null
          county?: string | null
          created_at?: string
          dob?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          erasure_reason?: string | null
          erasure_requested_at?: string | null
          full_name?: string
          gender?: string | null
          gp_address?: string | null
          gp_details?: Json | null
          gp_name?: string | null
          group_name?: string | null
          has_allergies?: boolean
          how_heard?: string | null
          id?: string
          is_blocked?: boolean
          is_demo?: boolean
          marketing_opt_in?: boolean
          marketing_opt_in_at?: string | null
          marketing_opt_in_source?: string | null
          medical_form_data?: Json | null
          medical_form_updated_at?: string | null
          no_show_count?: number
          notes?: string | null
          phone?: string | null
          postcode?: string | null
          preferred_contact?: string | null
          profile_id?: string
          safeguarding_flag?: boolean
          safeguarding_note?: string | null
          stripe_customer_id?: string | null
          stripe_payment_method_id?: string | null
          updated_at?: string
          whatsapp_opt_out?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "clinic_clients_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_gallery: {
        Row: {
          caption: string | null
          created_at: string
          display_order: number | null
          id: string
          image_url: string
          profile_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          image_url: string
          profile_id: string
          updated_at?: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          image_url?: string
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_gallery_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_referral_settings: {
        Row: {
          clinic_profile_id: string
          created_at: string
          description: string | null
          earn_on_spend_enabled: boolean
          enabled: boolean
          friend_credit_kind: string
          friend_credit_pennies: number
          friend_credit_percent: number
          headline: string | null
          max_rewarded_per_year: number | null
          points_per_pound_earn: number
          points_per_pound_redeem: number
          points_redemption_enabled: boolean
          referral_min_spend_pennies: number
          referrer_credit_kind: string
          referrer_credit_pennies: number
          referrer_credit_percent: number
          referrer_points: number
          show_on_public_page: boolean
          tiers_enabled: boolean
          trigger_event: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clinic_profile_id: string
          created_at?: string
          description?: string | null
          earn_on_spend_enabled?: boolean
          enabled?: boolean
          friend_credit_kind?: string
          friend_credit_pennies?: number
          friend_credit_percent?: number
          headline?: string | null
          max_rewarded_per_year?: number | null
          points_per_pound_earn?: number
          points_per_pound_redeem?: number
          points_redemption_enabled?: boolean
          referral_min_spend_pennies?: number
          referrer_credit_kind?: string
          referrer_credit_pennies?: number
          referrer_credit_percent?: number
          referrer_points?: number
          show_on_public_page?: boolean
          tiers_enabled?: boolean
          trigger_event?: string
          updated_at?: string
        }
        Update: {
          clinic_profile_id?: string
          created_at?: string
          description?: string | null
          earn_on_spend_enabled?: boolean
          enabled?: boolean
          friend_credit_kind?: string
          friend_credit_pennies?: number
          friend_credit_percent?: number
          headline?: string | null
          max_rewarded_per_year?: number | null
          points_per_pound_earn?: number
          points_per_pound_redeem?: number
          points_redemption_enabled?: boolean
          referral_min_spend_pennies?: number
          referrer_credit_kind?: string
          referrer_credit_pennies?: number
          referrer_credit_percent?: number
          referrer_points?: number
          show_on_public_page?: boolean
          tiers_enabled?: boolean
          trigger_event?: string
          updated_at?: string
        }
        Relationships: []
      }
      clinic_reward_tiers: {
        Row: {
          clinic_profile_id: string
          created_at: string
          description: string | null
          enabled: boolean
          id: string
          label: string
          points_cost: number
          reward_kind: string
          reward_value: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clinic_profile_id: string
          created_at?: string
          description?: string | null
          enabled?: boolean
          id?: string
          label: string
          points_cost: number
          reward_kind?: string
          reward_value?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          clinic_profile_id?: string
          created_at?: string
          description?: string | null
          enabled?: boolean
          id?: string
          label?: string
          points_cost?: number
          reward_kind?: string
          reward_value?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      clinic_testimonials: {
        Row: {
          author_name: string
          created_at: string
          display_order: number | null
          id: string
          profile_id: string
          quote: string
          rating: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name: string
          created_at?: string
          display_order?: number | null
          id?: string
          profile_id: string
          quote: string
          rating?: number | null
          updated_at?: string
        }
        Update: {
          author_name?: string
          created_at?: string
          display_order?: number | null
          id?: string
          profile_id?: string
          quote?: string
          rating?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_testimonials_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_theme: {
        Row: {
          accent_color: string
          background_color: string
          body_font: string
          button_color: string | null
          button_radius: string
          button_size: string
          button_text_color: string
          button_uppercase: boolean
          carousel_height: string
          carousel_hidden: boolean
          contact_tile_bg_color: string | null
          contact_tile_border_color: string | null
          contact_tile_icon_size: string
          contact_tile_layout: string
          created_at: string
          custom_css: string | null
          dashboard_body_font: string | null
          dashboard_follow_brand: boolean
          dashboard_heading_font: string | null
          dashboard_palette: string | null
          draft: Json | null
          draft_updated_at: string | null
          favicon_url: string | null
          footer_bg_color: string
          footer_text_color: string
          header_bg_color: string
          header_button_label: string
          header_logo_size: string
          header_show_name: boolean
          header_show_tagline: boolean
          header_sticky: boolean
          header_text_color: string
          heading_font: string
          hero_carousel_enabled: boolean | null
          hero_carousel_urls: Json | null
          hero_fit: string
          hero_heading: string | null
          hero_height: string
          hero_image_url: string | null
          hero_overlay_color: string
          hero_overlay_opacity: number
          hero_show_text: boolean
          hero_subheading: string | null
          hero_text_alignment: string
          hero_text_color: string | null
          hero_use_logo: boolean
          id: string
          layout_key: string | null
          link_button_enabled: boolean
          link_button_label: string | null
          link_button_subtitle: string | null
          link_button_url: string | null
          logo_url: string | null
          menu_card_bg: string | null
          menu_card_border_color: string | null
          menu_category_bg: string | null
          menu_category_bold: boolean | null
          menu_category_text: string | null
          menu_price_color: string | null
          menu_treatment_bold: boolean | null
          menu_treatment_name_color: string | null
          menu_treatment_size: string | null
          page_density: string
          page_preset: string
          preset_key: string | null
          primary_color: string
          profile_id: string
          section_gap: string
          section_order: Json | null
          section_visibility: Json | null
          text_color: string
          updated_at: string
          welcome_card_background_type: string
          welcome_card_bg_color: string | null
          welcome_card_blur: number
          welcome_card_border_color: string | null
          welcome_card_border_radius: string | null
          welcome_card_border_width: string | null
          welcome_card_gradient_from: string | null
          welcome_card_gradient_to: string | null
          welcome_card_mobile_size: string
          welcome_card_opacity: number
          welcome_card_padding: string | null
          welcome_card_position: string
          welcome_card_shadow: string | null
          welcome_card_show_actions: boolean
          welcome_card_show_contact: boolean
          welcome_card_show_facebook: boolean
          welcome_card_show_instagram: boolean
          welcome_card_show_logo: boolean
          welcome_card_show_name: boolean
          welcome_card_show_rating: boolean
          welcome_card_show_sms: boolean
          welcome_card_show_tagline: boolean
          welcome_card_show_whatsapp: boolean
          welcome_card_size: string
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          background_color?: string
          body_font?: string
          button_color?: string | null
          button_radius?: string
          button_size?: string
          button_text_color?: string
          button_uppercase?: boolean
          carousel_height?: string
          carousel_hidden?: boolean
          contact_tile_bg_color?: string | null
          contact_tile_border_color?: string | null
          contact_tile_icon_size?: string
          contact_tile_layout?: string
          created_at?: string
          custom_css?: string | null
          dashboard_body_font?: string | null
          dashboard_follow_brand?: boolean
          dashboard_heading_font?: string | null
          dashboard_palette?: string | null
          draft?: Json | null
          draft_updated_at?: string | null
          favicon_url?: string | null
          footer_bg_color?: string
          footer_text_color?: string
          header_bg_color?: string
          header_button_label?: string
          header_logo_size?: string
          header_show_name?: boolean
          header_show_tagline?: boolean
          header_sticky?: boolean
          header_text_color?: string
          heading_font?: string
          hero_carousel_enabled?: boolean | null
          hero_carousel_urls?: Json | null
          hero_fit?: string
          hero_heading?: string | null
          hero_height?: string
          hero_image_url?: string | null
          hero_overlay_color?: string
          hero_overlay_opacity?: number
          hero_show_text?: boolean
          hero_subheading?: string | null
          hero_text_alignment?: string
          hero_text_color?: string | null
          hero_use_logo?: boolean
          id?: string
          layout_key?: string | null
          link_button_enabled?: boolean
          link_button_label?: string | null
          link_button_subtitle?: string | null
          link_button_url?: string | null
          logo_url?: string | null
          menu_card_bg?: string | null
          menu_card_border_color?: string | null
          menu_category_bg?: string | null
          menu_category_bold?: boolean | null
          menu_category_text?: string | null
          menu_price_color?: string | null
          menu_treatment_bold?: boolean | null
          menu_treatment_name_color?: string | null
          menu_treatment_size?: string | null
          page_density?: string
          page_preset?: string
          preset_key?: string | null
          primary_color?: string
          profile_id: string
          section_gap?: string
          section_order?: Json | null
          section_visibility?: Json | null
          text_color?: string
          updated_at?: string
          welcome_card_background_type?: string
          welcome_card_bg_color?: string | null
          welcome_card_blur?: number
          welcome_card_border_color?: string | null
          welcome_card_border_radius?: string | null
          welcome_card_border_width?: string | null
          welcome_card_gradient_from?: string | null
          welcome_card_gradient_to?: string | null
          welcome_card_mobile_size?: string
          welcome_card_opacity?: number
          welcome_card_padding?: string | null
          welcome_card_position?: string
          welcome_card_shadow?: string | null
          welcome_card_show_actions?: boolean
          welcome_card_show_contact?: boolean
          welcome_card_show_facebook?: boolean
          welcome_card_show_instagram?: boolean
          welcome_card_show_logo?: boolean
          welcome_card_show_name?: boolean
          welcome_card_show_rating?: boolean
          welcome_card_show_sms?: boolean
          welcome_card_show_tagline?: boolean
          welcome_card_show_whatsapp?: boolean
          welcome_card_size?: string
        }
        Update: {
          accent_color?: string
          background_color?: string
          body_font?: string
          button_color?: string | null
          button_radius?: string
          button_size?: string
          button_text_color?: string
          button_uppercase?: boolean
          carousel_height?: string
          carousel_hidden?: boolean
          contact_tile_bg_color?: string | null
          contact_tile_border_color?: string | null
          contact_tile_icon_size?: string
          contact_tile_layout?: string
          created_at?: string
          custom_css?: string | null
          dashboard_body_font?: string | null
          dashboard_follow_brand?: boolean
          dashboard_heading_font?: string | null
          dashboard_palette?: string | null
          draft?: Json | null
          draft_updated_at?: string | null
          favicon_url?: string | null
          footer_bg_color?: string
          footer_text_color?: string
          header_bg_color?: string
          header_button_label?: string
          header_logo_size?: string
          header_show_name?: boolean
          header_show_tagline?: boolean
          header_sticky?: boolean
          header_text_color?: string
          heading_font?: string
          hero_carousel_enabled?: boolean | null
          hero_carousel_urls?: Json | null
          hero_fit?: string
          hero_heading?: string | null
          hero_height?: string
          hero_image_url?: string | null
          hero_overlay_color?: string
          hero_overlay_opacity?: number
          hero_show_text?: boolean
          hero_subheading?: string | null
          hero_text_alignment?: string
          hero_text_color?: string | null
          hero_use_logo?: boolean
          id?: string
          layout_key?: string | null
          link_button_enabled?: boolean
          link_button_label?: string | null
          link_button_subtitle?: string | null
          link_button_url?: string | null
          logo_url?: string | null
          menu_card_bg?: string | null
          menu_card_border_color?: string | null
          menu_category_bg?: string | null
          menu_category_bold?: boolean | null
          menu_category_text?: string | null
          menu_price_color?: string | null
          menu_treatment_bold?: boolean | null
          menu_treatment_name_color?: string | null
          menu_treatment_size?: string | null
          page_density?: string
          page_preset?: string
          preset_key?: string | null
          primary_color?: string
          profile_id?: string
          section_gap?: string
          section_order?: Json | null
          section_visibility?: Json | null
          text_color?: string
          updated_at?: string
          welcome_card_background_type?: string
          welcome_card_bg_color?: string | null
          welcome_card_blur?: number
          welcome_card_border_color?: string | null
          welcome_card_border_radius?: string | null
          welcome_card_border_width?: string | null
          welcome_card_gradient_from?: string | null
          welcome_card_gradient_to?: string | null
          welcome_card_mobile_size?: string
          welcome_card_opacity?: number
          welcome_card_padding?: string | null
          welcome_card_position?: string
          welcome_card_shadow?: string | null
          welcome_card_show_actions?: boolean
          welcome_card_show_contact?: boolean
          welcome_card_show_facebook?: boolean
          welcome_card_show_instagram?: boolean
          welcome_card_show_logo?: boolean
          welcome_card_show_name?: boolean
          welcome_card_show_rating?: boolean
          welcome_card_show_sms?: boolean
          welcome_card_show_tagline?: boolean
          welcome_card_show_whatsapp?: boolean
          welcome_card_size?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_theme_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clinical_note_templates: {
        Row: {
          body: string
          category: string
          created_at: string
          id: string
          profile_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          category?: string
          created_at?: string
          id?: string
          profile_id: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          category?: string
          created_at?: string
          id?: string
          profile_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinical_note_templates_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_entries: {
        Row: {
          campaign: string
          clinic_name: string
          consent_at: string
          consent_text: string
          created_at: string
          email: string
          full_name: string
          id: string
          instagram: string | null
          marketing_opt_in: boolean
          notes: string | null
          phone: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          campaign?: string
          clinic_name: string
          consent_at?: string
          consent_text: string
          created_at?: string
          email: string
          full_name: string
          id?: string
          instagram?: string | null
          marketing_opt_in?: boolean
          notes?: string | null
          phone?: string | null
          status?: string
        }
        Update: {
          campaign?: string
          clinic_name?: string
          consent_at?: string
          consent_text?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          instagram?: string | null
          marketing_opt_in?: boolean
          notes?: string | null
          phone?: string | null
          status?: string
        }
        Relationships: []
      }
      compliance_actions: {
        Row: {
          audit_id: string | null
          check_record_id: string | null
          completed_at: string | null
          created_at: string
          description: string
          due_on: string | null
          id: string
          owner_name: string | null
          profile_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audit_id?: string | null
          check_record_id?: string | null
          completed_at?: string | null
          created_at?: string
          description: string
          due_on?: string | null
          id?: string
          owner_name?: string | null
          profile_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          audit_id?: string | null
          check_record_id?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string
          due_on?: string | null
          id?: string
          owner_name?: string | null
          profile_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_actions_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "compliance_audits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_actions_check_record_id_fkey"
            columns: ["check_record_id"]
            isOneToOne: false
            referencedRelation: "compliance_check_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_actions_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_audit_templates: {
        Row: {
          active: boolean
          category: string | null
          created_at: string
          custom_interval_days: number | null
          description: string | null
          frequency: string
          id: string
          name: string
          next_due_on: string | null
          profile_id: string
          questions: NonNullable<Json>
          remind_days_before: number
          remind_email: boolean
          remind_in_app: boolean
          remind_when_overdue: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string | null
          created_at?: string
          custom_interval_days?: number | null
          description?: string | null
          frequency?: string
          id?: string
          name: string
          next_due_on?: string | null
          profile_id: string
          questions?: NonNullable<Json>
          remind_days_before?: number
          remind_email?: boolean
          remind_in_app?: boolean
          remind_when_overdue?: boolean
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string | null
          created_at?: string
          custom_interval_days?: number | null
          description?: string | null
          frequency?: string
          id?: string
          name?: string
          next_due_on?: string | null
          profile_id?: string
          questions?: NonNullable<Json>
          remind_days_before?: number
          remind_email?: boolean
          remind_in_app?: boolean
          remind_when_overdue?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_audit_templates_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_audits: {
        Row: {
          answers: NonNullable<Json>
          conducted_by_name: string | null
          conducted_by_user_id: string | null
          conducted_on: string
          created_at: string
          id: string
          name: string
          profile_id: string
          questions: NonNullable<Json>
          score_percent: number | null
          signed_off_at: string | null
          signed_off_by_name: string | null
          signed_off_by_user_id: string | null
          status: string
          summary: string | null
          template_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          conducted_by_name?: string | null
          conducted_by_user_id?: string | null
          conducted_on?: string
          created_at?: string
          id?: string
          name: string
          profile_id: string
          questions?: NonNullable<Json>
          score_percent?: number | null
          signed_off_at?: string | null
          signed_off_by_name?: string | null
          signed_off_by_user_id?: string | null
          status?: string
          summary?: string | null
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          answers?: NonNullable<Json>
          conducted_by_name?: string | null
          conducted_by_user_id?: string | null
          conducted_on?: string
          created_at?: string
          id?: string
          name?: string
          profile_id?: string
          questions?: NonNullable<Json>
          score_percent?: number | null
          signed_off_at?: string | null
          signed_off_by_name?: string | null
          signed_off_by_user_id?: string | null
          status?: string
          summary?: string | null
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_audits_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_audits_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "compliance_audit_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_check_records: {
        Row: {
          created_at: string
          due_on: string | null
          id: string
          issue_flagged: boolean
          notes: string | null
          performed_by_name: string | null
          performed_by_user_id: string | null
          performed_on: string
          profile_id: string
          template_id: string | null
          template_name: string
          updated_at: string
          values: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_on?: string | null
          id?: string
          issue_flagged?: boolean
          notes?: string | null
          performed_by_name?: string | null
          performed_by_user_id?: string | null
          performed_on?: string
          profile_id: string
          template_id?: string | null
          template_name: string
          updated_at?: string
          values?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          due_on?: string | null
          id?: string
          issue_flagged?: boolean
          notes?: string | null
          performed_by_name?: string | null
          performed_by_user_id?: string | null
          performed_on?: string
          profile_id?: string
          template_id?: string | null
          template_name?: string
          updated_at?: string
          values?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "compliance_check_records_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compliance_check_records_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "compliance_check_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_check_templates: {
        Row: {
          active: boolean
          created_at: string
          custom_interval_days: number | null
          description: string | null
          fields: NonNullable<Json>
          frequency: string
          id: string
          kind: string
          name: string
          next_due_on: string | null
          profile_id: string
          remind_days_before: number
          remind_email: boolean
          remind_in_app: boolean
          remind_when_overdue: boolean
          room: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          custom_interval_days?: number | null
          description?: string | null
          fields?: NonNullable<Json>
          frequency?: string
          id?: string
          kind?: string
          name: string
          next_due_on?: string | null
          profile_id: string
          remind_days_before?: number
          remind_email?: boolean
          remind_in_app?: boolean
          remind_when_overdue?: boolean
          room?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          custom_interval_days?: number | null
          description?: string | null
          fields?: NonNullable<Json>
          frequency?: string
          id?: string
          kind?: string
          name?: string
          next_due_on?: string | null
          profile_id?: string
          remind_days_before?: number
          remind_email?: boolean
          remind_in_app?: boolean
          remind_when_overdue?: boolean
          room?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_check_templates_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_notes: {
        Row: {
          body: string | null
          created_at: string
          created_by: string | null
          created_by_name: string | null
          id: string
          noted_on: string
          profile_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          id?: string
          noted_on?: string
          profile_id: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          id?: string
          noted_on?: string
          profile_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_notes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      concern_areas: {
        Row: {
          created_at: string
          id: string
          name: string
          profile_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          profile_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          profile_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "concern_areas_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      concern_treatments: {
        Row: {
          concern_id: string
          profile_id: string
          sort_order: number
          treatment_id: string
        }
        ComputedFields: never
        Insert: {
          concern_id: string
          profile_id: string
          sort_order?: number
          treatment_id: string
        }
        Update: {
          concern_id?: string
          profile_id?: string
          sort_order?: number
          treatment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "concern_treatments_concern_id_fkey"
            columns: ["concern_id"]
            isOneToOne: false
            referencedRelation: "concerns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concern_treatments_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concern_treatments_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      concerns: {
        Row: {
          area_id: string
          created_at: string
          description: string | null
          id: string
          name: string
          profile_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          profile_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          area_id?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          profile_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "concerns_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "concern_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "concerns_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_templates: {
        Row: {
          body_markdown: string
          created_at: string
          id: string
          is_system: boolean
          name: string
          profile_id: string | null
          requires_signature: boolean
          sections: Json | null
          summary: string | null
          treatment_type: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_markdown?: string
          created_at?: string
          id?: string
          is_system?: boolean
          name: string
          profile_id?: string | null
          requires_signature?: boolean
          sections?: Json | null
          summary?: string | null
          treatment_type?: string | null
          updated_at?: string
        }
        Update: {
          body_markdown?: string
          created_at?: string
          id?: string
          is_system?: boolean
          name?: string
          profile_id?: string | null
          requires_signature?: boolean
          sections?: Json | null
          summary?: string | null
          treatment_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consent_templates_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      consultations: {
        Row: {
          after_photos: NonNullable<Json>
          appointment_id: string | null
          assessment: NonNullable<Json>
          before_photos: NonNullable<Json>
          completed_at: string | null
          concerns: NonNullable<Json>
          consent: NonNullable<Json>
          created_at: string
          current_step: number
          has_allergies: boolean
          id: string
          invoice: NonNullable<Json>
          medical: NonNullable<Json>
          notes: string | null
          patient_email: string | null
          patient_id: string | null
          patient_name: string
          patient_phone: string | null
          profile_id: string
          status: string
          treatment_log: NonNullable<Json>
          treatment_plan: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          after_photos?: NonNullable<Json>
          appointment_id?: string | null
          assessment?: NonNullable<Json>
          before_photos?: NonNullable<Json>
          completed_at?: string | null
          concerns?: NonNullable<Json>
          consent?: NonNullable<Json>
          created_at?: string
          current_step?: number
          has_allergies?: boolean
          id?: string
          invoice?: NonNullable<Json>
          medical?: NonNullable<Json>
          notes?: string | null
          patient_email?: string | null
          patient_id?: string | null
          patient_name: string
          patient_phone?: string | null
          profile_id: string
          status?: string
          treatment_log?: NonNullable<Json>
          treatment_plan?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          after_photos?: NonNullable<Json>
          appointment_id?: string | null
          assessment?: NonNullable<Json>
          before_photos?: NonNullable<Json>
          completed_at?: string | null
          concerns?: NonNullable<Json>
          consent?: NonNullable<Json>
          created_at?: string
          current_step?: number
          has_allergies?: boolean
          id?: string
          invoice?: NonNullable<Json>
          medical?: NonNullable<Json>
          notes?: string | null
          patient_email?: string | null
          patient_id?: string | null
          patient_name?: string
          patient_phone?: string | null
          profile_id?: string
          status?: string
          treatment_log?: NonNullable<Json>
          treatment_plan?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultations_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      device_push_tokens: {
        Row: {
          created_at: string
          id: string
          last_seen_at: string
          platform: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_seen_at?: string
          platform: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_seen_at?: string
          platform?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      discount_codes: {
        Row: {
          active: boolean
          amount: number
          appointment_ends_on: string | null
          appointment_starts_on: string | null
          code: string
          created_at: string
          days_of_week: number[] | null
          ends_at: string | null
          id: string
          kind: string
          label: string | null
          max_uses: number | null
          profile_id: string
          starts_at: string | null
          treatment_ids: string[]
          updated_at: string
          uses_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount: number
          appointment_ends_on?: string | null
          appointment_starts_on?: string | null
          code: string
          created_at?: string
          days_of_week?: number[] | null
          ends_at?: string | null
          id?: string
          kind?: string
          label?: string | null
          max_uses?: number | null
          profile_id: string
          starts_at?: string | null
          treatment_ids?: string[]
          updated_at?: string
          uses_count?: number
        }
        Update: {
          active?: boolean
          amount?: number
          appointment_ends_on?: string | null
          appointment_starts_on?: string | null
          code?: string
          created_at?: string
          days_of_week?: number[] | null
          ends_at?: string | null
          id?: string
          kind?: string
          label?: string | null
          max_uses?: number | null
          profile_id?: string
          starts_at?: string | null
          treatment_ids?: string[]
          updated_at?: string
          uses_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "discount_codes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_customizations: {
        Row: {
          body_override: string | null
          closing_override: string | null
          intro_override: string | null
          profile_id: string
          subject_override: string | null
          template_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_override?: string | null
          closing_override?: string | null
          intro_override?: string | null
          profile_id: string
          subject_override?: string | null
          template_key: string
          updated_at?: string
        }
        Update: {
          body_override?: string | null
          closing_override?: string | null
          intro_override?: string | null
          profile_id?: string
          subject_override?: string | null
          template_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_customizations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_hold: {
        Row: {
          created_at: string
          id: number
          label: string | null
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          label?: string | null
          payload: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: number
          label?: string | null
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
      email_rate_window: {
        Row: {
          created_at: string
          id: number
          max_per_minute: number
          sent_count: number
          updated_at: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          max_per_minute?: number
          sent_count?: number
          updated_at?: string
          window_start?: string
        }
        Update: {
          created_at?: string
          id?: number
          max_per_minute?: number
          sent_count?: number
          updated_at?: string
          window_start?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          marketing_hourly_cap: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          marketing_hourly_cap?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          marketing_hourly_cap?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          body_html: string
          created_at: string
          id: string
          name: string
          profile_id: string
          sort_order: number
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_html: string
          created_at?: string
          id?: string
          name: string
          profile_id: string
          sort_order?: number
          subject: string
          updated_at?: string
        }
        Update: {
          body_html?: string
          created_at?: string
          id?: string
          name?: string
          profile_id?: string
          sort_order?: number
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_templates_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      general_rebook_reminders_sent: {
        Row: {
          appointment_id: string
          id: string
          patient_email: string
          profile_id: string
          sent_at: string
          stage: number
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          id?: string
          patient_email: string
          profile_id: string
          sent_at?: string
          stage: number
        }
        Update: {
          appointment_id?: string
          id?: string
          patient_email?: string
          profile_id?: string
          sent_at?: string
          stage?: number
        }
        Relationships: [
          {
            foreignKeyName: "general_rebook_reminders_sent_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "general_rebook_reminders_sent_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_card_purchases: {
        Row: {
          amount_paid: number | null
          buyer_email: string | null
          buyer_name: string | null
          code: string
          created_at: string
          delivered_at: string | null
          delivery: string
          expires_at: string | null
          gift_card_id: string | null
          id: string
          initial_amount: number
          kind: string
          message: string | null
          package_id: string | null
          package_ids: string[]
          profile_id: string
          recipient_email: string | null
          recipient_name: string | null
          remaining_amount: number
          status: string
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          treatment_id: string | null
          treatment_ids: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number | null
          buyer_email?: string | null
          buyer_name?: string | null
          code: string
          created_at?: string
          delivered_at?: string | null
          delivery?: string
          expires_at?: string | null
          gift_card_id?: string | null
          id?: string
          initial_amount: number
          kind: string
          message?: string | null
          package_id?: string | null
          package_ids?: string[]
          profile_id: string
          recipient_email?: string | null
          recipient_name?: string | null
          remaining_amount: number
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          treatment_id?: string | null
          treatment_ids?: string[]
          updated_at?: string
        }
        Update: {
          amount_paid?: number | null
          buyer_email?: string | null
          buyer_name?: string | null
          code?: string
          created_at?: string
          delivered_at?: string | null
          delivery?: string
          expires_at?: string | null
          gift_card_id?: string | null
          id?: string
          initial_amount?: number
          kind?: string
          message?: string | null
          package_id?: string | null
          package_ids?: string[]
          profile_id?: string
          recipient_email?: string | null
          recipient_name?: string | null
          remaining_amount?: number
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          treatment_id?: string | null
          treatment_ids?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gift_card_purchases_gift_card_id_fkey"
            columns: ["gift_card_id"]
            isOneToOne: false
            referencedRelation: "gift_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_card_redemptions: {
        Row: {
          amount: number
          appointment_id: string | null
          created_at: string
          id: string
          profile_id: string
          purchase_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          appointment_id?: string | null
          created_at?: string
          id?: string
          profile_id: string
          purchase_id: string
        }
        Update: {
          amount?: number
          appointment_id?: string | null
          created_at?: string
          id?: string
          profile_id?: string
          purchase_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gift_card_redemptions_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "gift_card_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_cards: {
        Row: {
          active: boolean
          amount: number | null
          created_at: string
          description: string | null
          expires_months: number | null
          id: string
          image_url: string | null
          kind: string
          name: string
          package_id: string | null
          package_ids: string[]
          price: number | null
          profile_id: string
          sort_order: number
          treatment_id: string | null
          treatment_ids: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount?: number | null
          created_at?: string
          description?: string | null
          expires_months?: number | null
          id?: string
          image_url?: string | null
          kind: string
          name: string
          package_id?: string | null
          package_ids?: string[]
          price?: number | null
          profile_id: string
          sort_order?: number
          treatment_id?: string | null
          treatment_ids?: string[]
          updated_at?: string
        }
        Update: {
          active?: boolean
          amount?: number | null
          created_at?: string
          description?: string | null
          expires_months?: number | null
          id?: string
          image_url?: string | null
          kind?: string
          name?: string
          package_id?: string | null
          package_ids?: string[]
          price?: number | null
          profile_id?: string
          sort_order?: number
          treatment_id?: string | null
          treatment_ids?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gift_cards_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gift_cards_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      hair_beauty_waitlist: {
        Row: {
          clinic_name: string | null
          clinic_type: string
          created_at: string
          email: string
          full_name: string
          id: string
          ideas: string | null
          instagram: string | null
          phone: string | null
          source: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clinic_name?: string | null
          clinic_type: string
          created_at?: string
          email: string
          full_name: string
          id?: string
          ideas?: string | null
          instagram?: string | null
          phone?: string | null
          source?: string | null
          updated_at?: string
        }
        Update: {
          clinic_name?: string | null
          clinic_type?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          ideas?: string | null
          instagram?: string | null
          phone?: string | null
          source?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      health_check_settings: {
        Row: {
          auto_fix_enabled: boolean
          id: number
          max_rows_per_fix: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_fix_enabled?: boolean
          id?: number
          max_rows_per_fix?: number
          updated_at?: string
        }
        Update: {
          auto_fix_enabled?: boolean
          id?: number
          max_rows_per_fix?: number
          updated_at?: string
        }
        Relationships: []
      }
      health_findings: {
        Row: {
          affected_count: number
          auto_fixed_count: number
          check_key: string
          created_at: string
          detail: string | null
          first_seen_at: string
          id: string
          last_auto_fixed_at: string | null
          last_seen_at: string
          profile_id: string | null
          resolved_at: string | null
          sample: Json | null
          severity: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affected_count?: number
          auto_fixed_count?: number
          check_key: string
          created_at?: string
          detail?: string | null
          first_seen_at?: string
          id?: string
          last_auto_fixed_at?: string | null
          last_seen_at?: string
          profile_id?: string | null
          resolved_at?: string | null
          sample?: Json | null
          severity?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          affected_count?: number
          auto_fixed_count?: number
          check_key?: string
          created_at?: string
          detail?: string | null
          first_seen_at?: string
          id?: string
          last_auto_fixed_at?: string | null
          last_seen_at?: string
          profile_id?: string | null
          resolved_at?: string | null
          sample?: Json | null
          severity?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      health_fix_log: {
        Row: {
          action: string
          affected_count: number
          check_key: string
          created_at: string
          error_message: string | null
          id: string
          sample: Json | null
          succeeded: boolean
        }
        ComputedFields: never
        Insert: {
          action: string
          affected_count?: number
          check_key: string
          created_at?: string
          error_message?: string | null
          id?: string
          sample?: Json | null
          succeeded?: boolean
        }
        Update: {
          action?: string
          affected_count?: number
          check_key?: string
          created_at?: string
          error_message?: string | null
          id?: string
          sample?: Json | null
          succeeded?: boolean
        }
        Relationships: []
      }
      hub_codes: {
        Row: {
          code: string
          created_at: string
          display_name: string | null
          owner_kind: Database["public"]["Enums"]["hub_owner_kind"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          display_name?: string | null
          owner_kind: Database["public"]["Enums"]["hub_owner_kind"]
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          display_name?: string | null
          owner_kind?: Database["public"]["Enums"]["hub_owner_kind"]
          user_id?: string
        }
        Relationships: []
      }
      hub_links: {
        Row: {
          created_at: string
          id: string
          recipient_user_id: string
          requester_note: string | null
          requester_user_id: string
          responded_at: string | null
          status: Database["public"]["Enums"]["hub_link_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          recipient_user_id: string
          requester_note?: string | null
          requester_user_id: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["hub_link_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          recipient_user_id?: string
          requester_note?: string | null
          requester_user_id?: string
          responded_at?: string | null
          status?: Database["public"]["Enums"]["hub_link_status"]
          updated_at?: string
        }
        Relationships: []
      }
      location_practitioners: {
        Row: {
          created_at: string
          display_order: number
          location_id: string
          practitioner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          location_id: string
          practitioner_id: string
        }
        Update: {
          created_at?: string
          display_order?: number
          location_id?: string
          practitioner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "location_practitioners_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "location_practitioners_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "practitioners"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          active: boolean
          address_line1: string | null
          address_line2: string | null
          city: string | null
          coming_soon: boolean
          coming_soon_label: string | null
          country: string | null
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_primary: boolean
          is_public: boolean
          name: string
          notes: string | null
          phone: string | null
          postcode: string | null
          profile_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          coming_soon?: boolean
          coming_soon_label?: string | null
          country?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_primary?: boolean
          is_public?: boolean
          name: string
          notes?: string | null
          phone?: string | null
          postcode?: string | null
          profile_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          coming_soon?: boolean
          coming_soon_label?: string | null
          country?: string | null
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_primary?: boolean
          is_public?: boolean
          name?: string
          notes?: string | null
          phone?: string | null
          postcode?: string | null
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "locations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_automation_sends: {
        Row: {
          automation_id: string
          client_id: string
          created_at: string
          dedup_key: string
          error_message: string | null
          id: string
          message_id: string
          practitioner_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          automation_id: string
          client_id: string
          created_at?: string
          dedup_key: string
          error_message?: string | null
          id?: string
          message_id: string
          practitioner_id: string
          status?: string
        }
        Update: {
          automation_id?: string
          client_id?: string
          created_at?: string
          dedup_key?: string
          error_message?: string | null
          id?: string
          message_id?: string
          practitioner_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_automation_sends_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "marketing_automations"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_automations: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          enabled: boolean
          id: string
          last_run_at: string | null
          name: string
          practitioner_id: string
          segment_id: string | null
          template_id: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          enabled?: boolean
          id?: string
          last_run_at?: string | null
          name: string
          practitioner_id: string
          segment_id?: string | null
          template_id?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          enabled?: boolean
          id?: string
          last_run_at?: string | null
          name?: string
          practitioner_id?: string
          segment_id?: string | null
          template_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_automations_segment_id_fkey"
            columns: ["segment_id"]
            isOneToOne: false
            referencedRelation: "marketing_segments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_automations_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "marketing_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_campaign_recipients: {
        Row: {
          campaign_id: string
          client_id: string | null
          created_at: string
          email: string
          error_message: string | null
          id: string
          message_id: string
          practitioner_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          client_id?: string | null
          created_at?: string
          email: string
          error_message?: string | null
          id?: string
          message_id: string
          practitioner_id: string
          status?: string
        }
        Update: {
          campaign_id?: string
          client_id?: string | null
          created_at?: string
          email?: string
          error_message?: string | null
          id?: string
          message_id?: string
          practitioner_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_campaign_recipients_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_campaign_recipients_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_campaign_recipients_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_campaigns: {
        Row: {
          batch_released: number
          body_json: NonNullable<Json>
          created_at: string
          failed_count: number
          id: string
          name: string
          next_batch_at: string | null
          paused_at: string | null
          practitioner_id: string
          preheader: string | null
          recipient_count: number
          scheduled_for: string | null
          segment_id: string | null
          sent_at: string | null
          sent_count: number
          status: string
          subject: string
          suppressed_count: number
          unsubscribed_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_released?: number
          body_json?: NonNullable<Json>
          created_at?: string
          failed_count?: number
          id?: string
          name: string
          next_batch_at?: string | null
          paused_at?: string | null
          practitioner_id: string
          preheader?: string | null
          recipient_count?: number
          scheduled_for?: string | null
          segment_id?: string | null
          sent_at?: string | null
          sent_count?: number
          status?: string
          subject?: string
          suppressed_count?: number
          unsubscribed_count?: number
          updated_at?: string
        }
        Update: {
          batch_released?: number
          body_json?: NonNullable<Json>
          created_at?: string
          failed_count?: number
          id?: string
          name?: string
          next_batch_at?: string | null
          paused_at?: string | null
          practitioner_id?: string
          preheader?: string | null
          recipient_count?: number
          scheduled_for?: string | null
          segment_id?: string | null
          sent_at?: string | null
          sent_count?: number
          status?: string
          subject?: string
          suppressed_count?: number
          unsubscribed_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_campaigns_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_campaigns_segment_id_fkey"
            columns: ["segment_id"]
            isOneToOne: false
            referencedRelation: "marketing_segments"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_segments: {
        Row: {
          created_at: string
          description: string | null
          id: string
          kind: string
          name: string
          practitioner_id: string
          rules: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          name: string
          practitioner_id: string
          rules?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          name?: string
          practitioner_id?: string
          rules?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_segments_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_templates: {
        Row: {
          body_json: NonNullable<Json>
          created_at: string
          id: string
          name: string
          practitioner_id: string
          preheader: string | null
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_json?: NonNullable<Json>
          created_at?: string
          id?: string
          name: string
          practitioner_id: string
          preheader?: string | null
          subject?: string
          updated_at?: string
        }
        Update: {
          body_json?: NonNullable<Json>
          created_at?: string
          id?: string
          name?: string
          practitioner_id?: string
          preheader?: string | null
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_templates_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_form_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          profile_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          profile_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          profile_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "medical_form_categories_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_form_templates: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          id: string
          is_published: boolean
          is_system: boolean
          name: string
          profile_id: string | null
          schema: NonNullable<Json>
          updated_at: string
          validity: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          is_system?: boolean
          name: string
          profile_id?: string | null
          schema?: NonNullable<Json>
          updated_at?: string
          validity?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          is_system?: boolean
          name?: string
          profile_id?: string | null
          schema?: NonNullable<Json>
          updated_at?: string
          validity?: string
        }
        Relationships: [
          {
            foreignKeyName: "medical_form_templates_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "medical_form_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_form_templates_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_plans: {
        Row: {
          active: boolean
          created_at: string
          credit_cents: number
          description: string | null
          discount_percent: number | null
          eligible_treatment_ids: string[] | null
          flexible_booking: boolean
          id: string
          included_treatments: NonNullable<Json>
          interval: string
          min_commitment_months: number
          name: string
          perks: string | null
          price_cents: number
          profile_id: string
          rollover_included: boolean
          sort_order: number
          spend_mode: string
          stripe_price_id: string | null
          terms_checkboxes: NonNullable<Json>
          terms_text: string | null
          treatment_frequency_months: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          credit_cents?: number
          description?: string | null
          discount_percent?: number | null
          eligible_treatment_ids?: string[] | null
          flexible_booking?: boolean
          id?: string
          included_treatments?: NonNullable<Json>
          interval?: string
          min_commitment_months?: number
          name: string
          perks?: string | null
          price_cents: number
          profile_id: string
          rollover_included?: boolean
          sort_order?: number
          spend_mode?: string
          stripe_price_id?: string | null
          terms_checkboxes?: NonNullable<Json>
          terms_text?: string | null
          treatment_frequency_months?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          credit_cents?: number
          description?: string | null
          discount_percent?: number | null
          eligible_treatment_ids?: string[] | null
          flexible_booking?: boolean
          id?: string
          included_treatments?: NonNullable<Json>
          interval?: string
          min_commitment_months?: number
          name?: string
          perks?: string | null
          price_cents?: number
          profile_id?: string
          rollover_included?: boolean
          sort_order?: number
          spend_mode?: string
          stripe_price_id?: string | null
          terms_checkboxes?: NonNullable<Json>
          terms_text?: string | null
          treatment_frequency_months?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_plans_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_terms_acceptances: {
        Row: {
          accepted_at: string
          checkbox_items: NonNullable<Json>
          client_id: string | null
          clinic_profile_id: string
          created_at: string
          id: string
          patient_email: string | null
          patient_user_id: string
          plan_id: string | null
          plan_name: string | null
          terms_text: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          checkbox_items?: NonNullable<Json>
          client_id?: string | null
          clinic_profile_id: string
          created_at?: string
          id?: string
          patient_email?: string | null
          patient_user_id: string
          plan_id?: string | null
          plan_name?: string | null
          terms_text?: string | null
          updated_at?: string
        }
        Update: {
          accepted_at?: string
          checkbox_items?: NonNullable<Json>
          client_id?: string | null
          clinic_profile_id?: string
          created_at?: string
          id?: string
          patient_email?: string | null
          patient_user_id?: string
          plan_id?: string | null
          plan_name?: string | null
          terms_text?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "membership_terms_acceptances_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membership_terms_acceptances_clinic_profile_id_fkey"
            columns: ["clinic_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membership_terms_acceptances_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "membership_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      model_slots: {
        Row: {
          active: boolean
          booked_appointment_id: string | null
          category: string | null
          created_at: string
          end_time: string | null
          id: string
          is_flexible: boolean
          location_id: string | null
          notes: string | null
          practitioner_id: string | null
          price_mode: string
          price_value: number
          profile_id: string
          slot_date: string | null
          start_time: string | null
          treatment_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          booked_appointment_id?: string | null
          category?: string | null
          created_at?: string
          end_time?: string | null
          id?: string
          is_flexible?: boolean
          location_id?: string | null
          notes?: string | null
          practitioner_id?: string | null
          price_mode?: string
          price_value: number
          profile_id: string
          slot_date?: string | null
          start_time?: string | null
          treatment_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          booked_appointment_id?: string | null
          category?: string | null
          created_at?: string
          end_time?: string | null
          id?: string
          is_flexible?: boolean
          location_id?: string | null
          notes?: string | null
          practitioner_id?: string | null
          price_mode?: string
          price_value?: number
          profile_id?: string
          slot_date?: string | null
          start_time?: string | null
          treatment_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "model_slots_booked_appointment_id_fkey"
            columns: ["booked_appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "model_slots_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "model_slots_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "practitioners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "model_slots_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "model_slots_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          cleared_at: string | null
          created_at: string
          emoji: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          link: string | null
          profile_id: string
          read_at: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          cleared_at?: string | null
          created_at?: string
          emoji?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          link?: string | null
          profile_id: string
          read_at?: string | null
          title: string
          type: string
        }
        Update: {
          body?: string | null
          cleared_at?: string | null
          created_at?: string
          emoji?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          link?: string | null
          profile_id?: string
          read_at?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_group_items: {
        Row: {
          created_at: string
          group_id: string
          id: string
          offer_price: number | null
          package_id: string | null
          profile_id: string
          sort_order: number
          treatment_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          offer_price?: number | null
          package_id?: string | null
          profile_id: string
          sort_order?: number
          treatment_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          offer_price?: number | null
          package_id?: string | null
          profile_id?: string
          sort_order?: number
          treatment_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_group_items_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "offer_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_group_items_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_group_items_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_group_items_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_groups: {
        Row: {
          active: boolean
          created_at: string
          discount_percent: number | null
          ends_at: string | null
          id: string
          name: string
          pricing_mode: string
          profile_id: string
          sort_order: number
          starts_at: string | null
          subtitle: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          discount_percent?: number | null
          ends_at?: string | null
          id?: string
          name: string
          pricing_mode?: string
          profile_id: string
          sort_order?: number
          starts_at?: string | null
          subtitle?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          discount_percent?: number | null
          ends_at?: string | null
          id?: string
          name?: string
          pricing_mode?: string
          profile_id?: string
          sort_order?: number
          starts_at?: string | null
          subtitle?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_groups_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      package_builder_items: {
        Row: {
          builder_id: string
          created_at: string
          id: string
          max_qty: number
          sort_order: number
          treatment_id: string
        }
        ComputedFields: never
        Insert: {
          builder_id: string
          created_at?: string
          id?: string
          max_qty?: number
          sort_order?: number
          treatment_id: string
        }
        Update: {
          builder_id?: string
          created_at?: string
          id?: string
          max_qty?: number
          sort_order?: number
          treatment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_builder_items_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "package_builders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_builder_items_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      package_builders: {
        Row: {
          active: boolean
          category_id: string | null
          created_at: string
          description: string | null
          discount_percent: number
          duration_minutes: number | null
          fixed_price: number | null
          id: string
          image_url: string | null
          max_items: number | null
          min_items: number
          mode: string
          name: string
          pick_count: number | null
          profile_id: string
          show_in_packages: boolean
          sort_order: number
          tiers: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category_id?: string | null
          created_at?: string
          description?: string | null
          discount_percent?: number
          duration_minutes?: number | null
          fixed_price?: number | null
          id?: string
          image_url?: string | null
          max_items?: number | null
          min_items?: number
          mode?: string
          name?: string
          pick_count?: number | null
          profile_id: string
          show_in_packages?: boolean
          sort_order?: number
          tiers?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          active?: boolean
          category_id?: string | null
          created_at?: string
          description?: string | null
          discount_percent?: number
          duration_minutes?: number | null
          fixed_price?: number | null
          id?: string
          image_url?: string | null
          max_items?: number | null
          min_items?: number
          mode?: string
          name?: string
          pick_count?: number | null
          profile_id?: string
          show_in_packages?: boolean
          sort_order?: number
          tiers?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_builders_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "treatment_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_builders_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      package_purchases: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          package_id: string
          patient_email: string
          sessions_remaining: number
          status: string | null
          stripe_payment_intent_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          package_id: string
          patient_email: string
          sessions_remaining: number
          status?: string | null
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          package_id?: string
          patient_email?: string
          sessions_remaining?: number
          status?: string | null
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "package_purchases_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          active: boolean | null
          allow_split_payment: boolean
          builder_id: string | null
          category_id: string | null
          compare_at_price: number | null
          created_at: string
          custom_items: string[]
          description: string | null
          duration_minutes: number | null
          expiry_days: number | null
          id: string
          image_url: string | null
          is_custom: boolean
          is_limited: boolean
          limited_book_by_only: boolean
          limited_claimed: number
          limited_ends_at: string | null
          limited_quantity: number | null
          limited_starts_at: string | null
          menu_category_id: string | null
          menu_group_ends_at: string | null
          menu_group_name: string | null
          menu_placement: string
          name: string
          price: number
          profile_id: string
          session_count: number
          sort_order: number
          treatment_id: string | null
          treatment_ids: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          allow_split_payment?: boolean
          builder_id?: string | null
          category_id?: string | null
          compare_at_price?: number | null
          created_at?: string
          custom_items?: string[]
          description?: string | null
          duration_minutes?: number | null
          expiry_days?: number | null
          id?: string
          image_url?: string | null
          is_custom?: boolean
          is_limited?: boolean
          limited_book_by_only?: boolean
          limited_claimed?: number
          limited_ends_at?: string | null
          limited_quantity?: number | null
          limited_starts_at?: string | null
          menu_category_id?: string | null
          menu_group_ends_at?: string | null
          menu_group_name?: string | null
          menu_placement?: string
          name: string
          price: number
          profile_id: string
          session_count: number
          sort_order?: number
          treatment_id?: string | null
          treatment_ids?: string[]
          updated_at?: string
        }
        Update: {
          active?: boolean | null
          allow_split_payment?: boolean
          builder_id?: string | null
          category_id?: string | null
          compare_at_price?: number | null
          created_at?: string
          custom_items?: string[]
          description?: string | null
          duration_minutes?: number | null
          expiry_days?: number | null
          id?: string
          image_url?: string | null
          is_custom?: boolean
          is_limited?: boolean
          limited_book_by_only?: boolean
          limited_claimed?: number
          limited_ends_at?: string | null
          limited_quantity?: number | null
          limited_starts_at?: string | null
          menu_category_id?: string | null
          menu_group_ends_at?: string | null
          menu_group_name?: string | null
          menu_placement?: string
          name?: string
          price?: number
          profile_id?: string
          session_count?: number
          sort_order?: number
          treatment_id?: string | null
          treatment_ids?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "packages_builder_id_fkey"
            columns: ["builder_id"]
            isOneToOne: false
            referencedRelation: "package_builders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "treatment_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_menu_category_id_fkey"
            columns: ["menu_category_id"]
            isOneToOne: false
            referencedRelation: "treatment_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_accounts: {
        Row: {
          client_id: string | null
          created_at: string
          email: string
          id: string
          profile_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          email: string
          id?: string
          profile_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          email?: string
          id?: string
          profile_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_accounts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_accounts_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_ai_briefs: {
        Row: {
          appointment_id: string | null
          brief: NonNullable<Json>
          client_id: string
          created_at: string
          generated_at: string
          id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          brief: NonNullable<Json>
          client_id: string
          created_at?: string
          generated_at?: string
          id?: string
          profile_id: string
        }
        Update: {
          appointment_id?: string | null
          brief?: NonNullable<Json>
          client_id?: string
          created_at?: string
          generated_at?: string
          id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_ai_briefs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_credit_ledger: {
        Row: {
          clinic_profile_id: string
          created_at: string
          delta_pennies: number
          id: string
          note: string | null
          patient_user_id: string
          reason: string
          ref_id: string | null
          ref_type: string | null
        }
        ComputedFields: never
        Insert: {
          clinic_profile_id: string
          created_at?: string
          delta_pennies: number
          id?: string
          note?: string | null
          patient_user_id: string
          reason: string
          ref_id?: string | null
          ref_type?: string | null
        }
        Update: {
          clinic_profile_id?: string
          created_at?: string
          delta_pennies?: number
          id?: string
          note?: string | null
          patient_user_id?: string
          reason?: string
          ref_id?: string | null
          ref_type?: string | null
        }
        Relationships: []
      }
      patient_invoices: {
        Row: {
          client_id: string | null
          created_at: string
          currency: string
          due_date: string | null
          fee_cents: number
          id: string
          include_fees: boolean
          invoice_number: string
          items: NonNullable<Json>
          notes: string | null
          paid_at: string | null
          payment_link: string | null
          payment_link_id: string | null
          pdf_url: string | null
          profile_id: string
          recipient_email: string | null
          recipient_name: string | null
          sent_at: string | null
          status: string
          subtotal_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          currency?: string
          due_date?: string | null
          fee_cents?: number
          id?: string
          include_fees?: boolean
          invoice_number: string
          items?: NonNullable<Json>
          notes?: string | null
          paid_at?: string | null
          payment_link?: string | null
          payment_link_id?: string | null
          pdf_url?: string | null
          profile_id: string
          recipient_email?: string | null
          recipient_name?: string | null
          sent_at?: string | null
          status?: string
          subtotal_cents?: number
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          currency?: string
          due_date?: string | null
          fee_cents?: number
          id?: string
          include_fees?: boolean
          invoice_number?: string
          items?: NonNullable<Json>
          notes?: string | null
          paid_at?: string | null
          payment_link?: string | null
          payment_link_id?: string | null
          pdf_url?: string | null
          profile_id?: string
          recipient_email?: string | null
          recipient_name?: string | null
          sent_at?: string | null
          status?: string
          subtotal_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_invoices_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_memberships: {
        Row: {
          clinic_client_id: string | null
          created_at: string
          current_period_end: string | null
          id: string
          patient_email: string | null
          patient_name: string | null
          patient_user_id: string | null
          plan_id: string
          profile_id: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clinic_client_id?: string | null
          created_at?: string
          current_period_end?: string | null
          id?: string
          patient_email?: string | null
          patient_name?: string | null
          patient_user_id?: string | null
          plan_id: string
          profile_id: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          clinic_client_id?: string | null
          created_at?: string
          current_period_end?: string | null
          id?: string
          patient_email?: string | null
          patient_name?: string | null
          patient_user_id?: string | null
          plan_id?: string
          profile_id?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_memberships_clinic_client_id_fkey"
            columns: ["clinic_client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_memberships_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "membership_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_memberships_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_points_ledger: {
        Row: {
          clinic_profile_id: string
          created_at: string
          delta: number
          id: string
          note: string | null
          patient_user_id: string
          reason: string
          ref_id: string | null
          ref_type: string | null
        }
        ComputedFields: never
        Insert: {
          clinic_profile_id: string
          created_at?: string
          delta: number
          id?: string
          note?: string | null
          patient_user_id: string
          reason: string
          ref_id?: string | null
          ref_type?: string | null
        }
        Update: {
          clinic_profile_id?: string
          created_at?: string
          delta?: number
          id?: string
          note?: string | null
          patient_user_id?: string
          reason?: string
          ref_id?: string | null
          ref_type?: string | null
        }
        Relationships: []
      }
      patient_practitioner_links: {
        Row: {
          created_at: string
          id: string
          patient_id: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          patient_id: string
          profile_id: string
        }
        Update: {
          created_at?: string
          id?: string
          patient_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_practitioner_links_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_practitioner_links_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_referral_codes: {
        Row: {
          clinic_profile_id: string
          code: string
          created_at: string
          id: string
          patient_user_id: string
        }
        ComputedFields: never
        Insert: {
          clinic_profile_id: string
          code: string
          created_at?: string
          id?: string
          patient_user_id: string
        }
        Update: {
          clinic_profile_id?: string
          code?: string
          created_at?: string
          id?: string
          patient_user_id?: string
        }
        Relationships: []
      }
      patient_referrals: {
        Row: {
          clinic_profile_id: string
          code: string
          created_at: string
          friend_credit_pennies: number
          id: string
          referred_appointment_id: string | null
          referred_client_id: string | null
          referred_email: string | null
          referred_phone: string | null
          referrer_user_id: string
          rejected_reason: string | null
          reward_credit_pennies: number
          reward_points: number
          rewarded_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clinic_profile_id: string
          code: string
          created_at?: string
          friend_credit_pennies?: number
          id?: string
          referred_appointment_id?: string | null
          referred_client_id?: string | null
          referred_email?: string | null
          referred_phone?: string | null
          referrer_user_id: string
          rejected_reason?: string | null
          reward_credit_pennies?: number
          reward_points?: number
          rewarded_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          clinic_profile_id?: string
          code?: string
          created_at?: string
          friend_credit_pennies?: number
          id?: string
          referred_appointment_id?: string | null
          referred_client_id?: string | null
          referred_email?: string | null
          referred_phone?: string | null
          referrer_user_id?: string
          rejected_reason?: string | null
          reward_credit_pennies?: number
          reward_points?: number
          rewarded_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      patient_reviews: {
        Row: {
          appointment_id: string | null
          approved: boolean
          body: string
          created_at: string
          id: string
          patient_id: string | null
          profile_id: string
          rating: number
          reviewer_email: string | null
          reviewer_name: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          approved?: boolean
          body: string
          created_at?: string
          id?: string
          patient_id?: string | null
          profile_id: string
          rating: number
          reviewer_email?: string | null
          reviewer_name?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          appointment_id?: string | null
          approved?: boolean
          body?: string
          created_at?: string
          id?: string
          patient_id?: string | null
          profile_id?: string
          rating?: number
          reviewer_email?: string | null
          reviewer_name?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_reviews_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_reviews_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_reviews_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_timeline_manual_events: {
        Row: {
          body: string | null
          client_id: string
          created_at: string
          id: string
          kind: string
          occurred_at: string
          profile_id: string
          shared_with_patient: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          client_id: string
          created_at?: string
          id?: string
          kind?: string
          occurred_at?: string
          profile_id: string
          shared_with_patient?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          client_id?: string
          created_at?: string
          id?: string
          kind?: string
          occurred_at?: string
          profile_id?: string
          shared_with_patient?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_timeline_manual_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      patient_waitlist: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          notes: string | null
          phone: string | null
          preferred_times: string | null
          profile_id: string
          status: string
          treatment_id: string | null
          updated_at: string
          urgency: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id?: string
          notes?: string | null
          phone?: string | null
          preferred_times?: string | null
          profile_id: string
          status?: string
          treatment_id?: string | null
          updated_at?: string
          urgency?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          notes?: string | null
          phone?: string | null
          preferred_times?: string | null
          profile_id?: string
          status?: string
          treatment_id?: string | null
          updated_at?: string
          urgency?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_waitlist_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_waitlist_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          city: string | null
          country: string | null
          created_at: string
          date_of_birth: string | null
          email: string | null
          full_name: string
          id: string
          phone: string | null
          postcode: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name: string
          id?: string
          phone?: string | null
          postcode?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          postcode?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_links: {
        Row: {
          amount_cents: number
          appointment_id: string | null
          created_at: string
          currency: string
          description: string | null
          expires_at: string | null
          id: string
          kind: string
          paid_at: string | null
          profile_id: string
          recipient_email: string | null
          recipient_name: string | null
          status: string
          stripe_payment_intent_id: string | null
          stripe_payment_link_id: string | null
          stripe_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          appointment_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          kind?: string
          paid_at?: string | null
          profile_id: string
          recipient_email?: string | null
          recipient_name?: string | null
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_payment_link_id?: string | null
          stripe_url?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          appointment_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          kind?: string
          paid_at?: string | null
          profile_id?: string
          recipient_email?: string | null
          recipient_name?: string | null
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_payment_link_id?: string | null
          stripe_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_links_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_links_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          appointment_id: string | null
          created_at: string
          id: string
          package_purchase_id: string | null
          payment_method: string | null
          profile_id: string
          status: string | null
          stripe_payment_intent_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          appointment_id?: string | null
          created_at?: string
          id?: string
          package_purchase_id?: string | null
          payment_method?: string | null
          profile_id: string
          status?: string | null
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          appointment_id?: string | null
          created_at?: string
          id?: string
          package_purchase_id?: string | null
          payment_method?: string | null
          profile_id?: string
          status?: string | null
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_package_purchase_id_fkey"
            columns: ["package_purchase_id"]
            isOneToOne: false
            referencedRelation: "package_purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      phi_access_log: {
        Row: {
          action: string
          actor_role: string | null
          actor_user_id: string | null
          client_id: string | null
          created_at: string
          id: string
          profile_id: string
          row_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_role?: string | null
          actor_user_id?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          profile_id: string
          row_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_role?: string | null
          actor_user_id?: string | null
          client_id?: string | null
          created_at?: string
          id?: string
          profile_id?: string
          row_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      platform_discount_codes: {
        Row: {
          active: boolean
          amount_off_cents: number | null
          code: string
          created_at: string
          currency: string
          description: string | null
          duration: string
          duration_in_months: number | null
          expires_at: string | null
          id: string
          max_redemptions: number | null
          percent_off: number | null
          redemptions: number
          stripe_coupon_id: string | null
          stripe_promo_code_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount_off_cents?: number | null
          code: string
          created_at?: string
          currency?: string
          description?: string | null
          duration?: string
          duration_in_months?: number | null
          expires_at?: string | null
          id?: string
          max_redemptions?: number | null
          percent_off?: number | null
          redemptions?: number
          stripe_coupon_id?: string | null
          stripe_promo_code_id?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          amount_off_cents?: number | null
          code?: string
          created_at?: string
          currency?: string
          description?: string | null
          duration?: string
          duration_in_months?: number | null
          expires_at?: string | null
          id?: string
          max_redemptions?: number | null
          percent_off?: number | null
          redemptions?: number
          stripe_coupon_id?: string | null
          stripe_promo_code_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      platform_email_customizations: {
        Row: {
          closing_override: string | null
          created_at: string
          id: string
          intro_override: string | null
          subject_override: string | null
          template_key: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          closing_override?: string | null
          created_at?: string
          id?: string
          intro_override?: string | null
          subject_override?: string | null
          template_key: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          closing_override?: string | null
          created_at?: string
          id?: string
          intro_override?: string | null
          subject_override?: string | null
          template_key?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      platform_invoices: {
        Row: {
          amount_due_cents: number
          amount_paid_cents: number
          amount_remaining_cents: number
          attempt_count: number
          created_at: string
          currency: string
          due_date: string | null
          hosted_invoice_url: string | null
          id: string
          invoice_pdf: string | null
          last_payment_error: string | null
          number: string | null
          paid_at: string | null
          payment_failed_at: string | null
          period_end: string | null
          period_start: string | null
          profile_id: string
          status: string
          stripe_customer_id: string | null
          stripe_invoice_id: string
          stripe_subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_due_cents?: number
          amount_paid_cents?: number
          amount_remaining_cents?: number
          attempt_count?: number
          created_at?: string
          currency?: string
          due_date?: string | null
          hosted_invoice_url?: string | null
          id?: string
          invoice_pdf?: string | null
          last_payment_error?: string | null
          number?: string | null
          paid_at?: string | null
          payment_failed_at?: string | null
          period_end?: string | null
          period_start?: string | null
          profile_id: string
          status: string
          stripe_customer_id?: string | null
          stripe_invoice_id: string
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_due_cents?: number
          amount_paid_cents?: number
          amount_remaining_cents?: number
          attempt_count?: number
          created_at?: string
          currency?: string
          due_date?: string | null
          hosted_invoice_url?: string | null
          id?: string
          invoice_pdf?: string | null
          last_payment_error?: string | null
          number?: string | null
          paid_at?: string | null
          payment_failed_at?: string | null
          period_end?: string | null
          period_start?: string | null
          profile_id?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_invoice_id?: string
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_invoices_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_terms: {
        Row: {
          body_markdown: string
          created_at: string
          effective_at: string
          id: string
          is_active: boolean
          title: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          body_markdown: string
          created_at?: string
          effective_at?: string
          id?: string
          is_active?: boolean
          title: string
          updated_at?: string
          version: number
        }
        Update: {
          body_markdown?: string
          created_at?: string
          effective_at?: string
          id?: string
          is_active?: boolean
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      platform_terms_acceptances: {
        Row: {
          accepted_at: string
          context: string | null
          created_at: string
          id: string
          ip_hash: string | null
          terms_id: string
          terms_version: number
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          context?: string | null
          created_at?: string
          id?: string
          ip_hash?: string | null
          terms_id: string
          terms_version: number
          user_agent?: string | null
          user_id: string
        }
        Update: {
          accepted_at?: string
          context?: string | null
          created_at?: string
          id?: string
          ip_hash?: string | null
          terms_id?: string
          terms_version?: number
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_terms_acceptances_terms_id_fkey"
            columns: ["terms_id"]
            isOneToOne: false
            referencedRelation: "platform_terms"
            referencedColumns: ["id"]
          },
        ]
      }
      practitioner_referral_codes: {
        Row: {
          active: boolean
          code: string
          created_at: string
          discount_code_id: string | null
          id: string
          owner_profile_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          discount_code_id?: string | null
          id?: string
          owner_profile_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          discount_code_id?: string | null
          id?: string
          owner_profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "practitioner_referral_codes_discount_code_id_fkey"
            columns: ["discount_code_id"]
            isOneToOne: false
            referencedRelation: "platform_discount_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practitioner_referral_codes_owner_profile_id_fkey"
            columns: ["owner_profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      practitioner_referral_signups: {
        Row: {
          created_at: string
          id: string
          joiner_discount_ended_at: string | null
          paid_invoice_ids: string[]
          qualified_at: string | null
          referral_code_id: string
          referred_profile_id: string
          reward_granted_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          joiner_discount_ended_at?: string | null
          paid_invoice_ids?: string[]
          qualified_at?: string | null
          referral_code_id: string
          referred_profile_id: string
          reward_granted_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          joiner_discount_ended_at?: string | null
          paid_invoice_ids?: string[]
          qualified_at?: string | null
          referral_code_id?: string
          referred_profile_id?: string
          reward_granted_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "practitioner_referral_signups_referral_code_id_fkey"
            columns: ["referral_code_id"]
            isOneToOne: false
            referencedRelation: "practitioner_referral_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practitioner_referral_signups_referred_profile_id_fkey"
            columns: ["referred_profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      practitioner_subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          card_required: boolean
          comped: boolean
          created_at: string
          current_period_end: string | null
          custom_price_cents: number | null
          discount_amount_cents: number
          discount_code_id: string | null
          discount_percent: number
          extra_locations: number
          extra_practitioners: number
          free_associates: number
          free_locations: number
          free_practitioners: number
          id: string
          notes: string | null
          plan_id: string | null
          profile_id: string
          referral_reward_months_earned: number
          referral_reward_months_remaining: number
          status: string
          stripe_addon_items: NonNullable<Json>
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          suspended_at: string | null
          trial_end: string | null
          updated_at: string
          waive_associates_fee: boolean
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          card_required?: boolean
          comped?: boolean
          created_at?: string
          current_period_end?: string | null
          custom_price_cents?: number | null
          discount_amount_cents?: number
          discount_code_id?: string | null
          discount_percent?: number
          extra_locations?: number
          extra_practitioners?: number
          free_associates?: number
          free_locations?: number
          free_practitioners?: number
          id?: string
          notes?: string | null
          plan_id?: string | null
          profile_id: string
          referral_reward_months_earned?: number
          referral_reward_months_remaining?: number
          status?: string
          stripe_addon_items?: NonNullable<Json>
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          suspended_at?: string | null
          trial_end?: string | null
          updated_at?: string
          waive_associates_fee?: boolean
        }
        Update: {
          cancel_at_period_end?: boolean
          card_required?: boolean
          comped?: boolean
          created_at?: string
          current_period_end?: string | null
          custom_price_cents?: number | null
          discount_amount_cents?: number
          discount_code_id?: string | null
          discount_percent?: number
          extra_locations?: number
          extra_practitioners?: number
          free_associates?: number
          free_locations?: number
          free_practitioners?: number
          id?: string
          notes?: string | null
          plan_id?: string | null
          profile_id?: string
          referral_reward_months_earned?: number
          referral_reward_months_remaining?: number
          status?: string
          stripe_addon_items?: NonNullable<Json>
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          suspended_at?: string | null
          trial_end?: string | null
          updated_at?: string
          waive_associates_fee?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "practitioner_subscriptions_discount_code_id_fkey"
            columns: ["discount_code_id"]
            isOneToOne: false
            referencedRelation: "platform_discount_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practitioner_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practitioner_subscriptions_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      practitioner_treatments: {
        Row: {
          created_at: string
          id: string
          practitioner_id: string
          price_cents: number | null
          profile_id: string
          treatment_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          practitioner_id: string
          price_cents?: number | null
          profile_id: string
          treatment_id: string
        }
        Update: {
          created_at?: string
          id?: string
          practitioner_id?: string
          price_cents?: number | null
          profile_id?: string
          treatment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "practitioner_treatments_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "practitioners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practitioner_treatments_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practitioner_treatments_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      practitioner_waitlist: {
        Row: {
          clinic_name: string | null
          consent_at: string | null
          consent_text: string | null
          created_at: string
          email: string
          id: string
          name: string | null
          role: string | null
          source: string | null
        }
        ComputedFields: never
        Insert: {
          clinic_name?: string | null
          consent_at?: string | null
          consent_text?: string | null
          created_at?: string
          email: string
          id?: string
          name?: string | null
          role?: string | null
          source?: string | null
        }
        Update: {
          clinic_name?: string | null
          consent_at?: string | null
          consent_text?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string | null
          role?: string | null
          source?: string | null
        }
        Relationships: []
      }
      practitioners: {
        Row: {
          active: boolean
          bio: string | null
          booking_min_notice_hours: number | null
          created_at: string
          display_order: number
          id: string
          name: string
          photo_url: string | null
          professional_title: string | null
          profile_id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          bio?: string | null
          booking_min_notice_hours?: number | null
          created_at?: string
          display_order?: number
          id?: string
          name: string
          photo_url?: string | null
          professional_title?: string | null
          profile_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          bio?: string | null
          booking_min_notice_hours?: number | null
          created_at?: string
          display_order?: number
          id?: string
          name?: string
          photo_url?: string | null
          professional_title?: string | null
          profile_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "practitioners_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriber_billing_practitioners: {
        Row: {
          address_lines: string[]
          clinic_name: string | null
          created_at: string
          default_rate_cents: number
          email: string
          full_name: string
          id: string
          notes: string | null
          phone: string | null
          prescriber_user_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_lines?: string[]
          clinic_name?: string | null
          created_at?: string
          default_rate_cents?: number
          email: string
          full_name: string
          id?: string
          notes?: string | null
          phone?: string | null
          prescriber_user_id: string
          updated_at?: string
        }
        Update: {
          address_lines?: string[]
          clinic_name?: string | null
          created_at?: string
          default_rate_cents?: number
          email?: string
          full_name?: string
          id?: string
          notes?: string | null
          phone?: string | null
          prescriber_user_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      prescriber_clinic_visits: {
        Row: {
          capacity: number
          confirmed_by_prescriber: boolean
          created_at: string
          created_by: string
          end_time: string
          id: string
          location_id: string | null
          notes: string | null
          practitioner_profile_id: string
          prescriber_label: string | null
          prescriber_user_id: string | null
          price: number | null
          recurrence_group: string | null
          start_time: string
          status: string
          treatment_id: string | null
          updated_at: string
          visit_date: string
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          confirmed_by_prescriber?: boolean
          created_at?: string
          created_by?: string
          end_time: string
          id?: string
          location_id?: string | null
          notes?: string | null
          practitioner_profile_id: string
          prescriber_label?: string | null
          prescriber_user_id?: string | null
          price?: number | null
          recurrence_group?: string | null
          start_time: string
          status?: string
          treatment_id?: string | null
          updated_at?: string
          visit_date: string
        }
        Update: {
          capacity?: number
          confirmed_by_prescriber?: boolean
          created_at?: string
          created_by?: string
          end_time?: string
          id?: string
          location_id?: string | null
          notes?: string | null
          practitioner_profile_id?: string
          prescriber_label?: string | null
          prescriber_user_id?: string | null
          price?: number | null
          recurrence_group?: string | null
          start_time?: string
          status?: string
          treatment_id?: string | null
          updated_at?: string
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescriber_clinic_visits_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriber_clinic_visits_practitioner_profile_id_fkey"
            columns: ["practitioner_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriber_clinic_visits_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriber_connect_requests: {
        Row: {
          clinic_name: string | null
          created_at: string
          id: string
          message: string
          practitioner_email: string | null
          practitioner_name: string | null
          practitioner_phone: string | null
          practitioner_user_id: string
          prescriber_user_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clinic_name?: string | null
          created_at?: string
          id?: string
          message: string
          practitioner_email?: string | null
          practitioner_name?: string | null
          practitioner_phone?: string | null
          practitioner_user_id: string
          prescriber_user_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          clinic_name?: string | null
          created_at?: string
          id?: string
          message?: string
          practitioner_email?: string | null
          practitioner_name?: string | null
          practitioner_phone?: string | null
          practitioner_user_id?: string
          prescriber_user_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      prescriber_directory_listings: {
        Row: {
          availability: string | null
          bio: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          day_rate_pence: number | null
          display_name: string
          id: string
          is_listed: boolean
          postcode_area: string | null
          rates_on_request: boolean
          services: string[]
          town: string
          travel_radius_miles: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          availability?: string | null
          bio?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          day_rate_pence?: number | null
          display_name: string
          id?: string
          is_listed?: boolean
          postcode_area?: string | null
          rates_on_request?: boolean
          services?: string[]
          town: string
          travel_radius_miles?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          availability?: string | null
          bio?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          day_rate_pence?: number | null
          display_name?: string
          id?: string
          is_listed?: boolean
          postcode_area?: string | null
          rates_on_request?: boolean
          services?: string[]
          town?: string
          travel_radius_miles?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      prescriber_invoices: {
        Row: {
          created_at: string
          currency: string
          due_date: string | null
          id: string
          invoice_number: string
          items: NonNullable<Json>
          notes: string | null
          paid_at: string | null
          practitioner_id: string
          prescriber_user_id: string
          sent_at: string | null
          status: string
          stripe_payment_link_id: string | null
          stripe_url: string | null
          subtotal_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          invoice_number: string
          items?: NonNullable<Json>
          notes?: string | null
          paid_at?: string | null
          practitioner_id: string
          prescriber_user_id: string
          sent_at?: string | null
          status?: string
          stripe_payment_link_id?: string | null
          stripe_url?: string | null
          subtotal_cents?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          due_date?: string | null
          id?: string
          invoice_number?: string
          items?: NonNullable<Json>
          notes?: string | null
          paid_at?: string | null
          practitioner_id?: string
          prescriber_user_id?: string
          sent_at?: string | null
          status?: string
          stripe_payment_link_id?: string | null
          stripe_url?: string | null
          subtotal_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescriber_invoices_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "prescriber_billing_practitioners"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriber_profiles: {
        Row: {
          admin_note: string | null
          created_at: string
          fee_notes: string | null
          fee_per_consult_pence: number | null
          fee_per_prescription_pence: number | null
          full_name: string
          id: string
          id_document_path: string | null
          registration_number: string
          regulatory_body: string
          regulatory_body_other: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          signoff_pin_hash: string | null
          status: Database["public"]["Enums"]["prescriber_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          fee_notes?: string | null
          fee_per_consult_pence?: number | null
          fee_per_prescription_pence?: number | null
          full_name: string
          id?: string
          id_document_path?: string | null
          registration_number: string
          regulatory_body: string
          regulatory_body_other?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          signoff_pin_hash?: string | null
          status?: Database["public"]["Enums"]["prescriber_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          fee_notes?: string | null
          fee_per_consult_pence?: number | null
          fee_per_prescription_pence?: number | null
          full_name?: string
          id?: string
          id_document_path?: string | null
          registration_number?: string
          regulatory_body?: string
          regulatory_body_other?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          signoff_pin_hash?: string | null
          status?: Database["public"]["Enums"]["prescriber_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      prescriber_referrals: {
        Row: {
          accepted_at: string | null
          appointment_id: string | null
          awaiting_practitioner_close: boolean
          client_id: string | null
          clinic_visit_id: string | null
          closed_by_practitioner_at: string | null
          consent_given_at: string | null
          created_at: string
          declined_at: string | null
          id: string
          is_walk_in: boolean
          notes: string | null
          patient_dob: string | null
          patient_email: string | null
          patient_name: string | null
          patient_phone: string | null
          practitioner_profile_id: string
          prescriber_user_id: string
          routing: string
          status: string
          treatment_id: string | null
          updated_at: string
          walk_in_note: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          appointment_id?: string | null
          awaiting_practitioner_close?: boolean
          client_id?: string | null
          clinic_visit_id?: string | null
          closed_by_practitioner_at?: string | null
          consent_given_at?: string | null
          created_at?: string
          declined_at?: string | null
          id?: string
          is_walk_in?: boolean
          notes?: string | null
          patient_dob?: string | null
          patient_email?: string | null
          patient_name?: string | null
          patient_phone?: string | null
          practitioner_profile_id: string
          prescriber_user_id: string
          routing?: string
          status?: string
          treatment_id?: string | null
          updated_at?: string
          walk_in_note?: string | null
        }
        Update: {
          accepted_at?: string | null
          appointment_id?: string | null
          awaiting_practitioner_close?: boolean
          client_id?: string | null
          clinic_visit_id?: string | null
          closed_by_practitioner_at?: string | null
          consent_given_at?: string | null
          created_at?: string
          declined_at?: string | null
          id?: string
          is_walk_in?: boolean
          notes?: string | null
          patient_dob?: string | null
          patient_email?: string | null
          patient_name?: string | null
          patient_phone?: string | null
          practitioner_profile_id?: string
          prescriber_user_id?: string
          routing?: string
          status?: string
          treatment_id?: string | null
          updated_at?: string
          walk_in_note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prescriber_referrals_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriber_referrals_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriber_referrals_clinic_visit_id_fkey"
            columns: ["clinic_visit_id"]
            isOneToOne: false
            referencedRelation: "prescriber_clinic_visits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriber_referrals_practitioner_profile_id_fkey"
            columns: ["practitioner_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriber_referrals_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      prescribing_rx_templates: {
        Row: {
          created_at: string
          directions: string | null
          dose: string | null
          drug_form: string | null
          drug_name: string
          drug_strength: string | null
          id: string
          label: string
          notes: string | null
          prescriber_user_id: string
          quantity: string | null
          repeats_allowed: number
          sort_order: number
          updated_at: string
          validity_days: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          directions?: string | null
          dose?: string | null
          drug_form?: string | null
          drug_name: string
          drug_strength?: string | null
          id?: string
          label: string
          notes?: string | null
          prescriber_user_id: string
          quantity?: string | null
          repeats_allowed?: number
          sort_order?: number
          updated_at?: string
          validity_days?: number | null
        }
        Update: {
          created_at?: string
          directions?: string | null
          dose?: string | null
          drug_form?: string | null
          drug_name?: string
          drug_strength?: string | null
          id?: string
          label?: string
          notes?: string | null
          prescriber_user_id?: string
          quantity?: string | null
          repeats_allowed?: number
          sort_order?: number
          updated_at?: string
          validity_days?: number | null
        }
        Relationships: []
      }
      prescribing_snippets: {
        Row: {
          body: string
          category: string | null
          created_at: string
          id: string
          label: string
          prescriber_user_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          category?: string | null
          created_at?: string
          id?: string
          label: string
          prescriber_user_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          body?: string
          category?: string | null
          created_at?: string
          id?: string
          label?: string
          prescriber_user_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      prescription_request_attachments: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          kind: string
          mime_type: string | null
          request_id: string
          size_bytes: number | null
          storage_path: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          kind: string
          mime_type?: string | null
          request_id: string
          size_bytes?: number | null
          storage_path: string
          uploaded_by?: string | null
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          kind?: string
          mime_type?: string | null
          request_id?: string
          size_bytes?: number | null
          storage_path?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prescription_request_attachments_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "prescription_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      prescription_request_events: {
        Row: {
          actor_id: string | null
          actor_role: string | null
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["rx_event_kind"]
          meta: NonNullable<Json>
          request_id: string
          summary: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["rx_event_kind"]
          meta?: NonNullable<Json>
          request_id: string
          summary?: string | null
        }
        Update: {
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["rx_event_kind"]
          meta?: NonNullable<Json>
          request_id?: string
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prescription_request_events_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "prescription_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      prescription_requests: {
        Row: {
          appointment_id: string | null
          approved_prescription_id: string | null
          area: string | null
          batch_number: string | null
          clinical_notes: string | null
          consent_id: string | null
          consultation_id: string | null
          created_at: string
          decided_at: string | null
          decline_reason: string | null
          dose: string | null
          expires_at: string | null
          first_response_at: string | null
          id: string
          info_request_note: string | null
          medical_history: NonNullable<Json>
          patient_id: string | null
          patient_snapshot: NonNullable<Json>
          practitioner_id: string
          prescriber_comments: string | null
          prescriber_id: string
          product_name: string | null
          status: Database["public"]["Enums"]["rx_request_status"]
          treatment_name: string
          units: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          approved_prescription_id?: string | null
          area?: string | null
          batch_number?: string | null
          clinical_notes?: string | null
          consent_id?: string | null
          consultation_id?: string | null
          created_at?: string
          decided_at?: string | null
          decline_reason?: string | null
          dose?: string | null
          expires_at?: string | null
          first_response_at?: string | null
          id?: string
          info_request_note?: string | null
          medical_history?: NonNullable<Json>
          patient_id?: string | null
          patient_snapshot?: NonNullable<Json>
          practitioner_id: string
          prescriber_comments?: string | null
          prescriber_id: string
          product_name?: string | null
          status?: Database["public"]["Enums"]["rx_request_status"]
          treatment_name: string
          units?: string | null
          updated_at?: string
        }
        Update: {
          appointment_id?: string | null
          approved_prescription_id?: string | null
          area?: string | null
          batch_number?: string | null
          clinical_notes?: string | null
          consent_id?: string | null
          consultation_id?: string | null
          created_at?: string
          decided_at?: string | null
          decline_reason?: string | null
          dose?: string | null
          expires_at?: string | null
          first_response_at?: string | null
          id?: string
          info_request_note?: string | null
          medical_history?: NonNullable<Json>
          patient_id?: string | null
          patient_snapshot?: NonNullable<Json>
          practitioner_id?: string
          prescriber_comments?: string | null
          prescriber_id?: string
          product_name?: string | null
          status?: Database["public"]["Enums"]["rx_request_status"]
          treatment_name?: string
          units?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescription_requests_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescription_requests_approved_prescription_id_fkey"
            columns: ["approved_prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescription_requests_consent_id_fkey"
            columns: ["consent_id"]
            isOneToOne: false
            referencedRelation: "appointment_consents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescription_requests_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescription_requests_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriptions: {
        Row: {
          appointment_id: string | null
          clinic_address: string | null
          clinic_logo_url: string | null
          clinic_name: string | null
          created_at: string
          directions: string
          dose: string
          drug_form: string | null
          drug_name: string
          drug_strength: string | null
          id: string
          notes: string | null
          patient_address: string | null
          patient_dob: string | null
          patient_name: string
          pdf_path: string | null
          pdf_url: string | null
          practitioner_profile_id: string
          prescriber_address: string | null
          prescriber_name: string
          prescriber_reg_body: string | null
          prescriber_reg_number: string | null
          prescriber_user_id: string
          quantity: string
          referral_id: string
          repeats_allowed: number
          rx_type: string
          signature_data: string | null
          signature_name: string | null
          signed_at: string | null
          status: string
          updated_at: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          clinic_address?: string | null
          clinic_logo_url?: string | null
          clinic_name?: string | null
          created_at?: string
          directions: string
          dose: string
          drug_form?: string | null
          drug_name: string
          drug_strength?: string | null
          id?: string
          notes?: string | null
          patient_address?: string | null
          patient_dob?: string | null
          patient_name: string
          pdf_path?: string | null
          pdf_url?: string | null
          practitioner_profile_id: string
          prescriber_address?: string | null
          prescriber_name: string
          prescriber_reg_body?: string | null
          prescriber_reg_number?: string | null
          prescriber_user_id: string
          quantity: string
          referral_id: string
          repeats_allowed?: number
          rx_type?: string
          signature_data?: string | null
          signature_name?: string | null
          signed_at?: string | null
          status?: string
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          appointment_id?: string | null
          clinic_address?: string | null
          clinic_logo_url?: string | null
          clinic_name?: string | null
          created_at?: string
          directions?: string
          dose?: string
          drug_form?: string | null
          drug_name?: string
          drug_strength?: string | null
          id?: string
          notes?: string | null
          patient_address?: string | null
          patient_dob?: string | null
          patient_name?: string
          pdf_path?: string | null
          pdf_url?: string | null
          practitioner_profile_id?: string
          prescriber_address?: string | null
          prescriber_name?: string
          prescriber_reg_body?: string | null
          prescriber_reg_number?: string | null
          prescriber_user_id?: string
          quantity?: string
          referral_id?: string
          repeats_allowed?: number
          rx_type?: string
          signature_data?: string | null
          signature_name?: string | null
          signed_at?: string | null
          status?: string
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_practitioner_profile_id_fkey"
            columns: ["practitioner_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "prescriber_referrals"
            referencedColumns: ["id"]
          },
        ]
      }
      pretreatment_templates: {
        Row: {
          active: boolean
          body_html: string
          bullets: NonNullable<Json>
          category: string
          created_at: string
          id: string
          name: string
          profile_id: string
          show_on_public: boolean
          sort_order: number
          summary: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body_html?: string
          bullets?: NonNullable<Json>
          category?: string
          created_at?: string
          id?: string
          name: string
          profile_id: string
          show_on_public?: boolean
          sort_order?: number
          summary?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          body_html?: string
          bullets?: NonNullable<Json>
          category?: string
          created_at?: string
          id?: string
          name?: string
          profile_id?: string
          show_on_public?: boolean
          sort_order?: number
          summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pretreatment_templates_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      product_purchases: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          product_id: string
          profile_id: string
          purchased_at: string
          quantity: number
          supplier: string | null
          total_cost_cents: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          product_id: string
          profile_id: string
          purchased_at?: string
          quantity?: number
          supplier?: string | null
          total_cost_cents?: number
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          product_id?: string
          profile_id?: string
          purchased_at?: string
          quantity?: number
          supplier?: string | null
          total_cost_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_purchases_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_purchases_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          created_at: string
          id: string
          low_stock_threshold: number | null
          name: string
          notes: string | null
          owner_kind: string
          owner_staff_id: string | null
          pack_size: number
          profile_id: string
          stock_units: number
          supplier: string | null
          unit_cost_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          low_stock_threshold?: number | null
          name: string
          notes?: string | null
          owner_kind?: string
          owner_staff_id?: string | null
          pack_size?: number
          profile_id: string
          stock_units?: number
          supplier?: string | null
          unit_cost_cents?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          low_stock_threshold?: number | null
          name?: string
          notes?: string | null
          owner_kind?: string
          owner_staff_id?: string | null
          pack_size?: number
          profile_id?: string
          stock_units?: number
          supplier?: string | null
          unit_cost_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          about: string | null
          about_page: NonNullable<Json>
          active: boolean | null
          address: Json | null
          allow_patient_cancel: boolean
          allow_patient_reschedule: boolean
          allow_pay_in_clinic: boolean
          associates_enabled: boolean
          auto_confirm_bookings: boolean
          auto_refund_on_cancel: boolean
          avatar_url: string | null
          bio: string | null
          booking_buffer_after_minutes: number
          booking_buffer_before_minutes: number
          booking_daily_cap: number | null
          booking_max_lead_days: number
          booking_min_notice_hours: number
          booking_smart_times_enabled: boolean
          brand_color: string | null
          cancellation_rules: Json | null
          card_capture_policy_text: string | null
          cash_only_balance: boolean
          chooser_consultation_treatment_id: string | null
          chooser_consultation_treatment_ids: string[]
          chooser_enabled: boolean
          chooser_extra_body: string | null
          chooser_extra_enabled: boolean
          chooser_extra_title: string | null
          chooser_extra_treatment_ids: string[]
          chooser_intro_text: string | null
          chooser_show_consultation: boolean
          chooser_show_know: boolean
          chooser_show_unsure: boolean
          clinic_name: string | null
          compliance_enabled: boolean
          contact_sms_number: string | null
          contact_whatsapp_number: string | null
          created_at: string
          deletion_requested_at: string | null
          deposit_amount_cents: number | null
          deposit_per_booking: boolean
          deposit_percent: number
          deposit_policy_text: string | null
          deposit_type: string
          discount_stack_mode: string
          display_name_mode: string
          email: string | null
          email_confirmations_enabled: boolean
          email_sending_paused: boolean
          enforce_cancellation_fee: boolean
          favourite_treatment_ids: string[]
          favourites_custom_title: string | null
          favourites_enabled: boolean
          full_name: string | null
          general_rebook_followup_days: number | null
          general_rebook_reminder_days: number
          general_rebook_reminders_enabled: boolean
          hero_url: string | null
          id: string
          invoice_account_name: string | null
          invoice_account_number: string | null
          invoice_bank_name: string | null
          invoice_company_number: string | null
          invoice_footer_notes: string | null
          invoice_iban: string | null
          invoice_payment_reference: string | null
          invoice_show_bank_details: boolean
          invoice_show_logo: boolean
          invoice_sort_code: string | null
          invoice_swift: string | null
          invoice_vat_number: string | null
          is_demo: boolean
          late_cancel_mode: string
          membership_hero_subtitle: string | null
          membership_hero_title: string | null
          model_slots_position: string
          new_booking_email_to: string | null
          no_refund_policy_enabled: boolean
          no_refund_policy_text: string | null
          notify_new_booking_email: boolean
          packages_countdown_ends_at: string | null
          packages_countdown_label: string | null
          packages_label: string | null
          patient_cancel_cutoff_hours: number | null
          patient_reschedule_cutoff_hours: number | null
          patient_reschedule_max: number | null
          payment_card_capture_enabled: boolean
          payment_card_full_enabled: boolean
          payment_clearpay_enabled: boolean
          payment_deposit_enabled: boolean
          payment_klarna_enabled: boolean
          payment_pass_fees_to_customer: boolean
          payment_surcharge_bnpl_enabled: boolean
          payment_surcharge_bnpl_percent: number
          payment_surcharge_card_enabled: boolean
          payment_surcharge_card_percent: number
          payment_surcharge_deposit_enabled: boolean
          payment_surcharge_deposit_percent: number
          phone: string | null
          plan_tier: string | null
          practitioner_selection_mode: string
          qualifications: NonNullable<Json>
          quiz_enabled: boolean
          quiz_intro: string | null
          quiz_outro: string | null
          reminder_hours_before: number[]
          rental_invoice_payment_method: string
          require_account_to_book: boolean
          require_address: boolean
          require_deposit_to_confirm: boolean
          require_dob: boolean
          require_medical_forms_before_appt: boolean
          require_phone: boolean
          role: Database["public"]["Enums"]["app_role"]
          room_rental_enabled: boolean
          rota_anchor_date: string | null
          save_card_on_file: boolean
          show_prices_on_booking: boolean
          show_system_note_templates: boolean
          slug: string | null
          sms_channels: NonNullable<Json>
          sms_reminders_enabled: boolean
          sms_templates: NonNullable<Json>
          sms_timings: NonNullable<Json>
          social_links: Json | null
          specialties: string[]
          stripe_connect_account_id: string | null
          stripe_connect_onboarding_status: string | null
          stripe_connect_type: string | null
          stripe_fee_bnpl_fixed_cents: number
          stripe_fee_bnpl_pass_to_patient: boolean
          stripe_fee_bnpl_percent: number
          stripe_fee_card_fixed_cents: number
          stripe_fee_card_percent: number
          stripe_fee_pass_to_patient: boolean
          stripe_oauth_state: string | null
          stripe_oauth_state_expires_at: string | null
          tagline: string | null
          terms_html: string | null
          terms_required: boolean
          timeline: NonNullable<Json>
          updated_at: string
          user_id: string
          welcome_intro_html: string | null
          whatsapp_notify_cancellation: boolean
          whatsapp_notify_confirmation: boolean
          whatsapp_notify_rebook: boolean
          whatsapp_notify_reminder: boolean
          whatsapp_reminders_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          about_page?: NonNullable<Json>
          active?: boolean | null
          address?: Json | null
          allow_patient_cancel?: boolean
          allow_patient_reschedule?: boolean
          allow_pay_in_clinic?: boolean
          associates_enabled?: boolean
          auto_confirm_bookings?: boolean
          auto_refund_on_cancel?: boolean
          avatar_url?: string | null
          bio?: string | null
          booking_buffer_after_minutes?: number
          booking_buffer_before_minutes?: number
          booking_daily_cap?: number | null
          booking_max_lead_days?: number
          booking_min_notice_hours?: number
          booking_smart_times_enabled?: boolean
          brand_color?: string | null
          cancellation_rules?: Json | null
          card_capture_policy_text?: string | null
          cash_only_balance?: boolean
          chooser_consultation_treatment_id?: string | null
          chooser_consultation_treatment_ids?: string[]
          chooser_enabled?: boolean
          chooser_extra_body?: string | null
          chooser_extra_enabled?: boolean
          chooser_extra_title?: string | null
          chooser_extra_treatment_ids?: string[]
          chooser_intro_text?: string | null
          chooser_show_consultation?: boolean
          chooser_show_know?: boolean
          chooser_show_unsure?: boolean
          clinic_name?: string | null
          compliance_enabled?: boolean
          contact_sms_number?: string | null
          contact_whatsapp_number?: string | null
          created_at?: string
          deletion_requested_at?: string | null
          deposit_amount_cents?: number | null
          deposit_per_booking?: boolean
          deposit_percent?: number
          deposit_policy_text?: string | null
          deposit_type?: string
          discount_stack_mode?: string
          display_name_mode?: string
          email?: string | null
          email_confirmations_enabled?: boolean
          email_sending_paused?: boolean
          enforce_cancellation_fee?: boolean
          favourite_treatment_ids?: string[]
          favourites_custom_title?: string | null
          favourites_enabled?: boolean
          full_name?: string | null
          general_rebook_followup_days?: number | null
          general_rebook_reminder_days?: number
          general_rebook_reminders_enabled?: boolean
          hero_url?: string | null
          id?: string
          invoice_account_name?: string | null
          invoice_account_number?: string | null
          invoice_bank_name?: string | null
          invoice_company_number?: string | null
          invoice_footer_notes?: string | null
          invoice_iban?: string | null
          invoice_payment_reference?: string | null
          invoice_show_bank_details?: boolean
          invoice_show_logo?: boolean
          invoice_sort_code?: string | null
          invoice_swift?: string | null
          invoice_vat_number?: string | null
          is_demo?: boolean
          late_cancel_mode?: string
          membership_hero_subtitle?: string | null
          membership_hero_title?: string | null
          model_slots_position?: string
          new_booking_email_to?: string | null
          no_refund_policy_enabled?: boolean
          no_refund_policy_text?: string | null
          notify_new_booking_email?: boolean
          packages_countdown_ends_at?: string | null
          packages_countdown_label?: string | null
          packages_label?: string | null
          patient_cancel_cutoff_hours?: number | null
          patient_reschedule_cutoff_hours?: number | null
          patient_reschedule_max?: number | null
          payment_card_capture_enabled?: boolean
          payment_card_full_enabled?: boolean
          payment_clearpay_enabled?: boolean
          payment_deposit_enabled?: boolean
          payment_klarna_enabled?: boolean
          payment_pass_fees_to_customer?: boolean
          payment_surcharge_bnpl_enabled?: boolean
          payment_surcharge_bnpl_percent?: number
          payment_surcharge_card_enabled?: boolean
          payment_surcharge_card_percent?: number
          payment_surcharge_deposit_enabled?: boolean
          payment_surcharge_deposit_percent?: number
          phone?: string | null
          plan_tier?: string | null
          practitioner_selection_mode?: string
          qualifications?: NonNullable<Json>
          quiz_enabled?: boolean
          quiz_intro?: string | null
          quiz_outro?: string | null
          reminder_hours_before?: number[]
          rental_invoice_payment_method?: string
          require_account_to_book?: boolean
          require_address?: boolean
          require_deposit_to_confirm?: boolean
          require_dob?: boolean
          require_medical_forms_before_appt?: boolean
          require_phone?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          room_rental_enabled?: boolean
          rota_anchor_date?: string | null
          save_card_on_file?: boolean
          show_prices_on_booking?: boolean
          show_system_note_templates?: boolean
          slug?: string | null
          sms_channels?: NonNullable<Json>
          sms_reminders_enabled?: boolean
          sms_templates?: NonNullable<Json>
          sms_timings?: NonNullable<Json>
          social_links?: Json | null
          specialties?: string[]
          stripe_connect_account_id?: string | null
          stripe_connect_onboarding_status?: string | null
          stripe_connect_type?: string | null
          stripe_fee_bnpl_fixed_cents?: number
          stripe_fee_bnpl_pass_to_patient?: boolean
          stripe_fee_bnpl_percent?: number
          stripe_fee_card_fixed_cents?: number
          stripe_fee_card_percent?: number
          stripe_fee_pass_to_patient?: boolean
          stripe_oauth_state?: string | null
          stripe_oauth_state_expires_at?: string | null
          tagline?: string | null
          terms_html?: string | null
          terms_required?: boolean
          timeline?: NonNullable<Json>
          updated_at?: string
          user_id: string
          welcome_intro_html?: string | null
          whatsapp_notify_cancellation?: boolean
          whatsapp_notify_confirmation?: boolean
          whatsapp_notify_rebook?: boolean
          whatsapp_notify_reminder?: boolean
          whatsapp_reminders_enabled?: boolean
        }
        Update: {
          about?: string | null
          about_page?: NonNullable<Json>
          active?: boolean | null
          address?: Json | null
          allow_patient_cancel?: boolean
          allow_patient_reschedule?: boolean
          allow_pay_in_clinic?: boolean
          associates_enabled?: boolean
          auto_confirm_bookings?: boolean
          auto_refund_on_cancel?: boolean
          avatar_url?: string | null
          bio?: string | null
          booking_buffer_after_minutes?: number
          booking_buffer_before_minutes?: number
          booking_daily_cap?: number | null
          booking_max_lead_days?: number
          booking_min_notice_hours?: number
          booking_smart_times_enabled?: boolean
          brand_color?: string | null
          cancellation_rules?: Json | null
          card_capture_policy_text?: string | null
          cash_only_balance?: boolean
          chooser_consultation_treatment_id?: string | null
          chooser_consultation_treatment_ids?: string[]
          chooser_enabled?: boolean
          chooser_extra_body?: string | null
          chooser_extra_enabled?: boolean
          chooser_extra_title?: string | null
          chooser_extra_treatment_ids?: string[]
          chooser_intro_text?: string | null
          chooser_show_consultation?: boolean
          chooser_show_know?: boolean
          chooser_show_unsure?: boolean
          clinic_name?: string | null
          compliance_enabled?: boolean
          contact_sms_number?: string | null
          contact_whatsapp_number?: string | null
          created_at?: string
          deletion_requested_at?: string | null
          deposit_amount_cents?: number | null
          deposit_per_booking?: boolean
          deposit_percent?: number
          deposit_policy_text?: string | null
          deposit_type?: string
          discount_stack_mode?: string
          display_name_mode?: string
          email?: string | null
          email_confirmations_enabled?: boolean
          email_sending_paused?: boolean
          enforce_cancellation_fee?: boolean
          favourite_treatment_ids?: string[]
          favourites_custom_title?: string | null
          favourites_enabled?: boolean
          full_name?: string | null
          general_rebook_followup_days?: number | null
          general_rebook_reminder_days?: number
          general_rebook_reminders_enabled?: boolean
          hero_url?: string | null
          id?: string
          invoice_account_name?: string | null
          invoice_account_number?: string | null
          invoice_bank_name?: string | null
          invoice_company_number?: string | null
          invoice_footer_notes?: string | null
          invoice_iban?: string | null
          invoice_payment_reference?: string | null
          invoice_show_bank_details?: boolean
          invoice_show_logo?: boolean
          invoice_sort_code?: string | null
          invoice_swift?: string | null
          invoice_vat_number?: string | null
          is_demo?: boolean
          late_cancel_mode?: string
          membership_hero_subtitle?: string | null
          membership_hero_title?: string | null
          model_slots_position?: string
          new_booking_email_to?: string | null
          no_refund_policy_enabled?: boolean
          no_refund_policy_text?: string | null
          notify_new_booking_email?: boolean
          packages_countdown_ends_at?: string | null
          packages_countdown_label?: string | null
          packages_label?: string | null
          patient_cancel_cutoff_hours?: number | null
          patient_reschedule_cutoff_hours?: number | null
          patient_reschedule_max?: number | null
          payment_card_capture_enabled?: boolean
          payment_card_full_enabled?: boolean
          payment_clearpay_enabled?: boolean
          payment_deposit_enabled?: boolean
          payment_klarna_enabled?: boolean
          payment_pass_fees_to_customer?: boolean
          payment_surcharge_bnpl_enabled?: boolean
          payment_surcharge_bnpl_percent?: number
          payment_surcharge_card_enabled?: boolean
          payment_surcharge_card_percent?: number
          payment_surcharge_deposit_enabled?: boolean
          payment_surcharge_deposit_percent?: number
          phone?: string | null
          plan_tier?: string | null
          practitioner_selection_mode?: string
          qualifications?: NonNullable<Json>
          quiz_enabled?: boolean
          quiz_intro?: string | null
          quiz_outro?: string | null
          reminder_hours_before?: number[]
          rental_invoice_payment_method?: string
          require_account_to_book?: boolean
          require_address?: boolean
          require_deposit_to_confirm?: boolean
          require_dob?: boolean
          require_medical_forms_before_appt?: boolean
          require_phone?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          room_rental_enabled?: boolean
          rota_anchor_date?: string | null
          save_card_on_file?: boolean
          show_prices_on_booking?: boolean
          show_system_note_templates?: boolean
          slug?: string | null
          sms_channels?: NonNullable<Json>
          sms_reminders_enabled?: boolean
          sms_templates?: NonNullable<Json>
          sms_timings?: NonNullable<Json>
          social_links?: Json | null
          specialties?: string[]
          stripe_connect_account_id?: string | null
          stripe_connect_onboarding_status?: string | null
          stripe_connect_type?: string | null
          stripe_fee_bnpl_fixed_cents?: number
          stripe_fee_bnpl_pass_to_patient?: boolean
          stripe_fee_bnpl_percent?: number
          stripe_fee_card_fixed_cents?: number
          stripe_fee_card_percent?: number
          stripe_fee_pass_to_patient?: boolean
          stripe_oauth_state?: string | null
          stripe_oauth_state_expires_at?: string | null
          tagline?: string | null
          terms_html?: string | null
          terms_required?: boolean
          timeline?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          welcome_intro_html?: string | null
          whatsapp_notify_cancellation?: boolean
          whatsapp_notify_confirmation?: boolean
          whatsapp_notify_rebook?: boolean
          whatsapp_notify_reminder?: boolean
          whatsapp_reminders_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "profiles_chooser_consultation_treatment_id_fkey"
            columns: ["chooser_consultation_treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      push_dispatch_config: {
        Row: {
          id: boolean
          secret: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          secret: string
          updated_at?: string
          url: string
        }
        Update: {
          id?: boolean
          secret?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_seen_at: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_seen_at?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_seen_at?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      quiz_responses: {
        Row: {
          answers: NonNullable<Json>
          client_id: string | null
          created_at: string
          id: string
          patient_email: string | null
          patient_name: string | null
          profile_id: string
          recommended_treatment_ids: string[]
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          client_id?: string | null
          created_at?: string
          id?: string
          patient_email?: string | null
          patient_name?: string | null
          profile_id: string
          recommended_treatment_ids?: string[]
        }
        Update: {
          answers?: NonNullable<Json>
          client_id?: string | null
          created_at?: string
          id?: string
          patient_email?: string | null
          patient_name?: string | null
          profile_id?: string
          recommended_treatment_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "quiz_responses_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_responses_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_blocks: {
        Row: {
          block_date: string
          created_at: string
          end_time: string | null
          id: string
          profile_id: string
          reason: string | null
          room_id: string | null
          start_time: string | null
          units: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          block_date: string
          created_at?: string
          end_time?: string | null
          id?: string
          profile_id: string
          reason?: string | null
          room_id?: string | null
          start_time?: string | null
          units?: number | null
          updated_at?: string
        }
        Update: {
          block_date?: string
          created_at?: string
          end_time?: string | null
          id?: string
          profile_id?: string
          reason?: string | null
          room_id?: string | null
          start_time?: string | null
          units?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_blocks_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rental_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_bookings: {
        Row: {
          associate_appointment_id: string | null
          associate_profile_id: string | null
          booking_date: string
          created_at: string
          deposit_amount: number | null
          end_time: string
          hours: number
          id: string
          invoice_sent_at: string | null
          notes: string | null
          payment_mode: string
          payment_status: string
          price: number
          profile_id: string
          renter_business: string | null
          renter_email: string
          renter_name: string
          renter_phone: string | null
          room_id: string
          start_time: string
          status: string
          stripe_session_id: string | null
          unit: string
          unit_index: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          associate_appointment_id?: string | null
          associate_profile_id?: string | null
          booking_date: string
          created_at?: string
          deposit_amount?: number | null
          end_time: string
          hours?: number
          id?: string
          invoice_sent_at?: string | null
          notes?: string | null
          payment_mode?: string
          payment_status?: string
          price?: number
          profile_id: string
          renter_business?: string | null
          renter_email: string
          renter_name: string
          renter_phone?: string | null
          room_id: string
          start_time: string
          status?: string
          stripe_session_id?: string | null
          unit?: string
          unit_index?: number | null
          updated_at?: string
        }
        Update: {
          associate_appointment_id?: string | null
          associate_profile_id?: string | null
          booking_date?: string
          created_at?: string
          deposit_amount?: number | null
          end_time?: string
          hours?: number
          id?: string
          invoice_sent_at?: string | null
          notes?: string | null
          payment_mode?: string
          payment_status?: string
          price?: number
          profile_id?: string
          renter_business?: string | null
          renter_email?: string
          renter_name?: string
          renter_phone?: string | null
          room_id?: string
          start_time?: string
          status?: string
          stripe_session_id?: string | null
          unit?: string
          unit_index?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_bookings_associate_appointment_id_fkey"
            columns: ["associate_appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_bookings_associate_profile_id_fkey"
            columns: ["associate_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_bookings_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rental_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_hours: {
        Row: {
          created_at: string
          end_time: string
          id: string
          profile_id: string
          room_id: string
          start_time: string
          updated_at: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_time: string
          id?: string
          profile_id: string
          room_id: string
          start_time: string
          updated_at?: string
          weekday: number
        }
        Update: {
          created_at?: string
          end_time?: string
          id?: string
          profile_id?: string
          room_id?: string
          start_time?: string
          updated_at?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "rental_hours_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rental_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_rooms: {
        Row: {
          active: boolean
          auto_invoice: boolean
          booking_mode: string
          created_at: string
          deposit_percent: number | null
          description: string | null
          full_day_hours: number | null
          full_day_rate: number | null
          half_day_hours: number
          half_day_rate: number | null
          hourly_rate: number | null
          id: string
          image_url: string | null
          location_id: string | null
          min_hours: number
          name: string
          profile_id: string
          quantity: number
          skip_room_selection: boolean
          slot_step_minutes: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          auto_invoice?: boolean
          booking_mode?: string
          created_at?: string
          deposit_percent?: number | null
          description?: string | null
          full_day_hours?: number | null
          full_day_rate?: number | null
          half_day_hours?: number
          half_day_rate?: number | null
          hourly_rate?: number | null
          id?: string
          image_url?: string | null
          location_id?: string | null
          min_hours?: number
          name: string
          profile_id: string
          quantity?: number
          skip_room_selection?: boolean
          slot_step_minutes?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          auto_invoice?: boolean
          booking_mode?: string
          created_at?: string
          deposit_percent?: number | null
          description?: string | null
          full_day_hours?: number | null
          full_day_rate?: number | null
          half_day_hours?: number
          half_day_rate?: number | null
          hourly_rate?: number | null
          id?: string
          image_url?: string | null
          location_id?: string | null
          min_hours?: number
          name?: string
          profile_id?: string
          quantity?: number
          skip_room_selection?: boolean
          slot_step_minutes?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_rooms_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      rx_chat_messages: {
        Row: {
          attachment_mime: string | null
          attachment_path: string | null
          attachment_size: number | null
          body: string | null
          created_at: string
          duration_ms: number | null
          id: string
          kind: Database["public"]["Enums"]["rx_chat_message_kind"]
          read_by: NonNullable<Json>
          request_id: string
          sender_id: string | null
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_mime?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          body?: string | null
          created_at?: string
          duration_ms?: number | null
          id?: string
          kind?: Database["public"]["Enums"]["rx_chat_message_kind"]
          read_by?: NonNullable<Json>
          request_id: string
          sender_id?: string | null
          thread_id: string
        }
        Update: {
          attachment_mime?: string | null
          attachment_path?: string | null
          attachment_size?: number | null
          body?: string | null
          created_at?: string
          duration_ms?: number | null
          id?: string
          kind?: Database["public"]["Enums"]["rx_chat_message_kind"]
          read_by?: NonNullable<Json>
          request_id?: string
          sender_id?: string | null
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rx_chat_messages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "prescription_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rx_chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "rx_chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      rx_chat_threads: {
        Row: {
          created_at: string
          id: string
          last_message_at: string | null
          practitioner_id: string
          prescriber_id: string
          request_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          practitioner_id: string
          prescriber_id: string
          request_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          practitioner_id?: string
          prescriber_id?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rx_chat_threads_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "prescription_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      sms_blast_tests: {
        Row: {
          blast_id: string
          created_at: string
          error: string | null
          practitioner_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          blast_id: string
          created_at?: string
          error?: string | null
          practitioner_id: string
          status?: string
        }
        Update: {
          blast_id?: string
          created_at?: string
          error?: string | null
          practitioner_id?: string
          status?: string
        }
        Relationships: []
      }
      sms_blasts: {
        Row: {
          billable_texts: number
          body: string
          created_at: string
          failed_count: number
          id: string
          name: string
          paid_at: string | null
          practitioner_id: string
          recipient_count: number
          recipients: NonNullable<Json>
          segments: number
          sent_at: string | null
          sent_count: number
          status: string
          stripe_payment_intent: string | null
          stripe_session_id: string | null
          total_pence: number
          unit_price_pence: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billable_texts?: number
          body: string
          created_at?: string
          failed_count?: number
          id?: string
          name?: string
          paid_at?: string | null
          practitioner_id: string
          recipient_count?: number
          recipients?: NonNullable<Json>
          segments?: number
          sent_at?: string | null
          sent_count?: number
          status?: string
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          total_pence?: number
          unit_price_pence?: number
          updated_at?: string
        }
        Update: {
          billable_texts?: number
          body?: string
          created_at?: string
          failed_count?: number
          id?: string
          name?: string
          paid_at?: string | null
          practitioner_id?: string
          recipient_count?: number
          recipients?: NonNullable<Json>
          segments?: number
          sent_at?: string | null
          sent_count?: number
          status?: string
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          total_pence?: number
          unit_price_pence?: number
          updated_at?: string
        }
        Relationships: []
      }
      staff_members: {
        Row: {
          accepted_at: string | null
          can_manage_rota: boolean
          can_use_prescribing: boolean
          commission_percent: number
          created_at: string
          data_scope: Database["public"]["Enums"]["staff_scope"]
          deduct_product_cost: boolean
          id: string
          invite_expires_at: string | null
          invite_token: string | null
          invited_at: string
          invited_email: string | null
          last_active_at: string | null
          name: string
          payout_mode: string
          practitioner_id: string | null
          profile_id: string
          role: Database["public"]["Enums"]["staff_role"]
          status: Database["public"]["Enums"]["staff_status"]
          stripe_account_id: string | null
          stripe_account_status: string | null
          stripe_oauth_state: string | null
          stripe_oauth_state_expires_at: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          can_manage_rota?: boolean
          can_use_prescribing?: boolean
          commission_percent?: number
          created_at?: string
          data_scope?: Database["public"]["Enums"]["staff_scope"]
          deduct_product_cost?: boolean
          id?: string
          invite_expires_at?: string | null
          invite_token?: string | null
          invited_at?: string
          invited_email?: string | null
          last_active_at?: string | null
          name: string
          payout_mode?: string
          practitioner_id?: string | null
          profile_id: string
          role: Database["public"]["Enums"]["staff_role"]
          status?: Database["public"]["Enums"]["staff_status"]
          stripe_account_id?: string | null
          stripe_account_status?: string | null
          stripe_oauth_state?: string | null
          stripe_oauth_state_expires_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          can_manage_rota?: boolean
          can_use_prescribing?: boolean
          commission_percent?: number
          created_at?: string
          data_scope?: Database["public"]["Enums"]["staff_scope"]
          deduct_product_cost?: boolean
          id?: string
          invite_expires_at?: string | null
          invite_token?: string | null
          invited_at?: string
          invited_email?: string | null
          last_active_at?: string | null
          name?: string
          payout_mode?: string
          practitioner_id?: string | null
          profile_id?: string
          role?: Database["public"]["Enums"]["staff_role"]
          status?: Database["public"]["Enums"]["staff_status"]
          stripe_account_id?: string | null
          stripe_account_status?: string | null
          stripe_oauth_state?: string | null
          stripe_oauth_state_expires_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_members_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "practitioners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_members_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          active: boolean
          amount_cents: number
          created_at: string
          currency: string
          default_trial_days: number
          description: string | null
          id: string
          included_practitioners: number
          interval: string
          is_default: boolean
          kind: string
          legacy: boolean
          name: string
          stripe_price_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          amount_cents: number
          created_at?: string
          currency?: string
          default_trial_days?: number
          description?: string | null
          id?: string
          included_practitioners?: number
          interval?: string
          is_default?: boolean
          kind?: string
          legacy?: boolean
          name: string
          stripe_price_id?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          amount_cents?: number
          created_at?: string
          currency?: string
          default_trial_days?: number
          description?: string | null
          id?: string
          included_practitioners?: number
          interval?: string
          is_default?: boolean
          kind?: string
          legacy?: boolean
          name?: string
          stripe_price_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      training_bookings: {
        Row: {
          amount_paid: number | null
          appointment_date: string | null
          appointment_end: string | null
          appointment_id: string | null
          appointment_start: string | null
          course_id: string
          created_at: string
          id: string
          location_id: string | null
          notes: string | null
          payment_status: string
          prereq_confirmed: boolean
          profile_id: string
          session_id: string | null
          status: Database["public"]["Enums"]["training_booking_status"]
          stripe_payment_intent_id: string | null
          trainee_email: string
          trainee_name: string
          trainee_phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number | null
          appointment_date?: string | null
          appointment_end?: string | null
          appointment_id?: string | null
          appointment_start?: string | null
          course_id: string
          created_at?: string
          id?: string
          location_id?: string | null
          notes?: string | null
          payment_status?: string
          prereq_confirmed?: boolean
          profile_id: string
          session_id?: string | null
          status?: Database["public"]["Enums"]["training_booking_status"]
          stripe_payment_intent_id?: string | null
          trainee_email: string
          trainee_name: string
          trainee_phone?: string | null
          updated_at?: string
        }
        Update: {
          amount_paid?: number | null
          appointment_date?: string | null
          appointment_end?: string | null
          appointment_id?: string | null
          appointment_start?: string | null
          course_id?: string
          created_at?: string
          id?: string
          location_id?: string | null
          notes?: string | null
          payment_status?: string
          prereq_confirmed?: boolean
          profile_id?: string
          session_id?: string | null
          status?: Database["public"]["Enums"]["training_booking_status"]
          stripe_payment_intent_id?: string | null
          trainee_email?: string
          trainee_name?: string
          trainee_phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_bookings_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_bookings_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "training_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_bookings_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_bookings_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_bookings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "training_course_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      training_course_locations: {
        Row: {
          course_id: string
          created_at: string
          location_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          location_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          location_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_course_locations_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "training_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_course_locations_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      training_course_sessions: {
        Row: {
          course_id: string
          created_at: string
          end_time: string
          id: string
          location_id: string | null
          session_date: string
          sort_order: number
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          end_time: string
          id?: string
          location_id?: string | null
          session_date: string
          sort_order?: number
          start_time: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          end_time?: string
          id?: string
          location_id?: string | null
          session_date?: string
          sort_order?: number
          start_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_course_sessions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "training_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_course_sessions_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      training_courses: {
        Row: {
          active: boolean
          allow_split_payment: boolean
          capacity: number | null
          category: string | null
          certificate_template_url: string | null
          cover_image_url: string | null
          cpd_hours: number | null
          created_at: string
          day_count: number
          day_duration_min: number | null
          days_consecutive: boolean
          deposit_amount: number | null
          description: string | null
          duration_min: number
          handout_name: string | null
          handout_url: string | null
          id: string
          kit_list: string | null
          materials_html: string | null
          mode: Database["public"]["Enums"]["training_mode"]
          name: string
          payment_mode: Database["public"]["Enums"]["payment_mode"]
          prerequisites: string | null
          preview_token: string | null
          price: number
          profile_id: string
          require_prereq_confirm: boolean
          scheduling_mode: Database["public"]["Enums"]["training_scheduling_mode"]
          sort_order: number
          training_category_id: string | null
          updated_at: string
          visibility: Database["public"]["Enums"]["training_visibility"]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          allow_split_payment?: boolean
          capacity?: number | null
          category?: string | null
          certificate_template_url?: string | null
          cover_image_url?: string | null
          cpd_hours?: number | null
          created_at?: string
          day_count?: number
          day_duration_min?: number | null
          days_consecutive?: boolean
          deposit_amount?: number | null
          description?: string | null
          duration_min?: number
          handout_name?: string | null
          handout_url?: string | null
          id?: string
          kit_list?: string | null
          materials_html?: string | null
          mode?: Database["public"]["Enums"]["training_mode"]
          name: string
          payment_mode?: Database["public"]["Enums"]["payment_mode"]
          prerequisites?: string | null
          preview_token?: string | null
          price?: number
          profile_id: string
          require_prereq_confirm?: boolean
          scheduling_mode?: Database["public"]["Enums"]["training_scheduling_mode"]
          sort_order?: number
          training_category_id?: string | null
          updated_at?: string
          visibility?: Database["public"]["Enums"]["training_visibility"]
        }
        Update: {
          active?: boolean
          allow_split_payment?: boolean
          capacity?: number | null
          category?: string | null
          certificate_template_url?: string | null
          cover_image_url?: string | null
          cpd_hours?: number | null
          created_at?: string
          day_count?: number
          day_duration_min?: number | null
          days_consecutive?: boolean
          deposit_amount?: number | null
          description?: string | null
          duration_min?: number
          handout_name?: string | null
          handout_url?: string | null
          id?: string
          kit_list?: string | null
          materials_html?: string | null
          mode?: Database["public"]["Enums"]["training_mode"]
          name?: string
          payment_mode?: Database["public"]["Enums"]["payment_mode"]
          prerequisites?: string | null
          preview_token?: string | null
          price?: number
          profile_id?: string
          require_prereq_confirm?: boolean
          scheduling_mode?: Database["public"]["Enums"]["training_scheduling_mode"]
          sort_order?: number
          training_category_id?: string | null
          updated_at?: string
          visibility?: Database["public"]["Enums"]["training_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "training_courses_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_courses_training_category_id_fkey"
            columns: ["training_category_id"]
            isOneToOne: false
            referencedRelation: "treatment_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      training_pages: {
        Row: {
          body_heading: string | null
          body_html: string | null
          courses_heading: string | null
          created_at: string
          cta_body: string | null
          cta_button_label: string | null
          cta_heading: string | null
          cta_url: string | null
          eyebrow: string | null
          headline: string | null
          hero_image_url: string | null
          highlights: NonNullable<Json>
          id: string
          intro: string | null
          profile_id: string
          seo_description: string | null
          seo_title: string | null
          show_cta: boolean
          show_highlights: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_heading?: string | null
          body_html?: string | null
          courses_heading?: string | null
          created_at?: string
          cta_body?: string | null
          cta_button_label?: string | null
          cta_heading?: string | null
          cta_url?: string | null
          eyebrow?: string | null
          headline?: string | null
          hero_image_url?: string | null
          highlights?: NonNullable<Json>
          id?: string
          intro?: string | null
          profile_id: string
          seo_description?: string | null
          seo_title?: string | null
          show_cta?: boolean
          show_highlights?: boolean
          updated_at?: string
        }
        Update: {
          body_heading?: string | null
          body_html?: string | null
          courses_heading?: string | null
          created_at?: string
          cta_body?: string | null
          cta_button_label?: string | null
          cta_heading?: string | null
          cta_url?: string | null
          eyebrow?: string | null
          headline?: string | null
          hero_image_url?: string | null
          highlights?: NonNullable<Json>
          id?: string
          intro?: string | null
          profile_id?: string
          seo_description?: string | null
          seo_title?: string | null
          show_cta?: boolean
          show_highlights?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_pages_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_addons: {
        Row: {
          addon_id: string
          created_at: string
          discount_amount: number | null
          discount_percent: number | null
          id: string
          treatment_id: string
        }
        ComputedFields: never
        Insert: {
          addon_id: string
          created_at?: string
          discount_amount?: number | null
          discount_percent?: number | null
          id?: string
          treatment_id: string
        }
        Update: {
          addon_id?: string
          created_at?: string
          discount_amount?: number | null
          discount_percent?: number | null
          id?: string
          treatment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatment_addons_addon_id_fkey"
            columns: ["addon_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_addons_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_aftercare_templates: {
        Row: {
          created_at: string
          template_id: string
          treatment_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          template_id: string
          treatment_id: string
        }
        Update: {
          created_at?: string
          template_id?: string
          treatment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatment_aftercare_templates_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "aftercare_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_aftercare_templates_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_categories: {
        Row: {
          allowed_location_ids: string[] | null
          coming_soon_at: string | null
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_limited: boolean
          kind: string
          limited_ends_at: string | null
          limited_starts_at: string | null
          name: string
          parent_id: string | null
          profile_id: string
          rebook_reminder_days: number | null
          slug: string | null
          sort_order: number
          topup_reminder_days: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allowed_location_ids?: string[] | null
          coming_soon_at?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_limited?: boolean
          kind?: string
          limited_ends_at?: string | null
          limited_starts_at?: string | null
          name: string
          parent_id?: string | null
          profile_id: string
          rebook_reminder_days?: number | null
          slug?: string | null
          sort_order?: number
          topup_reminder_days?: number | null
          updated_at?: string
        }
        Update: {
          allowed_location_ids?: string[] | null
          coming_soon_at?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_limited?: boolean
          kind?: string
          limited_ends_at?: string | null
          limited_starts_at?: string | null
          name?: string
          parent_id?: string | null
          profile_id?: string
          rebook_reminder_days?: number | null
          slug?: string | null
          sort_order?: number
          topup_reminder_days?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatment_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "treatment_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_categories_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_consents: {
        Row: {
          consent_template_id: string
          created_at: string
          profile_id: string
          treatment_id: string
        }
        ComputedFields: never
        Insert: {
          consent_template_id: string
          created_at?: string
          profile_id: string
          treatment_id: string
        }
        Update: {
          consent_template_id?: string
          created_at?: string
          profile_id?: string
          treatment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatment_consents_consent_template_id_fkey"
            columns: ["consent_template_id"]
            isOneToOne: false
            referencedRelation: "consent_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_consents_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_consents_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_location_pricing: {
        Row: {
          available: boolean
          created_at: string
          duration_minutes: number | null
          id: string
          location_id: string
          price_cents: number | null
          treatment_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          created_at?: string
          duration_minutes?: number | null
          id?: string
          location_id: string
          price_cents?: number | null
          treatment_id: string
          updated_at?: string
        }
        Update: {
          available?: boolean
          created_at?: string
          duration_minutes?: number | null
          id?: string
          location_id?: string
          price_cents?: number | null
          treatment_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatment_location_pricing_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_location_pricing_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_medical_forms: {
        Row: {
          created_at: string
          template_id: string
          treatment_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          template_id: string
          treatment_id: string
        }
        Update: {
          created_at?: string
          template_id?: string
          treatment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatment_medical_forms_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "medical_form_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_medical_forms_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_plan_sessions: {
        Row: {
          appointment_id: string | null
          created_at: string
          downtime: string | null
          expected_results: string | null
          id: string
          interval_weeks_from_previous: number | null
          notes: string | null
          plan_id: string
          price_cents_override: number | null
          session_number: number
          session_purpose: string | null
          status: string
          suggested_date: string | null
          treatment_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          created_at?: string
          downtime?: string | null
          expected_results?: string | null
          id?: string
          interval_weeks_from_previous?: number | null
          notes?: string | null
          plan_id: string
          price_cents_override?: number | null
          session_number: number
          session_purpose?: string | null
          status?: string
          suggested_date?: string | null
          treatment_id?: string | null
          updated_at?: string
        }
        Update: {
          appointment_id?: string | null
          created_at?: string
          downtime?: string | null
          expected_results?: string | null
          id?: string
          interval_weeks_from_previous?: number | null
          notes?: string | null
          plan_id?: string
          price_cents_override?: number | null
          session_number?: number
          session_purpose?: string | null
          status?: string
          suggested_date?: string | null
          treatment_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatment_plan_sessions_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_plan_sessions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "treatment_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_plan_sessions_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_plan_template_items: {
        Row: {
          created_at: string
          id: string
          interval_weeks_from_previous: number | null
          notes: string | null
          session_number: number
          template_id: string
          treatment_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          interval_weeks_from_previous?: number | null
          notes?: string | null
          session_number: number
          template_id: string
          treatment_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          interval_weeks_from_previous?: number | null
          notes?: string | null
          session_number?: number
          template_id?: string
          treatment_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "treatment_plan_template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "treatment_plan_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_plan_template_items_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_plan_templates: {
        Row: {
          booking_mode: string
          course_price_cents: number | null
          created_at: string
          default_interval_weeks: number
          deposit_cents: number | null
          description: string | null
          id: string
          is_active: boolean
          name: string
          payment_mode: string
          profile_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_mode?: string
          course_price_cents?: number | null
          created_at?: string
          default_interval_weeks?: number
          deposit_cents?: number | null
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          payment_mode?: string
          profile_id: string
          updated_at?: string
        }
        Update: {
          booking_mode?: string
          course_price_cents?: number | null
          created_at?: string
          default_interval_weeks?: number
          deposit_cents?: number | null
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          payment_mode?: string
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatment_plan_templates_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_plans: {
        Row: {
          accepted_at: string | null
          booking_mode: string
          client_id: string
          completed_at: string | null
          consultation_id: string | null
          course_paid: boolean
          course_price_cents: number | null
          created_at: string
          decline_reason: string | null
          decline_tags: string[] | null
          declined_at: string | null
          deposit_cents: number | null
          deposit_paid: boolean
          description: string | null
          discount_cents: number | null
          discount_percent: number | null
          id: string
          name: string
          patient_token: string | null
          payment_mode: string
          profile_id: string
          sent_at: string | null
          status: string
          template_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          booking_mode?: string
          client_id: string
          completed_at?: string | null
          consultation_id?: string | null
          course_paid?: boolean
          course_price_cents?: number | null
          created_at?: string
          decline_reason?: string | null
          decline_tags?: string[] | null
          declined_at?: string | null
          deposit_cents?: number | null
          deposit_paid?: boolean
          description?: string | null
          discount_cents?: number | null
          discount_percent?: number | null
          id?: string
          name: string
          patient_token?: string | null
          payment_mode?: string
          profile_id: string
          sent_at?: string | null
          status?: string
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          booking_mode?: string
          client_id?: string
          completed_at?: string | null
          consultation_id?: string | null
          course_paid?: boolean
          course_price_cents?: number | null
          created_at?: string
          decline_reason?: string | null
          decline_tags?: string[] | null
          declined_at?: string | null
          deposit_cents?: number | null
          deposit_paid?: boolean
          description?: string | null
          discount_cents?: number | null
          discount_percent?: number | null
          id?: string
          name?: string
          patient_token?: string | null
          payment_mode?: string
          profile_id?: string
          sent_at?: string | null
          status?: string
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatment_plans_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clinic_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_plans_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_plans_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_plans_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "treatment_plan_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_products: {
        Row: {
          cost_per_treatment_cents: number
          created_at: string
          id: string
          product_id: string
          profile_id: string
          treatment_id: string
          units_per_treatment: number | null
        }
        ComputedFields: never
        Insert: {
          cost_per_treatment_cents?: number
          created_at?: string
          id?: string
          product_id: string
          profile_id: string
          treatment_id: string
          units_per_treatment?: number | null
        }
        Update: {
          cost_per_treatment_cents?: number
          created_at?: string
          id?: string
          product_id?: string
          profile_id?: string
          treatment_id?: string
          units_per_treatment?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "treatment_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_products_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_products_treatment_id_fkey"
            columns: ["treatment_id"]
            isOneToOne: false
            referencedRelation: "treatments"
            referencedColumns: ["id"]
          },
        ]
      }
      treatments: {
        Row: {
          active: boolean | null
          addon_mode: string
          aftercare_delay_hours: number
          aftercare_html: string | null
          allow_split_payment: boolean
          auto_send_aftercare: boolean
          auto_send_medical_forms: boolean
          badge: string | null
          booking_cap: number | null
          category_id: string | null
          color: string | null
          consent_form_url: string | null
          course_cta_label: string | null
          course_group: string | null
          course_groups: string[]
          course_option_label: string | null
          course_recommended: boolean
          course_unit_label: string | null
          created_at: string
          deductible_against: string[] | null
          deductible_window_days: number | null
          deposit_amount: number | null
          description: string | null
          discount_days_of_week: number[] | null
          discount_ends_at: string | null
          discount_label: string | null
          discount_percent: number | null
          discount_show_was_now: boolean
          discount_starts_at: string | null
          duration: number
          hidden_from_menu: boolean
          id: string
          is_consultation: boolean | null
          leaflet_html: string | null
          leaflet_title: string | null
          leaflet_url: string | null
          name: string
          payment_mode: Database["public"]["Enums"]["payment_mode"]
          picture_url: string | null
          prescriber_note: string | null
          prescriber_routing: string
          prescriber_user_id: string | null
          price: number
          price_mode: string
          profile_id: string
          quiz_tags: NonNullable<Json>
          rebook_reminder_days: number | null
          requires_prescriber: boolean
          service_payment_requirement: string
          session_count: number
          session_interval_days: number | null
          sort_order: number
          timing_notes: string | null
          topup_reminder_days: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          addon_mode?: string
          aftercare_delay_hours?: number
          aftercare_html?: string | null
          allow_split_payment?: boolean
          auto_send_aftercare?: boolean
          auto_send_medical_forms?: boolean
          badge?: string | null
          booking_cap?: number | null
          category_id?: string | null
          color?: string | null
          consent_form_url?: string | null
          course_cta_label?: string | null
          course_group?: string | null
          course_groups?: string[]
          course_option_label?: string | null
          course_recommended?: boolean
          course_unit_label?: string | null
          created_at?: string
          deductible_against?: string[] | null
          deductible_window_days?: number | null
          deposit_amount?: number | null
          description?: string | null
          discount_days_of_week?: number[] | null
          discount_ends_at?: string | null
          discount_label?: string | null
          discount_percent?: number | null
          discount_show_was_now?: boolean
          discount_starts_at?: string | null
          duration: number
          hidden_from_menu?: boolean
          id?: string
          is_consultation?: boolean | null
          leaflet_html?: string | null
          leaflet_title?: string | null
          leaflet_url?: string | null
          name: string
          payment_mode?: Database["public"]["Enums"]["payment_mode"]
          picture_url?: string | null
          prescriber_note?: string | null
          prescriber_routing?: string
          prescriber_user_id?: string | null
          price: number
          price_mode?: string
          profile_id: string
          quiz_tags?: NonNullable<Json>
          rebook_reminder_days?: number | null
          requires_prescriber?: boolean
          service_payment_requirement?: string
          session_count?: number
          session_interval_days?: number | null
          sort_order?: number
          timing_notes?: string | null
          topup_reminder_days?: number | null
          updated_at?: string
        }
        Update: {
          active?: boolean | null
          addon_mode?: string
          aftercare_delay_hours?: number
          aftercare_html?: string | null
          allow_split_payment?: boolean
          auto_send_aftercare?: boolean
          auto_send_medical_forms?: boolean
          badge?: string | null
          booking_cap?: number | null
          category_id?: string | null
          color?: string | null
          consent_form_url?: string | null
          course_cta_label?: string | null
          course_group?: string | null
          course_groups?: string[]
          course_option_label?: string | null
          course_recommended?: boolean
          course_unit_label?: string | null
          created_at?: string
          deductible_against?: string[] | null
          deductible_window_days?: number | null
          deposit_amount?: number | null
          description?: string | null
          discount_days_of_week?: number[] | null
          discount_ends_at?: string | null
          discount_label?: string | null
          discount_percent?: number | null
          discount_show_was_now?: boolean
          discount_starts_at?: string | null
          duration?: number
          hidden_from_menu?: boolean
          id?: string
          is_consultation?: boolean | null
          leaflet_html?: string | null
          leaflet_title?: string | null
          leaflet_url?: string | null
          name?: string
          payment_mode?: Database["public"]["Enums"]["payment_mode"]
          picture_url?: string | null
          prescriber_note?: string | null
          prescriber_routing?: string
          prescriber_user_id?: string | null
          price?: number
          price_mode?: string
          profile_id?: string
          quiz_tags?: NonNullable<Json>
          rebook_reminder_days?: number | null
          requires_prescriber?: boolean
          service_payment_requirement?: string
          session_count?: number
          session_interval_days?: number | null
          sort_order?: number
          timing_notes?: string | null
          topup_reminder_days?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "treatments_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "treatment_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatments_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_send_log: {
        Row: {
          appointment_id: string | null
          body: string | null
          created_at: string
          error: string | null
          id: string
          kind: string
          message_key: string
          profile_id: string | null
          provider_sid: string | null
          status: string
          to_phone: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          body?: string | null
          created_at?: string
          error?: string | null
          id?: string
          kind: string
          message_key: string
          profile_id?: string | null
          provider_sid?: string | null
          status?: string
          to_phone: string
        }
        Update: {
          appointment_id?: string | null
          body?: string | null
          created_at?: string
          error?: string | null
          id?: string
          kind?: string
          message_key?: string
          profile_id?: string | null
          provider_sid?: string | null
          status?: string
          to_phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_send_log_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _profile_id_for_user: { Args: { p_user_id: string }; Returns: string }
      _user_id_for_profile: { Args: { p_profile_id: string }; Returns: string }
      add_walk_in_consent_forms: {
        Args: { p_referral_id: string; p_template_ids: string[] }
        Returns: number
      }
      add_walk_in_medical_forms: {
        Args: { p_referral_id: string; p_template_ids: string[] }
        Returns: number
      }
      admin_grant_admin_by_email: { Args: { _email: string }; Returns: string }
      admin_list_admins: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          user_id: string
        }[]
      }
      admin_list_invites: {
        Args: Record<PropertyKey, never>
        Returns: {
          accepted_at: string
          created_at: string
          email: string
          id: string
        }[]
      }
      admin_list_practitioners: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          appointments_count: number
          clinic_name: string
          created_at: string
          email: string
          full_name: string
          profile_id: string
          slug: string
          treatments_count: number
          user_id: string
        }[]
      }
      admin_revoke_admin: { Args: { _user_id: string }; Returns: boolean }
      apply_health_auto_fixes: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      apply_medical_form_contact_details: {
        Args: { p_client_id: string; p_details: Json; p_profile_id: string }
        Returns: boolean
      }
      approve_prescriber_clinic_visit: {
        Args: { p_id: string }
        Returns: boolean
      }
      can_patient_view_photo: { Args: { path: string }; Returns: boolean }
      cancel_appointment_by_token: {
        Args: { p_token: string }
        Returns: boolean
      }
      claim_appointments_by_email: {
        Args: { p_email: string; p_slug: string }
        Returns: number
      }
      claim_email_slots: { Args: { p_requested: number }; Returns: number }
      claim_sms_blast_test: {
        Args: { p_blast_id: string; p_practitioner_id: string }
        Returns: boolean
      }
      close_walk_in_as_practitioner: {
        Args: { p_id: string; p_note?: string }
        Returns: boolean
      }
      create_appointment_consents: {
        Args: { p_appointment_id: string; p_template_ids: string[] }
        Returns: {
          consent_template_id: string
          token: string
        }[]
      }
      create_notification: {
        Args: {
          p_body: string
          p_emoji: string
          p_entity_id: string
          p_entity_type: string
          p_link: string
          p_profile_id: string
          p_title: string
          p_type: string
        }
        Returns: undefined
      }
      create_walk_in_referral:
        | {
            Args: {
              p_client_id?: string
              p_medical_form_template_ids?: string[]
              p_note?: string
              p_patient_dob?: string
              p_patient_email?: string
              p_patient_name: string
              p_patient_phone?: string
              p_practitioner_profile_id: string
            }
            Returns: string
          }
        | {
            Args: {
              p_client_id?: string
              p_consent_template_ids?: string[]
              p_medical_form_template_ids?: string[]
              p_note?: string
              p_patient_dob?: string
              p_patient_email?: string
              p_patient_name: string
              p_patient_phone?: string
              p_practitioner_profile_id: string
            }
            Returns: string
          }
      current_patient_client_id: {
        Args: { _profile_id: string }
        Returns: string
      }
      current_patient_email: { Args: { _profile_id: string }; Returns: string }
      decline_prescriber_clinic_visit: {
        Args: { p_id: string }
        Returns: boolean
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      discount_code_appointment_window: {
        Args: { p_code: string; p_slug: string }
        Returns: {
          appointment_ends_on: string
          appointment_starts_on: string
        }[]
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      ensure_hub_code: {
        Args: { p_display_name: string; p_kind: string }
        Returns: string
      }
      ensure_patient_referral_code: {
        Args: { p_clinic_profile_id: string; p_patient_user_id: string }
        Returns: string
      }
      ensure_practitioner_referral_code: {
        Args: { _profile_id: string }
        Returns: {
          code: string
          discount_code_id: string
        }[]
      }
      get_about_page_by_slug: { Args: { p_slug: string }; Returns: Json }
      get_appointment_by_manage_token: {
        Args: { p_token: string }
        Returns: {
          aftercare_html: string
          cancellation_rules: Json
          clinic_name: string
          deposit_policy_text: string
          end_time: string
          has_allergies: boolean
          id: string
          location_name: string
          patient_email: string
          patient_name: string
          patient_phone: string
          scheduled_date: string
          slug: string
          start_time: string
          status: string
          treatment_name: string
        }[]
      }
      get_clinic_slug_for_consent_token: {
        Args: { p_token: string }
        Returns: string
      }
      get_clinic_slug_for_form_token: {
        Args: { p_token: string }
        Returns: string
      }
      get_consent_by_token: {
        Args: { p_token: string }
        Returns: {
          appointment_id: string
          clinic_name: string
          consent_id: string
          patient_name: string
          requires_signature: boolean
          scheduled_date: string
          signature_data: string
          signature_name: string
          signed_at: string
          signed_url: string
          slug: string
          start_time: string
          status: string
          template_body: string
          template_name: string
          template_sections: Json
          template_summary: string
          treatment_name: string
        }[]
      }
      get_linked_hub_codes: {
        Args: { p_user_ids: string[] }
        Returns: {
          code: string
          display_name: string
          owner_kind: Database["public"]["Enums"]["hub_owner_kind"]
          user_id: string
        }[]
      }
      get_medical_form_by_token: {
        Args: { p_token: string }
        Returns: {
          brand_color: string
          client_contact: Json
          clinic_name: string
          form_id: string
          patient_name: string
          response: Json
          scheduled_date: string
          slug: string
          start_time: string
          status: string
          template_name: string
          template_schema: Json
          treatment_name: string
        }[]
      }
      get_my_referrals: {
        Args: { p_clinic_profile_id: string }
        Returns: {
          code: string
          created_at: string
          friend_credit_pennies: number
          id: string
          reward_credit_pennies: number
          reward_points: number
          rewarded_at: string
          status: string
        }[]
      }
      get_patient_account_profile_by_slug: {
        Args: { p_slug: string }
        Returns: {
          allow_patient_cancel: boolean
          allow_patient_reschedule: boolean
          avatar_url: string
          brand_color: string
          cancellation_rules: Json
          clinic_name: string
          contact_sms_number: string
          contact_whatsapp_number: string
          email: string
          full_name: string
          id: string
          late_cancel_mode: string
          patient_cancel_cutoff_hours: number
          patient_reschedule_cutoff_hours: number
          patient_reschedule_max: number
          phone: string
        }[]
      }
      get_plan_by_token: { Args: { _token: string }; Returns: Json }
      get_public_patient_reviews: {
        Args: { p_profile_id: string }
        Returns: {
          body: string
          created_at: string
          id: string
          rating: number
          reviewer_name: string
          title: string
        }[]
      }
      get_public_profile_by_slug: {
        Args: { p_slug: string }
        Returns: {
          about: string
          active: boolean
          address: Json
          avatar_url: string
          bio: string
          brand_color: string
          cancellation_rules: Json
          chooser_consultation_treatment_id: string
          chooser_consultation_treatment_ids: string[]
          chooser_enabled: boolean
          chooser_intro_text: string
          chooser_show_consultation: boolean
          chooser_show_know: boolean
          chooser_show_unsure: boolean
          clinic_name: string
          contact_sms_number: string
          contact_whatsapp_number: string
          created_at: string
          deposit_amount_cents: number
          deposit_percent: number
          deposit_policy_text: string
          deposit_type: string
          display_name_mode: string
          favourite_treatment_ids: string[]
          favourites_custom_title: string
          favourites_enabled: boolean
          full_name: string
          hero_url: string
          id: string
          membership_hero_subtitle: string
          membership_hero_title: string
          model_slots_position: string
          no_refund_policy_enabled: boolean
          no_refund_policy_text: string
          payment_pass_fees_to_customer: boolean
          practitioner_selection_mode: string
          qualifications: Json
          slug: string
          social_links: Json
          specialties: string[]
          tagline: string
          terms_html: string
          terms_required: boolean
          timeline: Json
          updated_at: string
          welcome_intro_html: string
        }[]
      }
      get_public_rewards_by_slug: {
        Args: { p_slug: string }
        Returns: {
          clinic_name: string
          clinic_profile_id: string
          settings: Json
          slug: string
          tiers: Json
        }[]
      }
      get_public_treatment_booking_counts: {
        Args: { p_profile_id: string }
        Returns: {
          booked_count: number
          treatment_id: string
        }[]
      }
      get_quiz_config_by_slug: {
        Args: { p_slug: string }
        Returns: {
          chooser_consultation_treatment_id: string
          profile_id: string
          quiz_enabled: boolean
          quiz_intro: string
          quiz_outro: string
        }[]
      }
      get_rota_anchor: { Args: { p_profile_id: string }; Returns: string }
      has_accepted_current_terms: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      has_clinic_role: {
        Args: {
          _profile_id: string
          _role: Database["public"]["Enums"]["staff_role"]
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      health_digest_recipients: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
        }[]
      }
      hold_bulk_marketing_emails: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      increment_package_claim: {
        Args: { p_package_id: string }
        Returns: undefined
      }
      is_active_profile: { Args: { _profile_id: string }; Returns: boolean }
      is_active_profile_path: { Args: { path: string }; Returns: boolean }
      is_clinic_client_for_user: {
        Args: { _client_id: string }
        Returns: boolean
      }
      is_clinic_member: { Args: { _profile_id: string }; Returns: boolean }
      is_clinic_owner: { Args: { _profile_id: string }; Returns: boolean }
      is_clinic_staff: { Args: { _profile_id: string }; Returns: boolean }
      is_demo_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_linked_to_practitioner_profile: {
        Args: { _profile_id: string }
        Returns: boolean
      }
      is_object_owner: { Args: { path: string }; Returns: boolean }
      is_patient_of_profile: { Args: { _profile_id: string }; Returns: boolean }
      is_practitioner_owner: {
        Args: { _practitioner_id: string }
        Returns: boolean
      }
      is_prescriber_approved: { Args: { _user_id: string }; Returns: boolean }
      is_profile_owner: { Args: { _profile_id: string }; Returns: boolean }
      is_slug_available: {
        Args: { p_exclude_id?: string; p_slug: string }
        Returns: boolean
      }
      link_patient_account: { Args: { p_slug: string }; Returns: string }
      list_clinic_visits_for_slug: {
        Args: { p_slug: string; p_treatment_ids: string[] }
        Returns: {
          end_time: string
          location_id: string
          location_name: string
          notes: string
          prescriber_name: string
          prescriber_user_id: string
          remaining_capacity: number
          start_time: string
          total_capacity: number
          treatment_id: string
          visit_date: string
          visit_id: string
        }[]
      }
      list_consents_for_client: {
        Args: { p_client_id: string }
        Returns: {
          appointment_id: string
          created_at: string
          id: string
          signature_name: string
          signed_at: string
          status: string
          template_id: string
          template_name: string
          token: string
        }[]
      }
      list_linked_practitioner_consent_forms: {
        Args: { p_practitioner_profile_id: string }
        Returns: {
          id: string
          is_system: boolean
          name: string
          summary: string
          treatment_type: string
        }[]
      }
      list_linked_practitioner_medical_forms: {
        Args: { p_practitioner_profile_id: string }
        Returns: {
          description: string
          id: string
          is_system: boolean
          name: string
        }[]
      }
      list_my_prescriber_visits: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      list_public_clinic_slugs: {
        Args: Record<PropertyKey, never>
        Returns: {
          slug: string
        }[]
      }
      lookup_active_discount_code: {
        Args: { _code: string }
        Returns: {
          amount_off_cents: number
          code: string
          currency: string
          description: string
          duration: string
          duration_in_months: number
          id: string
          percent_off: number
        }[]
      }
      marketing_queue_backlog: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      medical_form_clean_value: {
        Args: { p_target: string; p_value: string }
        Returns: string
      }
      medical_form_contact_details: {
        Args: { p_response: Json; p_schema: Json }
        Returns: Json
      }
      medical_form_parse_dob: { Args: { p_value: string }; Returns: string }
      medical_form_profile_field: { Args: { p_label: string }; Returns: string }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      my_clinic_profile_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      patient_cancel_appointment:
        | { Args: { p_appointment_id: string }; Returns: Json }
        | {
            Args: { p_appointment_id: string; p_confirm_late?: boolean }
            Returns: Json
          }
      patient_request_erasure: { Args: { p_slug: string }; Returns: Json }
      patient_reschedule_appointment: {
        Args: {
          p_appointment_id: string
          p_date: string
          p_end: string
          p_start: string
        }
        Returns: Json
      }
      patient_update_own_client: {
        Args: {
          p_address_line1?: string
          p_address_line2?: string
          p_county?: string
          p_dob?: string
          p_email?: string
          p_emergency_contact_name?: string
          p_emergency_contact_phone?: string
          p_full_name?: string
          p_gender?: string
          p_gp_address?: string
          p_gp_name?: string
          p_phone?: string
          p_postcode?: string
          p_preferred_contact?: string
          p_slug: string
        }
        Returns: string
      }
      practitioner_billing_status: {
        Args: { _profile_id: string }
        Returns: {
          days_left: number
          deadline: string
          has_access: boolean
          state: string
        }[]
      }
      practitioner_has_platform_access: {
        Args: { _profile_id: string }
        Returns: boolean
      }
      prescriber_get_referral_full: {
        Args: { p_referral_id: string }
        Returns: Json
      }
      public_booking_payment_access: {
        Args: { _profile_id: string }
        Returns: boolean
      }
      purge_expired_limited_categories: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      qualify_practitioner_referral: {
        Args: { _referred_profile_id: string }
        Returns: boolean
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      record_appointment_payment: {
        Args: {
          p_amount_cents: number
          p_appointment_id: string
          p_payment_intent: string
          p_payment_method?: string
        }
        Returns: boolean
      }
      record_platform_terms_acceptance: {
        Args: {
          p_context?: string
          p_ip_hash?: string
          p_terms_id: string
          p_user_agent?: string
        }
        Returns: string
      }
      record_practitioner_referral: {
        Args: { _discount_code_id: string; _referred_profile_id: string }
        Returns: boolean
      }
      release_held_emails: { Args: Record<PropertyKey, never>; Returns: number }
      resolve_hub_code: {
        Args: { p_code: string }
        Returns: {
          display_name: string
          owner_kind: string
          user_id: string
        }[]
      }
      resolve_referral_code: {
        Args: { _code: string }
        Returns: {
          clinic_name: string
          enabled: boolean
          friend_credit_pennies: number
          full_name: string
          headline: string
          slug: string
        }[]
      }
      respond_to_plan_by_token: {
        Args: {
          _accept: boolean
          _reason?: string
          _tags?: string[]
          _token: string
        }
        Returns: Json
      }
      retry_dlq_emails: { Args: Record<PropertyKey, never>; Returns: number }
      run_health_checks: { Args: Record<PropertyKey, never>; Returns: number }
      save_walk_in_medical_form_response: {
        Args: { p_form_id: string; p_referral_id: string; p_response: Json }
        Returns: boolean
      }
      send_consent_to_client: {
        Args: { p_client_id: string; p_template_id: string }
        Returns: {
          id: string
          token: string
        }[]
      }
      send_medical_form_to_client: {
        Args: {
          p_client_id: string
          p_email: string
          p_phone: string
          p_template_id: string
        }
        Returns: {
          id: string
          token: string
        }[]
      }
      send_walk_in_to_practitioner: { Args: { p_id: string }; Returns: boolean }
      submit_consent: {
        Args: {
          p_signature_data: string
          p_signature_name: string
          p_token: string
        }
        Returns: boolean
      }
      submit_medical_form: {
        Args: { p_response: Json; p_token: string }
        Returns: boolean
      }
      treating_staff_count: { Args: { _profile_id: string }; Returns: number }
      validate_discount_code:
        | {
            Args: { p_code: string; p_slug: string; p_treatment_ids: string[] }
            Returns: {
              amount: number
              applies_to_treatment_ids: string[]
              code: string
              id: string
              kind: string
              label: string
            }[]
          }
        | {
            Args: {
              p_appointment_date: string
              p_code: string
              p_slug: string
              p_treatment_ids: string[]
            }
            Returns: {
              amount: number
              applies_to_treatment_ids: string[]
              code: string
              id: string
              kind: string
              label: string
            }[]
          }
      verify_cron_secret: { Args: { p_secret: string }; Returns: boolean }
    }
    Enums: {
      app_role: "practitioner" | "admin" | "prescriber"
      appointment_status:
        | "pending"
        | "confirmed"
        | "cancelled"
        | "completed"
        | "no_show"
      hub_link_status: "pending" | "accepted" | "declined" | "cancelled"
      hub_owner_kind: "practitioner" | "prescriber"
      payment_mode: "full" | "deposit" | "pay_in_clinic"
      payment_status: "pending" | "paid" | "refunded" | "failed"
      prescriber_status: "pending" | "approved" | "rejected" | "more_info"
      rx_chat_message_kind: "text" | "image" | "pdf" | "voice" | "system"
      rx_event_kind:
        | "created"
        | "viewed"
        | "commented"
        | "approved"
        | "declined"
        | "info_requested"
        | "info_provided"
        | "message_sent"
        | "attachment_added"
        | "prescription_issued"
        | "withdrawn"
        | "status_changed"
      rx_request_status:
        | "pending"
        | "awaiting_info"
        | "approved"
        | "declined"
        | "withdrawn"
      staff_role: "admin" | "practitioner" | "receptionist" | "viewer"
      staff_scope: "clinic" | "own"
      staff_status: "invited" | "active" | "disabled"
      training_booking_status:
        | "pending"
        | "confirmed"
        | "cancelled"
        | "completed"
      training_mode: "one_to_one" | "group" | "multi_day"
      training_scheduling_mode: "fixed" | "availability"
      training_visibility: "live" | "hidden" | "preview_link" | "coming_soon"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["practitioner", "admin", "prescriber"],
      appointment_status: [
        "pending",
        "confirmed",
        "cancelled",
        "completed",
        "no_show",
      ],
      hub_link_status: ["pending", "accepted", "declined", "cancelled"],
      hub_owner_kind: ["practitioner", "prescriber"],
      payment_mode: ["full", "deposit", "pay_in_clinic"],
      payment_status: ["pending", "paid", "refunded", "failed"],
      prescriber_status: ["pending", "approved", "rejected", "more_info"],
      rx_chat_message_kind: ["text", "image", "pdf", "voice", "system"],
      rx_event_kind: [
        "created",
        "viewed",
        "commented",
        "approved",
        "declined",
        "info_requested",
        "info_provided",
        "message_sent",
        "attachment_added",
        "prescription_issued",
        "withdrawn",
        "status_changed",
      ],
      rx_request_status: [
        "pending",
        "awaiting_info",
        "approved",
        "declined",
        "withdrawn",
      ],
      staff_role: ["admin", "practitioner", "receptionist", "viewer"],
      staff_scope: ["clinic", "own"],
      staff_status: ["invited", "active", "disabled"],
      training_booking_status: [
        "pending",
        "confirmed",
        "cancelled",
        "completed",
      ],
      training_mode: ["one_to_one", "group", "multi_day"],
      training_scheduling_mode: ["fixed", "availability"],
      training_visibility: ["live", "hidden", "preview_link", "coming_soon"],
    },
  },
} as const
