/**
 * Supabase public schema types (worker + shared core).
 * Regenerate from CLI when schema stabilizes: `supabase gen types typescript`
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      organizations: {
        Row: {
          id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organizations"]["Insert"]>;
      };
      profiles: {
        Row: {
          id: string;
          organization_id: string;
          full_name: string | null;
          email: string | null;
          role: string;
          team_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          organization_id: string;
          full_name?: string | null;
          email?: string | null;
          role: string;
          team_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
      };
      clients: {
        Row: {
          id: string;
          organization_id: string;
          full_name: string;
          ndis_number: string | null;
          address: string | null;
          suburb: string | null;
          latitude: number | null;
          longitude: number | null;
          gps_radius_metres: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          full_name: string;
          ndis_number?: string | null;
          address?: string | null;
          suburb?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          gps_radius_metres?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["clients"]["Insert"]>;
      };
      shifts: {
        Row: {
          id: string;
          organization_id: string;
          client_id: string;
          worker_id: string | null;
          start_at: string;
          end_at: string;
          status: string;
          shift_type: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          client_id: string;
          worker_id?: string | null;
          start_at: string;
          end_at: string;
          status?: string;
          shift_type?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["shifts"]["Insert"]>;
      };
      shift_clock_events: {
        Row: {
          id: string;
          organization_id: string;
          shift_id: string;
          worker_id: string;
          event_type: "clock_in" | "clock_out";
          occurred_at: string;
          latitude: number | null;
          longitude: number | null;
          distance_metres: number | null;
          within_radius: boolean | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string;
          shift_id: string;
          worker_id: string;
          event_type: "clock_in" | "clock_out";
          occurred_at?: string;
          latitude?: number | null;
          longitude?: number | null;
          distance_metres?: number | null;
          within_radius?: boolean | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["shift_clock_events"]["Insert"]>;
      };
      shift_compliance_logs: {
        Row: {
          id: string;
          organization_id: string;
          shift_id: string;
          worker_id: string;
          activities: string[];
          notes: string | null;
          ai_summary: string | null;
          checklist: Json;
          submitted_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string;
          shift_id: string;
          worker_id: string;
          activities?: string[];
          notes?: string | null;
          ai_summary?: string | null;
          checklist?: Json;
          submitted_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["shift_compliance_logs"]["Insert"]>;
      };
      incidents: {
        Row: {
          id: string;
          organization_id: string;
          shift_id: string | null;
          client_id: string | null;
          reported_by_worker_id: string;
          incident_type: string;
          severity: string;
          description: string;
          status: string;
          coordinator_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string;
          shift_id?: string | null;
          client_id?: string | null;
          reported_by_worker_id: string;
          incident_type: string;
          severity: string;
          description: string;
          status?: string;
          coordinator_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["incidents"]["Insert"]>;
      };
      worker_alerts: {
        Row: {
          id: string;
          organization_id: string;
          worker_id: string;
          title: string;
          body: string | null;
          severity: string;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          worker_id: string;
          title: string;
          body?: string | null;
          severity?: string;
          read_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["worker_alerts"]["Insert"]>;
      };
      staffing_alerts: {
        Row: {
          id: string;
          organization_id: string;
          shift_id: string | null;
          client_id: string | null;
          worker_id: string | null;
          alert_type: string;
          severity: string;
          state: string;
          details: Json;
          created_at: string;
          resolved_at: string | null;
        };
        Insert: Record<string, unknown>;
        Update: Record<string, unknown>;
      };
      manager_actions: {
        Row: {
          id: string;
          organization_id: string;
          manager_user_id: string;
          action_type: string;
          action_payload: Json;
          status: string;
          approval_required: boolean;
          approved_by_user_id: string | null;
          approved_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          manager_user_id: string;
          action_type: string;
          action_payload?: Json;
          status?: string;
          approval_required?: boolean;
          approved_by_user_id?: string | null;
          approved_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["manager_actions"]["Insert"]>;
      };
    };
  };
};
