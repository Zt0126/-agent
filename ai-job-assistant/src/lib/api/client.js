import { withRetry } from './helpers'

const BASE_URL = '/api'

async function fetchWithRetry(url, options) {
  return withRetry(async () => {
    const response = await fetch(url, options)
    if (!response.ok) {
      const body = await response.json().catch(() => ({}))
      throw new Error(body.error || `Request failed: ${response.status}`)
    }
    if (response.status === 204) return null
    return response.json()
  })
}

export async function apiGet(path, params = {}) {
  const url = new URL(path, window.location.origin)
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, value)
    }
  }
  return fetchWithRetry(url.toString())
}

export async function apiPost(path, body, options = {}) {
  return fetchWithRetry(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': options.contentType || 'application/json' },
    body: options.contentType ? body : JSON.stringify(body),
  })
}

export async function apiPatch(path, body) {
  return fetchWithRetry(`${BASE_URL}${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export async function apiDelete(path) {
  return fetchWithRetry(`${BASE_URL}${path}`, { method: 'DELETE' })
}
