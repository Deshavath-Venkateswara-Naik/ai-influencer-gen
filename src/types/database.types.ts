// Auto-generated types from Supabase schema
// Run: npx supabase gen types typescript --project-id YOUR_PROJECT_ID --schema public > src/types/database.types.ts
// This is a placeholder until you connect your Supabase project.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      influencers: {
        Row: {
          id: string
          user_id: string
          name: string
          niche: string
          personality_traits: string[]
          base_prompt: string
          anchor_portrait_url: string | null
          luma_generation_id: string | null  // kept for backwards compat, stores ideogram job ref
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          niche: string
          personality_traits?: string[]
          base_prompt: string
          anchor_portrait_url?: string | null
          luma_generation_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          niche?: string
          personality_traits?: string[]
          base_prompt?: string
          anchor_portrait_url?: string | null
          luma_generation_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          id: string
          influencer_id: string
          user_id: string
          media_url: string
          media_type: string
          caption: string | null
          platform_targets: string[]
          scheduled_at: string | null
          status: string
          zeno_post_id: string | null
          error_message: string | null
          generation_prompt: string | null
          created_at: string
        }
        Insert: {
          id?: string
          influencer_id: string
          user_id: string
          media_url: string
          media_type?: string
          caption?: string | null
          platform_targets?: string[]
          scheduled_at?: string | null
          status?: string
          zeno_post_id?: string | null
          error_message?: string | null
          generation_prompt?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          influencer_id?: string
          user_id?: string
          media_url?: string
          media_type?: string
          caption?: string | null
          platform_targets?: string[]
          scheduled_at?: string | null
          status?: string
          zeno_post_id?: string | null
          error_message?: string | null
          generation_prompt?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_influencer_id_fkey"
            columns: ["influencer_id"]
            referencedRelation: "influencers"
            referencedColumns: ["id"]
          }
        ]
      }
      social_accounts: {
        Row: {
          id: string
          user_id: string
          platform: string
          platform_account_id: string | null
          account_name: string | null
          zeno_account_token: string | null
          is_active: boolean
          connected_at: string
        }
        Insert: {
          id?: string
          user_id: string
          platform: string
          platform_account_id?: string | null
          account_name?: string | null
          zeno_account_token?: string | null
          is_active?: boolean
          connected_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          platform?: string
          platform_account_id?: string | null
          account_name?: string | null
          zeno_account_token?: string | null
          is_active?: boolean
          connected_at?: string
        }
        Relationships: []
      }
      generation_jobs: {
        Row: {
          id: string
          influencer_id: string
          user_id: string
          luma_job_id: string
          job_type: string
          status: string
          result_url: string | null
          prompt_used: string | null
          created_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          influencer_id: string
          user_id: string
          luma_job_id: string
          job_type?: string
          status?: string
          result_url?: string | null
          prompt_used?: string | null
          created_at?: string
          completed_at?: string | null
        }
        Update: {
          id?: string
          influencer_id?: string
          user_id?: string
          luma_job_id?: string
          job_type?: string
          status?: string
          result_url?: string | null
          prompt_used?: string | null
          created_at?: string
          completed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "generation_jobs_influencer_id_fkey"
            columns: ["influencer_id"]
            referencedRelation: "influencers"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
