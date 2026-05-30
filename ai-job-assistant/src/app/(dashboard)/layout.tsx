import { createServerSupabase } from "@/lib/supabase/server"
import { shouldRequireAuth } from "@/lib/data/mode"
import { redirect } from "next/navigation"
import Link from "next/link"
import { BarChart3, Briefcase, Heart, Kanban, PenLine, History, LogOut } from "lucide-react"
import { ThemeToggle } from "@/components/ThemeToggle"

const navItems = [
  { href: "/dashboard", label: "概览", icon: BarChart3 },
  { href: "/positions", label: "岗位信息", icon: Briefcase },
  { href: "/favorites", label: "收藏岗位", icon: Heart },
  { href: "/board", label: "投递看板", icon: Kanban },
  { href: "/workspace", label: "简历分析", icon: PenLine },
  { href: "/history", label: "历史记录", icon: History },
]

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (shouldRequireAuth()) {
    const supabase = await createServerSupabase()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) redirect("/auth/login")
  }

  return (
    <div className="flex min-h-screen">
      <aside className="fixed left-0 top-0 flex h-full w-60 flex-col border-r border-sidebar-border bg-sidebar">
        <Link href="/dashboard" className="flex h-16 items-center gap-2 border-b border-sidebar-border px-6">
          <span className="text-lg font-bold text-sidebar-foreground">JobRadar AI</span>
        </Link>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-hover hover:text-sidebar-foreground">
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-3 flex items-center justify-between">
          <form action="/auth/logout" method="post">
            <button type="submit" className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/60 hover:bg-sidebar-hover hover:text-sidebar-foreground">
              <LogOut size={18} /> 退出登录
            </button>
          </form>
          <ThemeToggle />
        </div>
      </aside>
      <main className="ml-60 flex-1 p-8">{children}</main>
    </div>
  )
}
