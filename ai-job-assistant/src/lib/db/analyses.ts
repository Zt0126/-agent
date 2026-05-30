"use server"

import { createServerSupabase } from "@/lib/supabase/server"
import type { ResumeAnalysis } from "@/types"
import { revalidatePath } from "next/cache"

export async function getAnalyses(userId: string): Promise<ResumeAnalysis[]> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("resume_analyses")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return data as ResumeAnalysis[]
}

export async function getAnalysis(analysisId: string): Promise<ResumeAnalysis | null> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("resume_analyses")
    .select("*")
    .eq("id", analysisId)
    .single()

  if (error) return null
  return data as ResumeAnalysis
}

export async function createAnalysis(input: {
  user_id: string
  resume_id?: string | null
  job_id?: string | null
  resume_text: string
  job_text: string
  target_role: string
  result_json: Record<string, unknown>
  overall_score: number
  role_fit_score: number
  keyword_coverage_score: number
  skill_coverage_score: number
  project_quality_score: number
  expression_score: number
  outcome_score: number
  matched_keywords: string[]
  missing_keywords: string[]
}): Promise<ResumeAnalysis> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("resume_analyses")
    .insert(input)
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath("/history")
  return data as ResumeAnalysis
}

export async function deleteAnalysis(analysisId: string): Promise<void> {
  const supabase = await createServerSupabase()
  const { error } = await supabase.from("resume_analyses").delete().eq("id", analysisId)

  if (error) throw new Error(error.message)
  revalidatePath("/history")
}
