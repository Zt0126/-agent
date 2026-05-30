import { getAdminSummary } from "@/lib/data"

export default async function AdminDashboardPage() {
  const summary = await getAdminSummary()

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-foreground">管理员控制台</h1>
      <p className="mt-2 text-muted-foreground">
        {summary.organization?.name || "未加入机构"} · 当前角色：{summary.role || "未分配"} · 机构运营概览
      </p>
      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "成员总数", value: summary.users },
          { label: "岗位总数", value: summary.jobs },
          { label: "简历总数", value: summary.resumes },
          { label: "分析总数", value: summary.analyses },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-3xl font-bold text-foreground">{value}</p>
          </div>
        ))}
      </div>
      <section className="mt-8 rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-bold text-foreground">机构套餐</h2>
        <div className="mt-4 grid gap-3 text-sm text-muted-foreground md:grid-cols-3">
          <p>套餐：{summary.plan?.tier || "trial"}</p>
          <p>席位上限：{summary.plan?.seats_limit ?? "-"}</p>
          <p>分析额度：{summary.analyses} / {summary.plan?.analyses_limit ?? "-"}</p>
        </div>
      </section>
    </div>
  )
}
