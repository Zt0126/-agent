import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { listOrganizations } from "@/lib/data"

export default async function AdminOrganizationsPage() {
  const organizations = await listOrganizations()

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Organizations</p>
        <h1 className="mt-2 text-2xl font-bold text-foreground">机构管理</h1>
        <p className="mt-1 text-sm text-muted-foreground">平台管理员可跨机构管理；机构管理员查看本机构。</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>机构列表</CardTitle>
          <CardDescription>{organizations.length} 个机构</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3">
            {organizations.map((org) => (
              <article key={org.id} className="rounded-lg border border-border bg-card p-4">
                <h2 className="font-bold text-foreground">{org.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{org.slug} · {org.domain || "未配置域名"} · {org.status}</p>
              </article>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
