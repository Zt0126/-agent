import { supabase } from '../supabase'

export async function fetchResumes() {
  const { data, error } = await supabase
    .from('resumes')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchResumeById(id) {
  const { data, error } = await supabase
    .from('resumes')
    .select('*')
    .eq('id', id)
    .single()
  if (error) throw error
  return data
}

export async function createResume(resume) {
  const { data, error } = await supabase
    .from('resumes')
    .insert(resume)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateResume(id, updates) {
  const { data, error } = await supabase
    .from('resumes')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteResume(id) {
  const { error } = await supabase.from('resumes').delete().eq('id', id)
  if (error) throw error
}

export async function uploadResumeFile(userId, file) {
  const filePath = `${userId}/${Date.now()}_${file.name}`
  const { data, error } = await supabase.storage
    .from('resumes')
    .upload(filePath, file, { upsert: false })
  if (error) throw error

  const { data: urlData } = supabase.storage
    .from('resumes')
    .getPublicUrl(data.path)

  return { path: data.path, url: urlData.publicUrl }
}
