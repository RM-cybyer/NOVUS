/** Generated from the NOVUS Supabase schema. Do not edit by hand.

    Regenerate after any migration:
      supabase gen types typescript --project-id vmlyvlibrawtwtttdybq

    Column types are what Postgres reports, so the string columns backed
    by CHECK constraints (kind, status, priority, unit, role) arrive as
    plain `string`. The domain modules under lib/ own the narrower unions
    and are the place to convert. */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          focus: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name?: string;
          focus?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          focus?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_settings: {
        Row: {
          user_id: string;
          ai_tone: string;
          ai_language: string;
          proactive_suggestions: boolean;
          use_finances: boolean;
          use_goals: boolean;
          use_agenda: boolean;
          use_memory: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          ai_tone?: string;
          ai_language?: string;
          proactive_suggestions?: boolean;
          use_finances?: boolean;
          use_goals?: boolean;
          use_agenda?: boolean;
          use_memory?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          ai_tone?: string;
          ai_language?: string;
          proactive_suggestions?: boolean;
          use_finances?: boolean;
          use_goals?: boolean;
          use_agenda?: boolean;
          use_memory?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      conversations: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          user_id: string;
          role: string;
          content: string;
          reasoning: string | null;
          metadata: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          user_id: string;
          role: string;
          content: string;
          reasoning?: string | null;
          metadata?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          user_id?: string;
          role?: string;
          content?: string;
          reasoning?: string | null;
          metadata?: Json | null;
          created_at?: string;
        };
        /* Drives the embedded selects: conversations(...) from a message,
           and messages(...) from a conversation. Without it those queries
           fail to resolve. */
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
        ];
      };
      memories: {
        Row: {
          id: string;
          user_id: string;
          kind: string;
          content: string;
          source_message_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: string;
          content: string;
          source_message_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          kind?: string;
          content?: string;
          source_message_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      goals: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string;
          target: number;
          current: number;
          unit: string;
          deadline: string | null;
          priority: string;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          description?: string;
          target: number;
          current?: number;
          unit: string;
          deadline?: string | null;
          priority?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          description?: string;
          target?: number;
          current?: number;
          unit?: string;
          deadline?: string | null;
          priority?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          kind: string;
          color_token: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          kind: string;
          color_token?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          kind?: string;
          color_token?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          kind: string;
          amount: number;
          description: string;
          category_id: string;
          date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: string;
          amount: number;
          description: string;
          category_id: string;
          date: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          kind?: string;
          amount?: number;
          description?: string;
          category_id?: string;
          date?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string;
          status: string;
          priority: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          description?: string;
          status?: string;
          priority?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          description?: string;
          status?: string;
          priority?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      project_conversations: {
        Row: {
          project_id: string;
          conversation_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          project_id: string;
          conversation_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          project_id?: string;
          conversation_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      project_goals: {
        Row: {
          project_id: string;
          goal_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          project_id: string;
          goal_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: {
          project_id?: string;
          goal_id?: string;
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Row"];

export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];

export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
