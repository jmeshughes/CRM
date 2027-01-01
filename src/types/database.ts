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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      booking_pages: {
        Row: {
          organisation_id: string
          user_id: string
          token: string
          title: string
          intro: string
          days: number[]
          opens: string
          closes: string
          minutes: number
          active: boolean
        }
        Insert: {
          organisation_id: string
          user_id?: string
          token?: string
          title?: string
          intro?: string
          days?: number[]
          opens?: string
          closes?: string
          minutes?: number
          active?: boolean
        }
        Update: {
          organisation_id?: string
          user_id?: string
          token?: string
          title?: string
          intro?: string
          days?: number[]
          opens?: string
          closes?: string
          minutes?: number
          active?: boolean
        }
        Relationships: []
      }
      quotes: {
        Row: {
          organisation_id: string
          id: string
          opportunity_id: string
          number: number
          token: string
          title: string
          items: Json
          vat_rate: number
          note: string
          expires: string | null
          subtotal: number
          total: number
          status: string
          opened_at: string | null
          responded_at: string | null
          responded_by: string | null
          created_by: string
          created_at: string
        }
        Insert: {
          organisation_id: string
          id?: string
          opportunity_id: string
          number?: number
          token?: string
          title: string
          items: Json
          vat_rate?: number
          note?: string
          expires?: string | null
          subtotal?: number
          total?: number
          status?: string
          opened_at?: string | null
          responded_at?: string | null
          responded_by?: string | null
          created_by?: string
          created_at?: string
        }
        Update: {
          organisation_id?: string
          id?: string
          opportunity_id?: string
          number?: number
          token?: string
          title?: string
          items?: Json
          vat_rate?: number
          note?: string
          expires?: string | null
          subtotal?: number
          total?: number
          status?: string
          opened_at?: string | null
          responded_at?: string | null
          responded_by?: string | null
          created_by?: string
          created_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          organisation_id: string
          id: string
          name: string
          price: number
          created_at: string
        }
        Insert: {
          organisation_id: string
          id?: string
          name: string
          price: number
          created_at?: string
        }
        Update: {
          organisation_id?: string
          id?: string
          name?: string
          price?: number
          created_at?: string
        }
        Relationships: []
      }
      lead_playbooks: {
        Row: {
          organisation_id: string
          opportunity_id: string
          playbook_id: string
          step: number
          started_at: string
        }
        Insert: {
          organisation_id: string
          opportunity_id: string
          playbook_id: string
          step?: number
          started_at?: string
        }
        Update: {
          organisation_id?: string
          opportunity_id?: string
          playbook_id?: string
          step?: number
          started_at?: string
        }
        Relationships: []
      }
      playbooks: {
        Row: {
          organisation_id: string
          id: string
          emoji: string
          name: string
          steps: Json
          created_by: string
          created_at: string
        }
        Insert: {
          organisation_id: string
          id?: string
          emoji?: string
          name: string
          steps: Json
          created_by?: string
          created_at?: string
        }
        Update: {
          organisation_id?: string
          id?: string
          emoji?: string
          name?: string
          steps?: Json
          created_by?: string
          created_at?: string
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          use_when: string
          stage_id: string | null
          organisation_id: string
          id: string
          emoji: string
          name: string
          subject: string
          body: string
          created_by: string
          created_at: string
        }
        Insert: {
          use_when?: string
          stage_id?: string | null
          organisation_id: string
          id?: string
          emoji?: string
          name: string
          subject?: string
          body: string
          created_by?: string
          created_at?: string
        }
        Update: {
          use_when?: string
          stage_id?: string | null
          organisation_id?: string
          id?: string
          emoji?: string
          name?: string
          subject?: string
          body?: string
          created_by?: string
          created_at?: string
        }
        Relationships: []
      }
      activities: {
        Row: {
          actor_id: string | null
          body: string
          created_at: string
          id: number
          opportunity_id: string
          organisation_id: string
          outcome: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          body: string
          created_at?: string
          id?: never
          opportunity_id: string
          organisation_id: string
          outcome?: string | null
          type: string
        }
        Update: {
          actor_id?: string | null
          body?: string
          created_at?: string
          id?: never
          opportunity_id?: string
          organisation_id?: string
          outcome?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_organisation_id_opportunity_id_fkey"
            columns: ["organisation_id", "opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["organisation_id", "id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: number
          organisation_id: string
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          organisation_id: string
          target_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          organisation_id?: string
          target_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      cheers: {
        Row: {
          activity_id: number
          created_at: string
          organisation_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_id: number
          created_at?: string
          organisation_id: string
          user_id: string
        }
        Update: {
          activity_id?: number
          created_at?: string
          organisation_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cheers_organisation_id_activity_id_fkey"
            columns: ["organisation_id", "activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "cheers_organisation_id_user_id_fkey"
            columns: ["organisation_id", "user_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organisation_id", "user_id"]
          },
        ]
      }
      companies: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          organisation_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          organisation_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          organisation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "companies_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          company_id: string | null
          created_at: string
          created_by: string | null
          email: string | null
          first_name: string
          id: string
          last_name: string
          organisation_id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          first_name: string
          id?: string
          last_name?: string
          organisation_id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          first_name?: string
          id?: string
          last_name?: string
          organisation_id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_organisation_id_company_id_fkey"
            columns: ["organisation_id", "company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "contacts_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string
          id: string
          name: string
          opportunity_id: string
          organisation_id: string
          path: string
          size: number
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          opportunity_id: string
          organisation_id: string
          path: string
          size: number
          uploaded_by?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          opportunity_id?: string
          organisation_id?: string
          path?: string
          size?: number
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_organisation_id_opportunity_id_fkey"
            columns: ["organisation_id", "opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["organisation_id", "id"]
          },
        ]
      }
      form_links: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string | null
          form_id: string
          id: string
          opportunity_id: string | null
          organisation_id: string
          revoked_at: string | null
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          expires_at?: string | null
          form_id: string
          id?: string
          opportunity_id?: string | null
          organisation_id: string
          revoked_at?: string | null
          token?: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string | null
          form_id?: string
          id?: string
          opportunity_id?: string | null
          organisation_id?: string
          revoked_at?: string | null
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "form_links_organisation_id_created_by_fkey"
            columns: ["organisation_id", "created_by"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organisation_id", "user_id"]
          },
          {
            foreignKeyName: "form_links_organisation_id_form_id_fkey"
            columns: ["organisation_id", "form_id"]
            isOneToOne: false
            referencedRelation: "forms"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "form_links_organisation_id_opportunity_id_fkey"
            columns: ["organisation_id", "opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["organisation_id", "id"]
          },
        ]
      }
      form_submissions: {
        Row: {
          answers: NonNullable<Json>
          consent: string
          created_at: string
          form_id: string
          id: string
          link_id: string
          opportunity_id: string
          organisation_id: string
        }
        ComputedFields: never
        Insert: {
          answers: NonNullable<Json>
          consent: string
          created_at?: string
          form_id: string
          id?: string
          link_id: string
          opportunity_id: string
          organisation_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          consent?: string
          created_at?: string
          form_id?: string
          id?: string
          link_id?: string
          opportunity_id?: string
          organisation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "form_submissions_organisation_id_form_id_fkey"
            columns: ["organisation_id", "form_id"]
            isOneToOne: false
            referencedRelation: "forms"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "form_submissions_organisation_id_link_id_fkey"
            columns: ["organisation_id", "link_id"]
            isOneToOne: false
            referencedRelation: "form_links"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "form_submissions_organisation_id_opportunity_id_fkey"
            columns: ["organisation_id", "opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["organisation_id", "id"]
          },
        ]
      }
      forms: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          fields: NonNullable<Json>
          id: string
          intro: string
          name: string
          organisation_id: string
          privacy_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          fields?: NonNullable<Json>
          id?: string
          intro?: string
          name: string
          organisation_id: string
          privacy_url?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          fields?: NonNullable<Json>
          id?: string
          intro?: string
          name?: string
          organisation_id?: string
          privacy_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forms_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          organisation_id: string
          revoked_at: string | null
          role_key: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          organisation_id: string
          revoked_at?: string | null
          role_key: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          organisation_id?: string
          revoked_at?: string | null
          role_key?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_organisation_id_invited_by_fkey"
            columns: ["organisation_id", "invited_by"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organisation_id", "user_id"]
          },
          {
            foreignKeyName: "invitations_role_key_fkey"
            columns: ["role_key"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["key"]
          },
        ]
      }
      memberships: {
        Row: {
          created_at: string
          organisation_id: string
          role_key: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          organisation_id: string
          role_key: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          organisation_id?: string
          role_key?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_role_key_fkey"
            columns: ["role_key"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          lost_reason: string | null
          merged_into: string | null
          archived_at: string | null
          closed_at: string | null
          company_id: string | null
          contact_id: string
          created_at: string
          created_by: string | null
          follow_up_method: string | null
          id: string
          last_contact_at: string | null
          last_contact_type: string | null
          next_follow_up: string | null
          next_follow_up_time: string | null
          organisation_id: string
          owner_id: string | null
          pipeline_id: string
          priority: string
          reference: number
          source: string
          stage_id: string
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          lost_reason?: string | null
          merged_into?: string | null
          archived_at?: string | null
          closed_at?: string | null
          company_id?: string | null
          contact_id: string
          created_at?: string
          created_by?: string | null
          follow_up_method?: string | null
          id?: string
          last_contact_at?: string | null
          last_contact_type?: string | null
          next_follow_up?: string | null
          next_follow_up_time?: string | null
          organisation_id: string
          owner_id?: string | null
          pipeline_id: string
          priority?: string
          reference: number
          source?: string
          stage_id: string
          updated_at?: string
          value?: number
        }
        Update: {
          lost_reason?: string | null
          merged_into?: string | null
          archived_at?: string | null
          closed_at?: string | null
          company_id?: string | null
          contact_id?: string
          created_at?: string
          created_by?: string | null
          follow_up_method?: string | null
          id?: string
          last_contact_at?: string | null
          last_contact_type?: string | null
          next_follow_up?: string | null
          next_follow_up_time?: string | null
          organisation_id?: string
          owner_id?: string | null
          pipeline_id?: string
          priority?: string
          reference?: number
          source?: string
          stage_id?: string
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_organisation_id_company_id_fkey"
            columns: ["organisation_id", "company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "opportunities_organisation_id_contact_id_fkey"
            columns: ["organisation_id", "contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "opportunities_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_organisation_id_owner_id_fkey"
            columns: ["organisation_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organisation_id", "user_id"]
          },
          {
            foreignKeyName: "opportunities_organisation_id_pipeline_id_stage_id_fkey"
            columns: ["organisation_id", "pipeline_id", "stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["organisation_id", "pipeline_id", "id"]
          },
        ]
      }
      organisations: {
        Row: {
          archived_at: string | null
          created_at: string
          currency: string
          id: string
          name: string
          next_lead_number: number
          require_mfa: boolean
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          currency?: string
          id?: string
          name: string
          next_lead_number?: number
          require_mfa?: boolean
          timezone?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          currency?: string
          id?: string
          name?: string
          next_lead_number?: number
          require_mfa?: boolean
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      permissions: {
        Row: {
          key: string
        }
        ComputedFields: never
        Insert: {
          key: string
        }
        Update: {
          key?: string
        }
        Relationships: []
      }
      pipeline_stages: {
        Row: {
          emoji: string
          colour: string
          id: string
          kind: string
          name: string
          organisation_id: string
          pipeline_id: string
          position: number
          probability: number
        }
        ComputedFields: never
        Insert: {
          emoji?: string
          colour?: string
          id?: string
          kind?: string
          name: string
          organisation_id: string
          pipeline_id: string
          position: number
          probability: number
        }
        Update: {
          emoji?: string
          colour?: string
          id?: string
          kind?: string
          name?: string
          organisation_id?: string
          pipeline_id?: string
          position?: number
          probability?: number
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_stages_organisation_id_pipeline_id_fkey"
            columns: ["organisation_id", "pipeline_id"]
            isOneToOne: false
            referencedRelation: "pipelines"
            referencedColumns: ["organisation_id", "id"]
          },
        ]
      }
      pipelines: {
        Row: {
          created_at: string
          id: string
          name: string
          organisation_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          organisation_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          organisation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipelines_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          permission_key: string
          role_key: string
        }
        ComputedFields: never
        Insert: {
          permission_key: string
          role_key: string
        }
        Update: {
          permission_key?: string
          role_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "role_permissions_role_key_fkey"
            columns: ["role_key"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["key"]
          },
        ]
      }
      roles: {
        Row: {
          key: string
          name: string
          rank: number
        }
        ComputedFields: never
        Insert: {
          key: string
          name: string
          rank: number
        }
        Update: {
          key?: string
          name?: string
          rank?: number
        }
        Relationships: []
      }
      tasks: {
        Row: {
          assignee_id: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          due_date: string | null
          id: string
          opportunity_id: string | null
          organisation_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          opportunity_id?: string | null
          organisation_id: string
          title: string
        }
        Update: {
          assignee_id?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          due_date?: string | null
          id?: string
          opportunity_id?: string | null
          organisation_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_organisation_id_assignee_id_fkey"
            columns: ["organisation_id", "assignee_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["organisation_id", "user_id"]
          },
          {
            foreignKeyName: "tasks_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_organisation_id_opportunity_id_fkey"
            columns: ["organisation_id", "opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["organisation_id", "id"]
          },
        ]
      }
      challenges: {
        Row: {
          created_at: string
          created_by: string
          ends: string
          goal: number
          id: string
          metric: string
          organisation_id: string
          prize: string
          starts: string
          title: string
        }
        Insert: {
          created_at?: string
          created_by?: string
          ends: string
          goal: number
          id?: string
          metric: string
          organisation_id: string
          prize?: string
          starts: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string
          ends?: string
          goal?: number
          id?: string
          metric?: string
          organisation_id?: string
          prize?: string
          starts?: string
          title?: string
        }
        Relationships: []
      }
      duels: {
        Row: {
          challenger: string
          created_at: string
          day: string
          id: string
          opponent: string
          organisation_id: string
        }
        Insert: {
          challenger: string
          created_at?: string
          day: string
          id?: string
          opponent: string
          organisation_id: string
        }
        Update: {
          challenger?: string
          created_at?: string
          day?: string
          id?: string
          opponent?: string
          organisation_id?: string
        }
        Relationships: []
      }
      targets: {
        Row: {
          amount: number
          organisation_id: string
          user_id: string
        }
        Insert: {
          amount: number
          organisation_id: string
          user_id?: string
        }
        Update: {
          amount?: number
          organisation_id?: string
          user_id?: string
        }
        Relationships: []
      }
      win_comments: {
        Row: {
          activity_id: number
          body: string
          created_at: string
          id: number
          organisation_id: string
          user_id: string
        }
        Insert: {
          activity_id: number
          body: string
          created_at?: string
          id?: number
          organisation_id: string
          user_id: string
        }
        Update: {
          activity_id?: number
          body?: string
          created_at?: string
          id?: number
          organisation_id?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      book_slot: { Args: { p_token: string; p_day: string; p_at: string; p_first: string; p_last: string; p_email: string; p_phone: string; p_note: string; p_consent: boolean; p_trap?: string }; Returns: undefined }
      get_booking: { Args: { p_token: string }; Returns: Json }
      respond_quote: { Args: { p_token: string; p_accept: boolean; p_name: string; p_total: number }; Returns: undefined }
      get_quote: { Args: { p_token: string }; Returns: Json }
      stop_playbook: { Args: { p_lead: string }; Returns: undefined }
      start_playbook: { Args: { p_lead: string; p_playbook: string }; Returns: undefined }
      delete_stage: { Args: { p_id: string; p_move_to: string }; Returns: undefined }
      reorder_stages: { Args: { p_org: string; p_ids: string[] }; Returns: undefined }
      save_stage: { Args: { p_org: string; p_id: string; p_name: string; p_probability: number; p_emoji: string; p_colour: string }; Returns: undefined }
      merge_leads: { Args: { p_keep: string; p_drop: string }; Returns: undefined }
      update_contact: { Args: { p_lead: string; p_first: string; p_last: string; p_email: string; p_phone: string; p_company: string }; Returns: undefined }
      accept_invitation: { Args: { p_token: string }; Returns: string }
      create_invitation: {
        Args: { p_email: string; p_org: string; p_role: string }
        Returns: string
      }
      create_lead: {
        Args: {
          p_company: string
          p_email: string
          p_first: string
          p_last: string
          p_org: string
          p_owner: string
          p_phone: string
          p_source: string
          p_value: number
        }
        Returns: string
      }
      create_organisation: { Args: { p_name: string }; Returns: string }
      get_form: { Args: { p_token: string }; Returns: Json }
      leaderboard: {
        Args: { p_org: string }
        Returns: {
          active_days: string[]
          conversations: number
          first_reply_seconds: number
          moved: number
          name: string
          points: number
          user_id: string
        }[]
      }
      log_outcome: {
        Args: {
          p_channel: string
          p_follow_up: string
          p_lead: string
          p_method: string
          p_move: string
          p_note: string
          p_outcome: string
          p_time?: string
        }
        Returns: undefined
      }
      revoke_invitation: { Args: { p_id: string }; Returns: undefined }
      set_require_mfa: {
        Args: { p_org: string; p_required: boolean }
        Returns: undefined
      }
      submit_form: {
        Args: {
          p_answers: Json
          p_consent: boolean
          p_token: string
          p_trap?: string
        }
        Returns: undefined
      }
      add_comment: { Args: { p_activity: number; p_body: string }; Returns: undefined }
      challenge_progress: {
        Args: { p_org: string }
        Returns: { done: number; ends: string; goal: number; id: string; metric: string; prize: string; starts: string; title: string }[]
      }
      duels_today: { Args: { p_org: string }; Returns: { i_started: boolean; id: string; mine: number; theirs: number; them_name: string }[] }
      my_points: { Args: { p_org: string }; Returns: number }
      start_duel: { Args: { p_opponent: string; p_org: string }; Returns: undefined }
      team_wins: {
        Args: { p_org: string }
        Returns: { activity_id: number; comments: Json; created_at: string; outcome: string; reactions: Json; value: number; who: string }[]
      }
      toggle_cheer: { Args: { p_activity: number; p_emoji?: string }; Returns: undefined }
      update_member: {
        Args: {
          p_org: string
          p_role: string
          p_status: string
          p_user: string
        }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const

