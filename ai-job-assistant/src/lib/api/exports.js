import { supabase } from '../supabase'

export async function recordExport(exportType, sourcePage) {
  const { data } = await supabase.auth.getUser()
  if (!data?.user) return null
  const { data: record, error } = await supabase
    .from('export_records')
    .insert({ user_id: data.user.id, export_type: exportType, source_page: sourcePage })
    .select()
    .single()
  if (error) throw error
  return record
}
