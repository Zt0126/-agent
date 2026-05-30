import { createServerSupabase } from "@/lib/supabase/server"
import { shouldRequireAuth } from "@/lib/data/mode"
import { redirect } from "next/navigation"
import Link from "next/link"
import { BarChart3, Building2, FileText, Briefcase, LineChart, Users } from "lucide-react"
import { ThemeToggle } from "@/components/ThemeToggle"

const adminNavItems = [
  { href: "/admin", label: "概览", icon: BarChart3 },
  { href: "/admin/organizations", label: "机构管理", icon: Building2 },
  { href: "/admin/students", label: "学生管理", icon: Users },
  { href: "/admin/usage", label: "使用量", icon: LineChart },
  { href: "/admin/users", label: "用户管理", icon: Users },
  { href: "/admin/resumes", label: "简历记录", icon: FileText },
  { href: "/admin/jobs", label: "岗位信息", icon: Briefcase },
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (shouldRequireAuth()) {
    const supabase = await createServerSupabase()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) redirect("/auth/login")

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", session.user.id).single()
    if (profile?.role !== "admin") redirect("/dashboard")
  }

  return (
    <div className="flex min-h-screen">
      <aside className="fixed left-0 top-0 flex h-full w-60 flex-col border-r border-sidebar-border bg-sidebar">
        <Link href="/admin" className="flex h-16 items-center gap-2 border-b border-sidebar-border px-6">
          <span className="text-lg font-bold text-sidebar-foreground">Admin Panel</span>
        </Link>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {adminNavItems.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-hover hover:text-sidebar-foreground">
              <Icon size={18} /> {label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-3 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/60 hover:bg-sidebar-hover hover:text-sidebar-foreground">
            返回前台
          </Link>
          <ThemeToggle />
        </div>
      </aside>
      <main className="ml-60 flex-1 bg-background">{children}</main>
    </div>
  )
}
