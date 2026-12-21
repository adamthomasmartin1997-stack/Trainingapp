
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "exercise_aliases": {
                  Row: {
                    "alias": string,"exercise_id": string,"id": string,"owner_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alias": string,"exercise_id": string,"id"?: string,"owner_id"?: string | null
                  }
                  Update: {
                    "alias"?: string,"exercise_id"?: string,"id"?: string,"owner_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "exercise_aliases_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    }
                  ]
                },"exercise_muscles": {
                  Row: {
                    "exercise_id": string,"muscle_group_id": string,"owner_id": string | null,"role": Database["public"]['Enums']["muscle_role"]
                  }
                  ComputedFields: never
                  Insert: {
                    "exercise_id": string,"muscle_group_id": string,"owner_id"?: string | null,"role": Database["public"]['Enums']["muscle_role"]
                  }
                  Update: {
                    "exercise_id"?: string,"muscle_group_id"?: string,"owner_id"?: string | null,"role"?: Database["public"]['Enums']["muscle_role"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "exercise_muscles_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exercise_muscles_exercise_id_owner_id_fkey"
      columns: ["exercise_id","owner_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id","owner_id"]
    },{
      foreignKeyName: "exercise_muscles_muscle_group_id_fkey"
      columns: ["muscle_group_id"]
isOneToOne: false
      referencedRelation: "muscle_groups"
      referencedColumns: ["id"]
    }
                  ]
                },"exercises": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"default_increment_kg": number | null,"equipment": Database["public"]['Enums']["equipment"],"id": string,"load_type": Database["public"]['Enums']["load_type"],"measure": Database["public"]['Enums']["measure"],"name": string,"notes": string | null,"owner_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"default_increment_kg"?: number | null,"equipment": Database["public"]['Enums']["equipment"],"id"?: string,"load_type": Database["public"]['Enums']["load_type"],"measure"?: Database["public"]['Enums']["measure"],"name": string,"notes"?: string | null,"owner_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"default_increment_kg"?: number | null,"equipment"?: Database["public"]['Enums']["equipment"],"id"?: string,"load_type"?: Database["public"]['Enums']["load_type"],"measure"?: Database["public"]['Enums']["measure"],"name"?: string,"notes"?: string | null,"owner_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"muscle_groups": {
                  Row: {
                    "id": string,"name": string,"region": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"name": string,"region": string,"sort": number
                  }
                  Update: {
                    "id"?: string,"name"?: string,"region"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"plan_day_exercises": {
                  Row: {
                    "exercise_id": string,"id": string,"notes": string | null,"owner_id": string,"plan_day_id": string,"position": number,"progression_rule_id": string | null,"rep_max": number | null,"rep_min": number | null,"target_rpe": number | null,"target_sets": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "exercise_id": string,"id"?: string,"notes"?: string | null,"owner_id"?: string,"plan_day_id": string,"position": number,"progression_rule_id"?: string | null,"rep_max"?: number | null,"rep_min"?: number | null,"target_rpe"?: number | null,"target_sets"?: number | null
                  }
                  Update: {
                    "exercise_id"?: string,"id"?: string,"notes"?: string | null,"owner_id"?: string,"plan_day_id"?: string,"position"?: number,"progression_rule_id"?: string | null,"rep_max"?: number | null,"rep_min"?: number | null,"target_rpe"?: number | null,"target_sets"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_day_exercises_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_day_exercises_plan_day_id_owner_id_fkey"
      columns: ["plan_day_id","owner_id"]
isOneToOne: false
      referencedRelation: "plan_days"
      referencedColumns: ["id","owner_id"]
    },{
      foreignKeyName: "plan_day_exercises_progression_rule_id_fkey"
      columns: ["progression_rule_id"]
isOneToOne: false
      referencedRelation: "progression_rules"
      referencedColumns: ["id"]
    }
                  ]
                },"plan_day_runs": {
                  Row: {
                    "description": string | null,"id": string,"owner_id": string,"plan_day_id": string,"position": number,"run_type": Database["public"]['Enums']["run_type"],"target_distance_m": number | null,"target_duration_s": number | null,"target_pace_s_per_km": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string | null,"id"?: string,"owner_id"?: string,"plan_day_id": string,"position"?: number,"run_type": Database["public"]['Enums']["run_type"],"target_distance_m"?: number | null,"target_duration_s"?: number | null,"target_pace_s_per_km"?: number | null
                  }
                  Update: {
                    "description"?: string | null,"id"?: string,"owner_id"?: string,"plan_day_id"?: string,"position"?: number,"run_type"?: Database["public"]['Enums']["run_type"],"target_distance_m"?: number | null,"target_duration_s"?: number | null,"target_pace_s_per_km"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_day_runs_plan_day_id_owner_id_fkey"
      columns: ["plan_day_id","owner_id"]
isOneToOne: false
      referencedRelation: "plan_days"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                },"plan_days": {
                  Row: {
                    "day_order": number,"id": string,"label": string,"notes": string | null,"owner_id": string,"plan_id": string,"week_number": number | null,"weekday": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "day_order": number,"id"?: string,"label": string,"notes"?: string | null,"owner_id"?: string,"plan_id": string,"week_number"?: number | null,"weekday"?: number | null
                  }
                  Update: {
                    "day_order"?: number,"id"?: string,"label"?: string,"notes"?: string | null,"owner_id"?: string,"plan_id"?: string,"week_number"?: number | null,"weekday"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_days_plan_id_owner_id_fkey"
      columns: ["plan_id","owner_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                },"plan_enrollments": {
                  Row: {
                    "created_at": string,"end_date": string | null,"id": string,"owner_id": string,"plan_id": string,"schedule_mode": Database["public"]['Enums']["schedule_mode"],"start_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_date"?: string | null,"id"?: string,"owner_id"?: string,"plan_id": string,"schedule_mode"?: Database["public"]['Enums']["schedule_mode"],"start_date": string
                  }
                  Update: {
                    "created_at"?: string,"end_date"?: string | null,"id"?: string,"owner_id"?: string,"plan_id"?: string,"schedule_mode"?: Database["public"]['Enums']["schedule_mode"],"start_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_enrollments_plan_id_owner_id_fkey"
      columns: ["plan_id","owner_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                },"plan_weeks": {
                  Row: {
                    "id": string,"is_deload": boolean,"notes": string | null,"owner_id": string,"phase": string | null,"plan_id": string,"week_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"is_deload"?: boolean,"notes"?: string | null,"owner_id"?: string,"phase"?: string | null,"plan_id": string,"week_number": number
                  }
                  Update: {
                    "id"?: string,"is_deload"?: boolean,"notes"?: string | null,"owner_id"?: string,"phase"?: string | null,"plan_id"?: string,"week_number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_weeks_plan_id_owner_id_fkey"
      columns: ["plan_id","owner_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                },"plans": {
                  Row: {
                    "archived_at": string | null,"copied_from_plan_id": string | null,"created_at": string,"domain": Database["public"]['Enums']["plan_domain"],"id": string,"kind": Database["public"]['Enums']["plan_kind"],"length_weeks": number | null,"name": string,"notes": string | null,"owner_id": string,"updated_at": string,"visibility": Database["public"]['Enums']["plan_visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"copied_from_plan_id"?: string | null,"created_at"?: string,"domain": Database["public"]['Enums']["plan_domain"],"id"?: string,"kind": Database["public"]['Enums']["plan_kind"],"length_weeks"?: number | null,"name": string,"notes"?: string | null,"owner_id"?: string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["plan_visibility"]
                  }
                  Update: {
                    "archived_at"?: string | null,"copied_from_plan_id"?: string | null,"created_at"?: string,"domain"?: Database["public"]['Enums']["plan_domain"],"id"?: string,"kind"?: Database["public"]['Enums']["plan_kind"],"length_weeks"?: number | null,"name"?: string,"notes"?: string | null,"owner_id"?: string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["plan_visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "plans_copied_from_plan_id_fkey"
      columns: ["copied_from_plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string | null,"distance_unit": Database["public"]['Enums']["distance_unit"],"entitlements": NonNullable<Json>,"id": string,"plan_tier": string,"updated_at": string,"weight_unit": Database["public"]['Enums']["weight_unit"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string | null,"distance_unit"?: Database["public"]['Enums']["distance_unit"],"entitlements"?: NonNullable<Json>,"id": string,"plan_tier"?: string,"updated_at"?: string,"weight_unit"?: Database["public"]['Enums']["weight_unit"]
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string | null,"distance_unit"?: Database["public"]['Enums']["distance_unit"],"entitlements"?: NonNullable<Json>,"id"?: string,"plan_tier"?: string,"updated_at"?: string,"weight_unit"?: Database["public"]['Enums']["weight_unit"]
                  }
                  Relationships: [
                    
                  ]
                },"progression_rules": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"owner_id": string | null,"params": NonNullable<Json>,"rule_type": Database["public"]['Enums']["rule_type"],"stall": Json | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"owner_id"?: string | null,"params"?: NonNullable<Json>,"rule_type": Database["public"]['Enums']["rule_type"],"stall"?: Json | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string | null,"params"?: NonNullable<Json>,"rule_type"?: Database["public"]['Enums']["rule_type"],"stall"?: Json | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"runs": {
                  Row: {
                    "avg_hr": number | null,"client_id": string | null,"created_at": string,"distance_m": number,"duration_s": number,"external_id": string | null,"id": string,"max_hr": number | null,"notes": string | null,"owner_id": string,"pace_s_per_km": number | null,"performed_on": string,"plan_day_run_id": string | null,"polyline": string | null,"rpe": number | null,"run_type": Database["public"]['Enums']["run_type"],"source": Database["public"]['Enums']["run_source"],"splits": Json | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avg_hr"?: number | null,"client_id"?: string | null,"created_at"?: string,"distance_m": number,"duration_s": number,"external_id"?: string | null,"id"?: string,"max_hr"?: number | null,"notes"?: string | null,"owner_id"?: string,"pace_s_per_km"?: never,"performed_on": string,"plan_day_run_id"?: string | null,"polyline"?: string | null,"rpe"?: number | null,"run_type"?: Database["public"]['Enums']["run_type"],"source"?: Database["public"]['Enums']["run_source"],"splits"?: Json | null,"updated_at"?: string
                  }
                  Update: {
                    "avg_hr"?: number | null,"client_id"?: string | null,"created_at"?: string,"distance_m"?: number,"duration_s"?: number,"external_id"?: string | null,"id"?: string,"max_hr"?: number | null,"notes"?: string | null,"owner_id"?: string,"pace_s_per_km"?: never,"performed_on"?: string,"plan_day_run_id"?: string | null,"polyline"?: string | null,"rpe"?: number | null,"run_type"?: Database["public"]['Enums']["run_type"],"source"?: Database["public"]['Enums']["run_source"],"splits"?: Json | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "runs_plan_day_run_id_owner_id_fkey"
      columns: ["plan_day_run_id","owner_id"]
isOneToOne: false
      referencedRelation: "plan_day_runs"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                },"sets": {
                  Row: {
                    "duration_s": number | null,"id": string,"load_kg": number | null,"note": string | null,"owner_id": string,"reps": number | null,"rir": number | null,"rpe": number | null,"set_index": number,"set_type": Database["public"]['Enums']["set_type"],"workout_exercise_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "duration_s"?: number | null,"id"?: string,"load_kg"?: number | null,"note"?: string | null,"owner_id"?: string,"reps"?: number | null,"rir"?: number | null,"rpe"?: number | null,"set_index": number,"set_type"?: Database["public"]['Enums']["set_type"],"workout_exercise_id": string
                  }
                  Update: {
                    "duration_s"?: number | null,"id"?: string,"load_kg"?: number | null,"note"?: string | null,"owner_id"?: string,"reps"?: number | null,"rir"?: number | null,"rpe"?: number | null,"set_index"?: number,"set_type"?: Database["public"]['Enums']["set_type"],"workout_exercise_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sets_workout_exercise_id_owner_id_fkey"
      columns: ["workout_exercise_id","owner_id"]
isOneToOne: false
      referencedRelation: "workout_exercises"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                },"user_exercise_settings": {
                  Row: {
                    "exercise_id": string,"increment_kg": number | null,"owner_id": string,"progression_rule_id": string | null,"rep_max": number | null,"rep_min": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "exercise_id": string,"increment_kg"?: number | null,"owner_id"?: string,"progression_rule_id"?: string | null,"rep_max"?: number | null,"rep_min"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "exercise_id"?: string,"increment_kg"?: number | null,"owner_id"?: string,"progression_rule_id"?: string | null,"rep_max"?: number | null,"rep_min"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_exercise_settings_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_exercise_settings_progression_rule_id_fkey"
      columns: ["progression_rule_id"]
isOneToOne: false
      referencedRelation: "progression_rules"
      referencedColumns: ["id"]
    }
                  ]
                },"workout_exercises": {
                  Row: {
                    "created_at": string,"exercise_id": string,"id": string,"intent_note": string | null,"next_session_intent": (Database["public"]['Enums']["session_intent"])[],"notes": string | null,"owner_id": string,"position": number,"raw_text": string | null,"skipped": boolean,"suggestion_snapshot": Json | null,"workout_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"exercise_id": string,"id"?: string,"intent_note"?: string | null,"next_session_intent"?: (Database["public"]['Enums']["session_intent"])[],"notes"?: string | null,"owner_id"?: string,"position": number,"raw_text"?: string | null,"skipped"?: boolean,"suggestion_snapshot"?: Json | null,"workout_id": string
                  }
                  Update: {
                    "created_at"?: string,"exercise_id"?: string,"id"?: string,"intent_note"?: string | null,"next_session_intent"?: (Database["public"]['Enums']["session_intent"])[],"notes"?: string | null,"owner_id"?: string,"position"?: number,"raw_text"?: string | null,"skipped"?: boolean,"suggestion_snapshot"?: Json | null,"workout_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workout_exercises_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workout_exercises_workout_id_owner_id_fkey"
      columns: ["workout_id","owner_id"]
isOneToOne: false
      referencedRelation: "workouts"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                },"workouts": {
                  Row: {
                    "client_id": string,"created_at": string,"enrollment_id": string | null,"id": string,"notes": string | null,"owner_id": string,"performed_on": string,"plan_day_id": string | null,"source": Database["public"]['Enums']["workout_source"],"split_label": string | null,"split_session_number": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"enrollment_id"?: string | null,"id"?: string,"notes"?: string | null,"owner_id"?: string,"performed_on": string,"plan_day_id"?: string | null,"source"?: Database["public"]['Enums']["workout_source"],"split_label"?: string | null,"split_session_number"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"enrollment_id"?: string | null,"id"?: string,"notes"?: string | null,"owner_id"?: string,"performed_on"?: string,"plan_day_id"?: string | null,"source"?: Database["public"]['Enums']["workout_source"],"split_label"?: string | null,"split_session_number"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workouts_enrollment_id_owner_id_fkey"
      columns: ["enrollment_id","owner_id"]
isOneToOne: false
      referencedRelation: "plan_enrollments"
      referencedColumns: ["id","owner_id"]
    },{
      foreignKeyName: "workouts_plan_day_id_owner_id_fkey"
      columns: ["plan_day_id","owner_id"]
isOneToOne: false
      referencedRelation: "plan_days"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "can_see_exercise":
{ Args: { "p_id": string }; Returns: boolean
                           },
"can_see_rule":
{ Args: { "p_id": string }; Returns: boolean
                           },
"install_starter_split":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"save_workout":
{ Args: { "p": Json }; Returns: string
                           }
          }
          Enums: {
            "distance_unit": "km"|"mi","equipment": "barbell"|"dumbbell"|"cable"|"machine"|"bodyweight"|"kettlebell"|"band"|"other","load_type": "barbell_total"|"per_dumbbell"|"machine_stack"|"bodyweight"|"bodyweight_plus","measure": "weight_reps"|"reps"|"time","muscle_role": "primary"|"secondary","plan_domain": "gym"|"run"|"mixed","plan_kind": "split"|"block","plan_visibility": "private"|"link"|"public","rule_type": "double"|"linear"|"rpe"|"percent_tm"|"add_set","run_source": "manual"|"import"|"strava","run_type": "easy"|"recovery"|"tempo"|"intervals"|"long"|"race"|"parkrun"|"other","schedule_mode": "rotation"|"weekday","session_intent": "up_weight"|"up_reps"|"add_set","set_type": "working"|"drop"|"warmup","weight_unit": "kg"|"lb","workout_source": "manual"|"shorthand"|"import"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "distance_unit": ["km", "mi"],"equipment": ["barbell", "dumbbell", "cable", "machine", "bodyweight", "kettlebell", "band", "other"],"load_type": ["barbell_total", "per_dumbbell", "machine_stack", "bodyweight", "bodyweight_plus"],"measure": ["weight_reps", "reps", "time"],"muscle_role": ["primary", "secondary"],"plan_domain": ["gym", "run", "mixed"],"plan_kind": ["split", "block"],"plan_visibility": ["private", "link", "public"],"rule_type": ["double", "linear", "rpe", "percent_tm", "add_set"],"run_source": ["manual", "import", "strava"],"run_type": ["easy", "recovery", "tempo", "intervals", "long", "race", "parkrun", "other"],"schedule_mode": ["rotation", "weekday"],"session_intent": ["up_weight", "up_reps", "add_set"],"set_type": ["working", "drop", "warmup"],"weight_unit": ["kg", "lb"],"workout_source": ["manual", "shorthand", "import"]
          }
        }
} as const
