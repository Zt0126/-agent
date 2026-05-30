"use server"

import { createServerSupabase } from "@/lib/supabase/server"
import type { Job, JobStatus } from "@/types"
import { revalidatePath } from "next/cache"

export async function getJobs(userId: string): Promise<Job[]> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return data as Job[]
}

export async function getJob(jobId: string): Promise<Job | null> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .eq("id", jobId)
    .single()

  if (error) return null
  return data as Job
}

export async function createJob(input: Omit<Job, "id" | "dedupe_key" | "created_at" | "updated_at">): Promise<Job> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase.from("jobs").insert(input).select().single()

  if (error) throw new Error(error.message)
  revalidatePath("/positions")
  return data as Job
}

export async function updateJob(jobId: string, patch: Partial<Job>): Promise<Job> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("jobs")
    .update(patch)
    .eq("id", jobId)
    .select()
    .single()

  if (error) throw new Error(error.message)
  revalidatePath("/positions")
  return data as Job
}

export async function deleteJob(jobId: string): Promise<void> {
  const supabase = await createServerSupabase()
  const { error } = await supabase.from("jobs").delete().eq("id", jobId)

  if (error) throw new Error(error.message)
  revalidatePath("/positions")
}

export async function updateJobStatus(jobId: string, status: JobStatus): Promise<Job> {
  return updateJob(jobId, { status } as Partial<Job>)
}

export async function toggleJobFavorite(jobId: string, isFavorite: boolean): Promise<Job> {
  return updateJob(jobId, { is_favorite: isFavorite } as Partial<Job>)
}

export async function updateJobHiringStatus(jobId: string, hiringStatus: "hiring" | "paused"): Promise<Job> {
  return updateJob(jobId, { hiring_status: hiringStatus } as Partial<Job>)
}
