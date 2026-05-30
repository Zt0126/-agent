import { supabase } from '../supabase'

export async function fetchAnalysisRecords() {
  const { data, error } = await supabase
    .from('analysis_records')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchAnalysisById(id) {
  const { data, error } = await supabase
    .from('analysis_records')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

export async function saveAnalysisRecord(record) {
  const { data, error } = await supabase
    .from('analysis_records')
    .insert(record)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteAnalysisRecord(id) {
  const { error } = await supabase.from('analysis_records').delete().eq('id', id)
  if (error) throw error
}

export async function fetchAnalysisCount() {
  const { count, error } = await supabase
    .from('analysis_records')
    .select('*', { count: 'exact', head: true })
  if (error) throw error
  return count
}
