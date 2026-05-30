export type DataMode = "demo" | "supabase" | "legacy"
export type AppEnv = "development" | "staging" | "production"
export type DefaultOrganizationPlan = "trial" | "standard" | "enterprise"

const explicitMode = process.env.NEXT_PUBLIC_DATA_MODE as DataMode | undefined
const appEnv = (process.env.NEXT_PUBLIC_APP_ENV || process.env.NODE_ENV || "development") as AppEnv

export function hasSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
  return Boolean(url && key && !url.includes("your-project"))
}

export function getDataMode(): DataMode {
  if (explicitMode === "demo" || explicitMode === "supabase" || explicitMode === "legacy") {
    return explicitMode
  }
  return hasSupabaseConfig() ? "supabase" : "demo"
}

export function getAppEnv(): AppEnv {
  return appEnv === "production" || appEnv === "staging" ? appEnv : "development"
}

export function assertProductionConfig() {
  if (getAppEnv() !== "production") return
  if (getDataMode() === "demo") return
  if (getDataMode() !== "supabase" || !hasSupabaseConfig()) {
    throw new Error("Production requires NEXT_PUBLIC_DATA_MODE=supabase (or =demo) and valid Supabase credentials.")
  }
}

export function getDefaultOrganizationPlan(): DefaultOrganizationPlan {
  const plan = process.env.DEFAULT_ORGANIZATION_PLAN
  return plan === "standard" || plan === "enterprise" ? plan : "trial"
}

export function getLegacyApiUrl() {
  return process.env.LEGACY_API_URL || "http://localhost:8787"
}

export function shouldRequireAuth() {
  return getDataMode() === "supabase" && hasSupabaseConfig()
}
