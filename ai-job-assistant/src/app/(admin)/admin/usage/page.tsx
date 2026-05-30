import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getAdminSummary, listUsageLogs } from "@/lib/data"

export default async function AdminUsagePage() {
  const [summary, usageLogs] = await Promise.all([getAdminSummary(), listUsageLogs()])
  const counts = usageLogs.reduce<Record<string, number>>((acc, log) => {
    acc[log.action] = (acc[log.action] || 0) + 1
    return acc
  }, {})

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Usage</p>
        <h1 className="mt-2 text-2xl font-bold text-foreground">使用量与配额</h1>
        <p className="mt-1 text-sm text-muted-foreground">机构套餐暂由后台配置，当前不接在线支付。</p>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {[
          ["分析次数", summary.analyses, summary.plan?.analyses_limit],
          ["岗位导入", counts.import_job || 0, summary.plan?.jobs_limit],
          ["导出次数", counts.export || 0, summary.plan?.export_limit],
        ].map(([label, used, limit]) => (
          <Card key={label as string}>
            <CardHeader>
              <CardTitle>{label}</CardTitle>
              <CardDescription>已用 / 上限</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-slate-900">{used as number} / {limit ?? "-"}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
