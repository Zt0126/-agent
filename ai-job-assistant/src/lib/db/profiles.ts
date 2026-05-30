"use server"

import { createServerSupabase } from "@/lib/supabase/server"
import type { Profile, Membership } from "@/types"

export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single()

  if (error) return null
  return data as Profile
}

export async function getCurrentUser(): Promise<{ id: string; email: string } | null> {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  return { id: user.id, email: user.email! }
}

export async function updateProfile(userId: string, patch: Partial<Profile>): Promise<Profile> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", userId)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data as Profile
}

export async function getMembership(userId: string): Promise<Membership | null> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("memberships")
    .select("*")
    .eq("user_id", userId)
    .single()

  if (error) return null
  return data as Membership
}

// Admin: get all users (uses service role client)
export async function getAllProfiles(): Promise<Profile[]> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return data as Profile[]
}
