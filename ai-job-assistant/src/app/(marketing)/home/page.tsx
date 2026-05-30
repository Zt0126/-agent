import Link from "next/link"

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <Link href="/home" className="text-xl font-bold text-foreground">JobRadar AI</Link>
          <nav className="flex items-center gap-3">
            <Link href="/auth/login" className="rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">登录</Link>
            <Link href="/onboarding" className="rounded-lg bg-foreground px-4 py-2 text-sm font-bold text-background hover:bg-foreground/90">机构开通</Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-20 lg:grid-cols-[1fr_420px] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Career Services SaaS</p>
            <h1 className="mt-4 max-w-3xl text-5xl font-bold tracking-tight text-foreground">高校就业指导的 AI 简历分析与学生进度平台</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
              为学院、就业办和培训机构统一管理岗位库、学生简历、AI 匹配报告和投递进度，让就业辅导从零散表格升级为可追踪的机构工作台。
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link href="/onboarding" className="rounded-lg bg-foreground px-8 py-3 font-bold text-background hover:bg-foreground/90">创建机构</Link>
              <Link href="/dashboard" className="rounded-lg border border-input px-8 py-3 font-bold text-foreground hover:bg-secondary">查看演示工作台</Link>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="grid gap-4">
              {[
                ["机构隔离", "按学校/机构隔离学生、岗位、简历和分析记录。"],
                ["批量岗位导入", "支持文本和 CSV 导入，沉淀机构岗位资产。"],
                ["学生进度追踪", "看板化查看投递阶段、简历质量和分析使用量。"],
                ["配额与审计", "保留套餐额度、usage logs 和 audit logs，适合试点采购。"],
              ].map(([title, desc]) => (
                <div key={title} className="rounded-lg bg-secondary p-5">
                  <h2 className="font-bold text-foreground">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        JobRadar AI · 机构级就业指导 SaaS
      </footer>
    </div>
  )
}
