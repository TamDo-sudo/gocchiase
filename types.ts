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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      academic_years: {
        Row: {
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      admin_allowlist: {
        Row: {
          email: string
        }
        ComputedFields: never
        Insert: {
          email: string
        }
        Update: {
          email?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          contact_email: string
          id: boolean
          min_group_size: number
          rating_bands: NonNullable<Json>
          scale_labels: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          contact_email?: string
          id?: boolean
          min_group_size?: number
          rating_bands: NonNullable<Json>
          scale_labels: NonNullable<Json>
        }
        Update: {
          contact_email?: string
          id?: boolean
          min_group_size?: number
          rating_bands?: NonNullable<Json>
          scale_labels?: NonNullable<Json>
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json | null
          entity: string
          entity_id: string | null
          id: number
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          entity: string
          entity_id?: string | null
          id?: never
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          entity?: string
          entity_id?: string | null
          id?: never
        }
        Relationships: []
      }
      course_classes: {
        Row: {
          code: string
          course_id: string
          id: string
          lecturer_id: string
          major_id: string | null
          mode: Database["public"]["Enums"]["teaching_mode"]
          semester_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          course_id: string
          id?: string
          lecturer_id: string
          major_id?: string | null
          mode?: Database["public"]["Enums"]["teaching_mode"]
          semester_id: string
        }
        Update: {
          code?: string
          course_id?: string
          id?: string
          lecturer_id?: string
          major_id?: string | null
          mode?: Database["public"]["Enums"]["teaching_mode"]
          semester_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_classes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_classes_lecturer_id_fkey"
            columns: ["lecturer_id"]
            isOneToOne: false
            referencedRelation: "lecturers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_classes_major_id_fkey"
            columns: ["major_id"]
            isOneToOne: false
            referencedRelation: "majors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_classes_semester_id_fkey"
            columns: ["semester_id"]
            isOneToOne: false
            referencedRelation: "semesters"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          code: string
          credits: number
          department_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          credits?: number
          department_id: string
          id?: string
          name: string
        }
        Update: {
          code?: string
          credits?: number
          department_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          code: string
          faculty_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          faculty_id: string
          id?: string
          name: string
        }
        Update: {
          code?: string
          faculty_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "departments_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          class_id: string
          id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          id?: string
          student_id: string
        }
        Update: {
          class_id?: string
          id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      faculties: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      improvement_plans: {
        Row: {
          baseline_score: number | null
          created_at: string
          created_by: string | null
          criterion_id: string | null
          due_date: string | null
          evidence: string
          faculty_id: string | null
          goal: string
          id: string
          lecturer_id: string | null
          owner_name: string
          phase: Database["public"]["Enums"]["pdca_phase"]
          problem: string
          progress: number
          result: string
          result_score: number | null
          solution: string
          status: Database["public"]["Enums"]["plan_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          baseline_score?: number | null
          created_at?: string
          created_by?: string | null
          criterion_id?: string | null
          due_date?: string | null
          evidence?: string
          faculty_id?: string | null
          goal?: string
          id?: string
          lecturer_id?: string | null
          owner_name?: string
          phase?: Database["public"]["Enums"]["pdca_phase"]
          problem?: string
          progress?: number
          result?: string
          result_score?: number | null
          solution?: string
          status?: Database["public"]["Enums"]["plan_status"]
          title: string
          updated_at?: string
        }
        Update: {
          baseline_score?: number | null
          created_at?: string
          created_by?: string | null
          criterion_id?: string | null
          due_date?: string | null
          evidence?: string
          faculty_id?: string | null
          goal?: string
          id?: string
          lecturer_id?: string | null
          owner_name?: string
          phase?: Database["public"]["Enums"]["pdca_phase"]
          problem?: string
          progress?: number
          result?: string
          result_score?: number | null
          solution?: string
          status?: Database["public"]["Enums"]["plan_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "improvement_plans_criterion_id_fkey"
            columns: ["criterion_id"]
            isOneToOne: false
            referencedRelation: "survey_criteria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "improvement_plans_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "improvement_plans_lecturer_id_fkey"
            columns: ["lecturer_id"]
            isOneToOne: false
            referencedRelation: "lecturers"
            referencedColumns: ["id"]
          },
        ]
      }
      lecturers: {
        Row: {
          academic_title: string | null
          code: string
          department_id: string
          email: string | null
          full_name: string
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          academic_title?: string | null
          code: string
          department_id: string
          email?: string | null
          full_name: string
          id?: string
          user_id?: string | null
        }
        Update: {
          academic_title?: string | null
          code?: string
          department_id?: string
          email?: string | null
          full_name?: string
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lecturers_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      majors: {
        Row: {
          code: string
          faculty_id: string
          id: string
          name: string
          program: string
        }
        ComputedFields: never
        Insert: {
          code: string
          faculty_id: string
          id?: string
          name: string
          program?: string
        }
        Update: {
          code?: string
          faculty_id?: string
          id?: string
          name?: string
          program?: string
        }
        Relationships: [
          {
            foreignKeyName: "majors_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          faculty_id: string | null
          full_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          faculty_id?: string | null
          full_name?: string
          id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          faculty_id?: string | null
          full_name?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["id"]
          },
        ]
      }
      response_comments: {
        Row: {
          content: string
          id: string
          question_id: string
          response_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          id?: string
          question_id: string
          response_id: string
        }
        Update: {
          content?: string
          id?: string
          question_id?: string
          response_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "response_comments_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "survey_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "response_comments_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "survey_responses"
            referencedColumns: ["id"]
          },
        ]
      }
      response_details: {
        Row: {
          id: number
          question_id: string
          response_id: string
          score: number | null
        }
        ComputedFields: never
        Insert: {
          id?: never
          question_id: string
          response_id: string
          score?: number | null
        }
        Update: {
          id?: never
          question_id?: string
          response_id?: string
          score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "response_details_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "survey_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "response_details_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "survey_responses"
            referencedColumns: ["id"]
          },
        ]
      }
      semesters: {
        Row: {
          academic_year_id: string
          ends_on: string | null
          id: string
          name: string
          ordinal: number
          starts_on: string | null
        }
        ComputedFields: never
        Insert: {
          academic_year_id: string
          ends_on?: string | null
          id?: string
          name: string
          ordinal: number
          starts_on?: string | null
        }
        Update: {
          academic_year_id?: string
          ends_on?: string | null
          id?: string
          name?: string
          ordinal?: number
          starts_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "semesters_academic_year_id_fkey"
            columns: ["academic_year_id"]
            isOneToOne: false
            referencedRelation: "academic_years"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          code: string
          cohort: string | null
          email: string | null
          full_name: string
          id: string
          major_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          cohort?: string | null
          email?: string | null
          full_name: string
          id?: string
          major_id: string
          user_id?: string | null
        }
        Update: {
          code?: string
          cohort?: string | null
          email?: string | null
          full_name?: string
          id?: string
          major_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_major_id_fkey"
            columns: ["major_id"]
            isOneToOne: false
            referencedRelation: "majors"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_criteria: {
        Row: {
          description: string
          id: string
          is_active: boolean
          is_overall: boolean
          name: string
          ordinal: number
          weight: number
        }
        ComputedFields: never
        Insert: {
          description?: string
          id?: string
          is_active?: boolean
          is_overall?: boolean
          name: string
          ordinal: number
          weight?: number
        }
        Update: {
          description?: string
          id?: string
          is_active?: boolean
          is_overall?: boolean
          name?: string
          ordinal?: number
          weight?: number
        }
        Relationships: []
      }
      survey_drafts: {
        Row: {
          answers: NonNullable<Json>
          class_id: string
          comments: NonNullable<Json>
          survey_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          class_id: string
          comments?: NonNullable<Json>
          survey_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          class_id?: string
          comments?: NonNullable<Json>
          survey_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_drafts_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_drafts_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_participations: {
        Row: {
          class_id: string
          completed_on: string
          id: string
          student_id: string
          survey_id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          completed_on?: string
          id?: string
          student_id: string
          survey_id: string
        }
        Update: {
          class_id?: string
          completed_on?: string
          id?: string
          student_id?: string
          survey_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_participations_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_participations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_participations_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_questions: {
        Row: {
          allow_na: boolean
          content: string
          criterion_id: string
          faculty_id: string | null
          id: string
          is_active: boolean
          is_required: boolean
          ordinal: number
          type: Database["public"]["Enums"]["question_type"]
        }
        ComputedFields: never
        Insert: {
          allow_na?: boolean
          content: string
          criterion_id: string
          faculty_id?: string | null
          id?: string
          is_active?: boolean
          is_required?: boolean
          ordinal?: number
          type?: Database["public"]["Enums"]["question_type"]
        }
        Update: {
          allow_na?: boolean
          content?: string
          criterion_id?: string
          faculty_id?: string | null
          id?: string
          is_active?: boolean
          is_required?: boolean
          ordinal?: number
          type?: Database["public"]["Enums"]["question_type"]
        }
        Relationships: [
          {
            foreignKeyName: "survey_questions_criterion_id_fkey"
            columns: ["criterion_id"]
            isOneToOne: false
            referencedRelation: "survey_criteria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_questions_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_responses: {
        Row: {
          class_id: string
          id: string
          submitted_on: string
          survey_id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          id?: string
          submitted_on?: string
          survey_id: string
        }
        Update: {
          class_id?: string
          id?: string
          submitted_on?: string
          survey_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_responses_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "course_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      surveys: {
        Row: {
          closes_at: string
          created_at: string
          created_by: string | null
          description: string
          faculty_id: string | null
          id: string
          opens_at: string
          semester_id: string
          status: Database["public"]["Enums"]["survey_status"]
          title: string
        }
        ComputedFields: never
        Insert: {
          closes_at: string
          created_at?: string
          created_by?: string | null
          description?: string
          faculty_id?: string | null
          id?: string
          opens_at: string
          semester_id: string
          status?: Database["public"]["Enums"]["survey_status"]
          title: string
        }
        Update: {
          closes_at?: string
          created_at?: string
          created_by?: string | null
          description?: string
          faculty_id?: string | null
          id?: string
          opens_at?: string
          semester_id?: string
          status?: Database["public"]["Enums"]["survey_status"]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "surveys_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surveys_semester_id_fkey"
            columns: ["semester_id"]
            isOneToOne: false
            referencedRelation: "semesters"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_manage_faculty: { Args: { _faculty: string }; Returns: boolean }
      can_view_faculty: { Args: { _faculty: string }; Returns: boolean }
      course_faculty: { Args: { _course: string }; Returns: string }
      dept_faculty: { Args: { _dept: string }; Returns: string }
      export_backup: { Args: Record<PropertyKey, never>; Returns: Json }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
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
      is_qa_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff_viewer: { Args: Record<PropertyKey, never>; Returns: boolean }
      my_survey_tasks: { Args: Record<PropertyKey, never>; Returns: Json }
      report_comments: {
        Args: {
          _course?: string
          _faculty?: string
          _lecturer?: string
          _major?: string
          _semester?: string
          _year?: string
        }
        Returns: Json
      }
      report_scope: {
        Args: { _faculty: string; _lecturer: string }
        Returns: Record<string, unknown>
      }
      report_summary: {
        Args: {
          _course?: string
          _criterion?: string
          _faculty?: string
          _lecturer?: string
          _major?: string
          _semester?: string
          _year?: string
        }
        Returns: Json
      }
      submit_survey: {
        Args: {
          _answers: Json
          _class_id: string
          _comments: Json
          _survey_id: string
        }
        Returns: undefined
      }
      survey_progress: { Args: { _survey: string }; Returns: Json }
    }
    Enums: {
      app_role:
        | "admin"
        | "qa"
        | "board"
        | "faculty_manager"
        | "lecturer"
        | "student"
      pdca_phase: "plan" | "do" | "check" | "act"
      plan_status:
        | "chua_thuc_hien"
        | "dang_thuc_hien"
        | "hoan_thanh"
        | "can_danh_gia_lai"
      question_type: "likert" | "open"
      survey_status: "draft" | "open" | "closed"
      teaching_mode: "truc_tiep" | "truc_tuyen" | "ket_hop"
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
      app_role: [
        "admin",
        "qa",
        "board",
        "faculty_manager",
        "lecturer",
        "student",
      ],
      pdca_phase: ["plan", "do", "check", "act"],
      plan_status: [
        "chua_thuc_hien",
        "dang_thuc_hien",
        "hoan_thanh",
        "can_danh_gia_lai",
      ],
      question_type: ["likert", "open"],
      survey_status: ["draft", "open", "closed"],
      teaching_mode: ["truc_tiep", "truc_tuyen", "ket_hop"],
    },
  },
} as const
