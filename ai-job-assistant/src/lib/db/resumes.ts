"use server"

import { createServerSupabase } from "@/lib/supabase/server"
import type { Resume } from "@/types"
import { revalidatePath } from "next/cache"

export async function getResumes(userId: string): Promise<Resume[]> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("resumes")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return data as Resume[]
}

export async function getResume(resumeId: string): Promise<Resume | null> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("resumes")
    .select("*")
    .eq("id", resumeId)
    .single()

  if (error) return null
  return data as Resume
}

export async function createResume(input: Omit<Resume, "id" | "created_at" | "updated_at">): Promise<Resume> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase.from("resumes").insert(input).select().single()

  if (error) throw new Error(error.message)
  revalidatePath("/history")
  return data as Resume
}

export async function deleteResume(resumeId: string): Promise<void> {
  const supabase = await createServerSupabase()
  const { error } = await supabase.from("resumes").delete().eq("id", resumeId)

  if (error) throw new Error(error.message)
  revalidatePath("/history")
}

export async function setPrimaryResume(resumeId: string, userId: string): Promise<void> {
  const supabase = await createServerSupabase()
  await supabase.from("resumes").update({ is_primary: false }).eq("user_id", userId)
  const { error } = await supabase.from("resumes").update({ is_primary: true }).eq("id", resumeId)

  if (error) throw new Error(error.message)
  revalidatePath("/history")
}
