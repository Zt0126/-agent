import { supabase } from '../supabase'

async function ensureAdmin() {
  const { data, error } = await supabase.rpc('is_admin')
  if (error || !data) throw new Error('Access denied: admin role required')
}

export async function fetchAllUsers() {
  await ensureAdmin()
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchTotalUsers() {
  await ensureAdmin()
  const { count, error } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
  if (error) throw error
  return count
}

export async function fetchNewUsersToday() {
  await ensureAdmin()
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const { count, error } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', todayStart.toISOString())
  if (error) throw error
  return count
}

export async function fetchAnalysesToday() {
  await ensureAdmin()
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const { count, error } = await supabase
    .from('analysis_records')
    .select('*', { count: 'exact', head: true })
    .gte('created_at', todayStart.toISOString())
  if (error) throw error
  return count
}

export async function fetchAllResumes() {
  await ensureAdmin()
  const { data, error } = await supabase
    .from('resumes')
    .select('*, profiles!inner(email, display_name)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchTotalResumes() {
  await ensureAdmin()
  const { count, error } = await supabase
    .from('resumes')
    .select('*', { count: 'exact', head: true })
  if (error) throw error
  return count
}

export async function fetchAllJobs() {
  await ensureAdmin()
  const { data, error } = await supabase
    .from('jobs')
    .select('*, profiles!inner(email, display_name)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchTotalJobs() {
  await ensureAdmin()
  const { count, error } = await supabase
    .from('jobs')
    .select('*', { count: 'exact', head: true })
  if (error) throw error
  return count
}

export async function fetchTotalExports() {
  await ensureAdmin()
  const { count, error } = await supabase
    .from('export_records')
    .select('*', { count: 'exact', head: true })
  if (error) throw error
  return count
}

export async function fetchUserStats(userId) {
  await ensureAdmin()
  const results = await Promise.all([
    supabase.from('resumes').select('*', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('jobs').select('*', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('analysis_records').select('*', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('export_records').select('*', { count: 'exact', head: true }).eq('user_id', userId),
  ])
  return {
    resumeCount: results[0].error ? 0 : (results[0].count ?? 0),
    jobCount: results[1].error ? 0 : (results[1].count ?? 0),
    analysisCount: results[2].error ? 0 : (results[2].count ?? 0),
    exportCount: results[3].error ? 0 : (results[3].count ?? 0),
  }
}
