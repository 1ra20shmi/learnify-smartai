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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      flashcards: {
        Row: {
          back: string
          concept: string
          created_at: string
          difficulty: string
          front: string
          id: string
          reviewed_count: number
          status: string
          topic_id: string | null
          user_id: string
        }
        Insert: {
          back: string
          concept?: string
          created_at?: string
          difficulty?: string
          front: string
          id?: string
          reviewed_count?: number
          status?: string
          topic_id?: string | null
          user_id: string
        }
        Update: {
          back?: string
          concept?: string
          created_at?: string
          difficulty?: string
          front?: string
          id?: string
          reviewed_count?: number
          status?: string
          topic_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "flashcards_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_progress: {
        Row: {
          flashcards_reviewed: number
          id: string
          last_activity: string
          mastery: number
          quizzes_taken: number
          topic_id: string
          understanding_level: string
          user_id: string
          videos_generated: number
        }
        Insert: {
          flashcards_reviewed?: number
          id?: string
          last_activity?: string
          mastery?: number
          quizzes_taken?: number
          topic_id: string
          understanding_level?: string
          user_id: string
          videos_generated?: number
        }
        Update: {
          flashcards_reviewed?: number
          id?: string
          last_activity?: string
          mastery?: number
          quizzes_taken?: number
          topic_id?: string
          understanding_level?: string
          user_id?: string
          videos_generated?: number
        }
        Relationships: [
          {
            foreignKeyName: "learning_progress_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          education_level: string
          email: string
          id: string
          last_active_date: string | null
          learning_style: string
          name: string
          streak_count: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          education_level?: string
          email?: string
          id: string
          last_active_date?: string | null
          learning_style?: string
          name?: string
          streak_count?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          education_level?: string
          email?: string
          id?: string
          last_active_date?: string | null
          learning_style?: string
          name?: string
          streak_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      questions: {
        Row: {
          concept: string
          correct_index: number
          difficulty: string
          explanation: string
          id: string
          options: Json
          position: number
          prompt: string
          quiz_id: string
          user_id: string
        }
        Insert: {
          concept?: string
          correct_index?: number
          difficulty?: string
          explanation?: string
          id?: string
          options?: Json
          position?: number
          prompt: string
          quiz_id: string
          user_id: string
        }
        Update: {
          concept?: string
          correct_index?: number
          difficulty?: string
          explanation?: string
          id?: string
          options?: Json
          position?: number
          prompt?: string
          quiz_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempts: {
        Row: {
          analysis: Json | null
          answers: Json
          created_at: string
          id: string
          percentage: number
          quiz_id: string | null
          score: number
          topic_id: string | null
          total: number
          understanding_level: string
          user_id: string
        }
        Insert: {
          analysis?: Json | null
          answers?: Json
          created_at?: string
          id?: string
          percentage?: number
          quiz_id?: string | null
          score?: number
          topic_id?: string | null
          total?: number
          understanding_level?: string
          user_id: string
        }
        Update: {
          analysis?: Json | null
          answers?: Json
          created_at?: string
          id?: string
          percentage?: number
          quiz_id?: string | null
          score?: number
          topic_id?: string | null
          total?: number
          understanding_level?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_attempts_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      quizzes: {
        Row: {
          created_at: string
          difficulty: string
          focus_concepts: string[]
          id: string
          is_adaptive: boolean
          question_count: number
          title: string
          topic_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          difficulty?: string
          focus_concepts?: string[]
          id?: string
          is_adaptive?: boolean
          question_count?: number
          title: string
          topic_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          difficulty?: string
          focus_concepts?: string[]
          id?: string
          is_adaptive?: boolean
          question_count?: number
          title?: string
          topic_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quizzes_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendations: {
        Row: {
          action_label: string
          action_route: string
          body: string
          created_at: string
          done: boolean
          id: string
          priority: number
          title: string
          topic_id: string | null
          user_id: string
        }
        Insert: {
          action_label?: string
          action_route?: string
          body?: string
          created_at?: string
          done?: boolean
          id?: string
          priority?: number
          title: string
          topic_id?: string | null
          user_id: string
        }
        Update: {
          action_label?: string
          action_route?: string
          body?: string
          created_at?: string
          done?: boolean
          id?: string
          priority?: number
          title?: string
          topic_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendations_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      study_materials: {
        Row: {
          content: string
          created_at: string
          id: string
          learning_plan: Json | null
          source_type: string
          summary: string | null
          title: string
          topic_id: string | null
          user_id: string
        }
        Insert: {
          content?: string
          created_at?: string
          id?: string
          learning_plan?: Json | null
          source_type?: string
          summary?: string | null
          title: string
          topic_id?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          learning_plan?: Json | null
          source_type?: string
          summary?: string | null
          title?: string
          topic_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_materials_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      topics: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          objectives: string[]
          parent_id: string | null
          position: number
          subtopics: string[]
          title: string
          user_id: string | null
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          objectives?: string[]
          parent_id?: string | null
          position?: number
          subtopics?: string[]
          title: string
          user_id?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          objectives?: string[]
          parent_id?: string | null
          position?: number
          subtopics?: string[]
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "topics_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      videos: {
        Row: {
          created_at: string
          duration_seconds: number | null
          id: string
          provider: string
          reason: string
          script: string
          status: string
          status_message: string | null
          storage_path: string | null
          title: string
          topic_id: string | null
          understanding_level: string
          user_id: string
          video_url: string | null
          watched: boolean
          weak_concepts: string[]
        }
        Insert: {
          created_at?: string
          duration_seconds?: number | null
          id?: string
          provider?: string
          reason?: string
          script?: string
          status?: string
          status_message?: string | null
          storage_path?: string | null
          title: string
          topic_id?: string | null
          understanding_level?: string
          user_id: string
          video_url?: string | null
          watched?: boolean
          weak_concepts?: string[]
        }
        Update: {
          created_at?: string
          duration_seconds?: number | null
          id?: string
          provider?: string
          reason?: string
          script?: string
          status?: string
          status_message?: string | null
          storage_path?: string | null
          title?: string
          topic_id?: string | null
          understanding_level?: string
          user_id?: string
          video_url?: string | null
          watched?: boolean
          weak_concepts?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "videos_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      weak_concepts: {
        Row: {
          concept: string
          created_at: string
          id: string
          severity: number
          status: string
          topic_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          concept: string
          created_at?: string
          id?: string
          severity?: number
          status?: string
          topic_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          concept?: string
          created_at?: string
          id?: string
          severity?: number
          status?: string
          topic_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "weak_concepts_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
