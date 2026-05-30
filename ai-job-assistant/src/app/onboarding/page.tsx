"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { Building2, CheckCircle2, KeyRound, Users } from "lucide-react"
import { acceptInviteAction, createOrganizationAction } from "@/lib/data/actions"

export default function OnboardingPage() {
  const [name, setName] = useState("星河职业发展学院")
  const [domain, setDomain] = useState("xinghe.edu.cn")
  const [token, setToken] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [isPending, startTransition] = useTransition()

  function createOrg() {
    setError("")
    setMessage("")
    startTransition(async () => {
      try {
        const org = await createOrganizationAction({ name, domain })
        setMessage(`机构「${org.name}」已准备就绪。`)
      } catch (err) {
        setError((err as Error).message)
      }
    })
  }

  function acceptInvite() {
    if (!token.trim()) return
    setError("")
    setMessage("")
    startTransition(async () => {
      try {
        await acceptInviteAction(token.trim())
        setMessage("已加入机构，可以进入仪表盘。")
      } catch (err) {
        setError((err as Error).message)
      }
    })
  }

  return (
    <main className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <Link href="/home" className="text-sm font-bold text-muted-foreground hover:text-foreground">JobRadar AI</Link>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <section>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Institution Onboarding</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground">把就业指导流程放进一个机构工作台</h1>
            <p className="mt-4 max-w-2xl text-base leading-8 text-muted-foreground">
              创建机构后即可统一管理学生、岗位、简历分析记录和使用配额。第一阶段暂不接在线支付，套餐与额度由后台配置。
            </p>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                { icon: Building2, title: "机构隔离", text: "数据按 organization 隔离，支持机构管理员和学生角色。" },
                { icon: Users, title: "学生管理", text: "机构管理员可查看学生、简历、岗位与分析使用情况。" },
                { icon: KeyRound, title: "邀请加入", text: "通过邀请 token 加入机构，后续可接邮件发送。" },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-xl border border-border bg-card p-5">
                  <Icon size={22} className="text-primary" />
                  <h2 className="mt-4 font-bold text-foreground">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </section>

          <aside className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-bold text-foreground">创建或加入机构</h2>
            {message && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-500/10 p-3 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={16} /> {message}
              </div>
            )}
            {error && <div className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm font-bold text-destructive">{error}</div>}

            <div className="mt-5 grid gap-4">
              <label className="grid gap-2">
                <span className="text-sm font-bold text-foreground/80">机构名称</span>
                <input value={name} onChange={(e) => setName(e.target.value)} className="h-11 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary" />
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-bold text-foreground/80">机构域名</span>
                <input value={domain} onChange={(e) => setDomain(e.target.value)} className="h-11 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary" />
              </label>
              <button
                onClick={createOrg}
                disabled={!name.trim() || isPending}
                className="rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
              >
                创建机构
              </button>
            </div>

            <div className="my-6 h-px bg-border" />

            <div className="grid gap-4">
              <label className="grid gap-2">
                <span className="text-sm font-bold text-foreground/80">邀请 Token</span>
                <input value={token} onChange={(e) => setToken(e.target.value)} placeholder="粘贴机构邀请 token" className="h-11 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary" />
              </label>
              <button
                onClick={acceptInvite}
                disabled={!token.trim() || isPending}
                className="rounded-lg border border-input bg-card px-4 py-3 text-sm font-bold text-foreground transition hover:bg-secondary disabled:opacity-50"
              >
                加入机构
              </button>
              <Link href="/dashboard" className="text-center text-sm font-bold text-primary hover:underline">进入仪表盘</Link>
            </div>
          </aside>
        </div>
      </div>
    </main>
  )
}
